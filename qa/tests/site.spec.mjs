import { test, expect, settle, site, isFormUrl } from "./fixtures.mjs";

const heading = (page) => page.locator("h1:visible, h2:visible").first();

for (const path of site.pages) {
  test(`page loads cleanly: ${path}`, async ({ page, problems }) => {
    const response = await page.goto(path);
    expect(response.status()).toBe(200);
    await expect(page).toHaveTitle(/\S/);
    await expect(heading(page)).toBeVisible();
    await settle(page);

    const broken = await page.evaluate(() =>
      [...document.images].filter((i) => i.complete && i.currentSrc && i.naturalWidth === 0 && i.getBoundingClientRect().width > 0).map((i) => i.currentSrc));
    expect(broken, "broken images").toEqual([]);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, "page is wider than the screen").toBeLessThanOrEqual(1);
    expect(problems).toEqual([]);
  });
}

test("menu links lead to the right pages", async ({ page, problems, isMobile }) => {
  const menu = (isMobile && site.phoneMenu) || site.menu;
  test.skip(menu.length === 0, "this site has no menu");
  test.setTimeout(90_000);
  page.setDefaultTimeout(10_000);
  const area = page.locator("header, nav, [role=dialog], [id^=headlessui], [id*=menu]");
  if (!isMobile) await page.goto("/");
  for (const { label, path, under } of menu) {
    const name = exactly(label);
    let item = area.getByRole("link", { name }).or(area.getByRole("button", { name }));
    if (isMobile) {
      // Phone menus often word things differently, so go by address there.
      await page.goto("/");
      await openMenu(page);
      item = area.locator(`a[href="${path}"]`).or(area.getByRole("button", { name }));
      expect(problems, "after opening the menu").toEqual([]);
      if (under) await (await onTop(area.getByRole("button", { name: exactly(under) }).filter({ visible: true }))).click({ force: true });
    }
    await (await onTop(item.filter({ visible: true }))).click({ force: true });
    await expect(page).toHaveURL((url) => url.pathname === path, { timeout: 15_000 });
    await expect(heading(page)).toBeVisible();
    // Leaving while the page still loads its scripts would itself cause errors.
    await page.waitForTimeout(1000);
  }
  expect(problems).toEqual([]);
});

const exactly = (label) => new RegExp(`^\\s*${label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*$`, "i");

// An open phone menu covers the page, so a link that matches underneath it is
// not the one to tap. Waits for the menu to finish opening.
async function onTop(items) {
  let found;
  await expect(async () => {
    for (const one of (await items.all()).reverse()) {
      // Done by hand because Playwright's own check that a link has stopped
      // moving counts frames, and gives up on pages with heavy animation.
      const reachable = await one.evaluate(async (el) => {
        el.scrollIntoView({ block: "nearest", behavior: "instant" });
        // A slow machine may not have begun to draw an opening menu yet, so let
        // it draw twice, then wait for whatever is moving the link to finish.
        const frame = () => new Promise((done) => requestAnimationFrame(done));
        await Promise.race([frame().then(frame), new Promise((done) => setTimeout(done, 3000))]);
        const moving = document.getAnimations().some((a) =>
          a.playState === "running" && a.effect?.getTiming().iterations !== Infinity && a.effect?.target?.contains(el));
        if (moving) return false;
        const before = el.getBoundingClientRect();
        await new Promise((done) => setTimeout(done, 150));
        const r = el.getBoundingClientRect();
        if (r.x !== before.x || r.y !== before.y) return false;
        return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      });
      if (reachable) return void (found = one);
    }
    throw new Error("the menu link cannot be tapped");
  }).toPass({ timeout: 20_000 });
  return found;
}

async function openMenu(page) {
  const area = page.locator("header, nav");
  const button = site.menuButton
    ? page.locator(site.menuButton)
    : area.getByRole("button", { name: /menu|navigation/i }).or(area.locator("summary"));
  await (await onTop(button.filter({ visible: true }))).click({ force: true });
  await page.waitForTimeout(500);
}

for (const form of site.forms) {
  test(`form on ${form.path} is in place`, async ({ page, writes, problems }) => {
    const response = await page.goto(form.path);
    const frames = page.locator("iframe");
    const builtIn = page.locator("form");
    await expect(frames.or(builtIn).first(), "the page has a form").toBeAttached();

    const sources = await frames.evaluateAll((all) => all.map((f) => f.src));
    const src = sources.find((s) => s && isFormUrl(new URL(s)));
    if (src) await checkEmbed(page, form, src, response);
    else {
      expect(form.id, "the embedded form is missing").toBeUndefined();
      // Built-in form: pressing send while it is empty must not send anything.
      const box = builtIn.filter({ visible: true }).first();
      // React may still swap the form for a fresh copy while the page starts up.
      await expect(() => box.scrollIntoViewIfNeeded({ timeout: 2000 })).toPass({ timeout: 10_000 });
      const before = writes.length;
      await box.locator("button, input[type=submit]").filter({ visible: true }).last().click();
      await page.waitForTimeout(500);
      expect(writes.slice(before).filter((w) => !/pageview|\/events|maps\.googleapis\.com/.test(w.url + w.body)).map((w) => w.url)).toEqual([]);
    }
    expect(problems).toEqual([]);
  });

  test(`form on ${form.path} has no stray background`, async ({ browser, baseURL, isMobile }, info) => {
    test.skip(!isMobile || !form.id, "checked for embedded forms, on iPhone");
    test.setTimeout(90_000);
    // Safari paints a solid box behind an embedded form when the phone is in
    // dark mode and the site is not, or the reverse. Chrome never shows it. So:
    // if switching the phone leaves the card alone, it must leave the form alone.
    for (const theme of site.themes) {
      const seen = {};
      for (const phone of ["light", "dark"]) {
        const colours = await formColours({ browser, baseURL, path: form.path, theme, phone, use: info.project.use });
        test.skip(!colours, "the form vendor did not answer");
        seen[phone] = colours;
      }
      const moved = (part) => Math.max(...seen.light[part].map((v, i) => Math.abs(v - seen.dark[part][i])));
      if (moved("card") <= 12) expect(moved("form"), `site theme ${theme ?? "default"}`).toBeLessThanOrEqual(24);
    }
  });
}

// Checks that the embed is wired correctly, not that the vendor is online.
async function checkEmbed(page, form, src, response) {
  const url = new URL(src);
  const embed = page.locator(`iframe[src="${src}"]`);
  if (form.id) expect(url.pathname.split("/").pop(), "this client's own form").toBe(form.id);
  await expect(embed).toBeVisible();
  expect((await embed.boundingBox()).height, "space reserved for the form").toBeGreaterThan(300);

  const csp = response.headers()["content-security-policy"];
  if (csp?.includes("frame-src")) expect(csp).toMatch(new RegExp(`frame-src [^;]*${url.host}`));
}

// The colour just inside the form's corner, and of the card just outside it.
async function formColours({ browser, baseURL, path, theme, phone, use }) {
  const { defaultBrowserType, vendor, screenshot, trace, ...device } = use;
  const context = await browser.newContext({ ...device, baseURL, colorScheme: phone, serviceWorkers: "block" });
  try {
    if (theme) await context.addInitScript((t) => localStorage.setItem("theme", t), theme);
    const own = new URL(baseURL).origin;
    const secret = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
    await context.route("**/*", (route) => {
      const request = route.request();
      if (!["GET", "HEAD"].includes(request.method())) return route.fulfill({ status: 204, body: "" });
      const inside = secret && new URL(request.url()).origin === own;
      return route.continue(inside ? { headers: { ...request.headers(), "x-vercel-protection-bypass": secret } } : {});
    });
    const page = await context.newPage();
    await page.goto(path);
    const embed = page.locator(`iframe[src*="/widget/"]`).first();
    await embed.scrollIntoViewIfNeeded();
    const ready = embed.contentFrame().locator("input, textarea, button").first();
    if (!(await ready.waitFor({ timeout: 20_000 }).then(() => true, () => false))) return null;
    await page.waitForTimeout(1500);
    await embed.evaluate((e) => window.scrollBy({ top: e.getBoundingClientRect().top - 200, behavior: "instant" }));
    await page.waitForTimeout(300);
    const box = await embed.boundingBox();
    const shot = await page.screenshot({ scale: "css" });
    return await page.evaluate(
      async ([data, x, y]) => {
        const image = new Image();
        image.src = data;
        await image.decode();
        const canvas = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height });
        const c = canvas.getContext("2d");
        c.drawImage(image, 0, 0);
        const at = (px) => [...c.getImageData(px, y, 1, 1).data].slice(0, 3);
        return { form: at(x + 2), card: at(x - 3) };
      },
      [`data:image/png;base64,${shot.toString("base64")}`, Math.round(box.x), Math.round(box.y + 3)],
    );
  } finally {
    await context.close();
  }
}

for (const form of site.forms.filter((f) => f.id)) {
  test(`the form for ${form.path} is being served`, async ({ request, isMobile }) => {
    test.skip(!process.env.LIVE_CHECK || isMobile, "live check only");
    const replies = await Promise.all(
      site.formHosts.map((host) => request.get(`${host}/widget/${form.kind ?? "form"}/${form.id}?notrack=true`).then((r) => r.status(), () => 0)));
    expect(replies).toContain(200);
  });
}

test("unknown address shows a not found page", async ({ page }) => {
  test.skip(site.notFoundPage === false, "this site answers every address");
  const response = await page.goto("/qa-page-that-does-not-exist");
  expect(response.status()).toBe(404);
});
