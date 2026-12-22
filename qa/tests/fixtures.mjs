import { test as base, expect } from "@playwright/test";
import site from "../site.config.mjs";

export { expect, site };

// Visitor tracking is switched off so that checks never show up as visits.
const tracking = /googletagmanager|google-analytics|doubleclick|facebook\.|clarity\.ms|hotjar|\/_vercel\/(insights|speed-insights)/;

// Google Maps says this when a visitor leaves before the map has loaded.
const leftEarly = /Could not load "\w+"\./;

export const isFormUrl = (url) =>
  site.formHosts.includes(url.origin) && /^\/widget\/(form|survey)\//.test(url.pathname);

export const test = base.extend({
  // "blank" stands in for the form vendor, so results never depend on it being up.
  vendor: ["blank", { option: true }],

  // Runs for every test: nothing the browser does may write to a real service.
  // Only reads get through. Anything else is recorded and gets an empty reply.
  writes: [
    async ({ context, baseURL, vendor }, use) => {
      const writes = [];
      const own = new URL(baseURL).origin;
      const secret = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
      await context.route("**/*", async (route) => {
        const request = route.request();
        const url = new URL(request.url());
        if (!["GET", "HEAD"].includes(request.method())) {
          writes.push({ url: url.href, body: request.postData() });
          return route.fulfill({ status: 204, body: "" });
        }
        if (tracking.test(url.href)) return route.fulfill({ status: 200, body: "" });
        if (vendor === "blank" && site.formHosts.includes(url.origin)) {
          const script = request.resourceType() === "script";
          return route.fulfill({ status: 200, contentType: script ? "text/javascript" : "text/html", body: "" });
        }
        // Lets the checks into a protected preview. Only ever sent to the site itself.
        if (secret && url.origin === own) {
          return route.continue({ headers: { ...request.headers(), "x-vercel-protection-bypass": secret } });
        }
        return route.continue();
      });
      await use(writes);
    },
    { auto: true },
  ],

  // Collects script errors, and errors and broken files from the site itself.
  problems: async ({ page, baseURL }, use) => {
    const problems = [];
    const own = new URL(baseURL).host;
    const add = (text) => {
      if (!leftEarly.test(text) && !site.knownProblems.some((known) => known.test(text))) problems.push(text);
    };
    page.on("pageerror", (e) => add(`script error: ${e.message}`));
    page.on("console", (m) => {
      const from = m.location().url;
      if (m.type() === "error" && (!from || new URL(from, baseURL).host === own)) add(`console error: ${m.text()} ${from}`);
    });
    page.on("response", (r) => {
      if (r.status() >= 400 && new URL(r.url()).host === own) add(`${r.status()}: ${r.url()}`);
    });
    await use(problems);
  },
});

// Scrolls to the bottom and back so that lazy images load and sections that
// fade in on scroll have appeared, then waits for every photo to arrive.
export async function settle(page) {
  await page.evaluate(async () => {
    const step = window.innerHeight / 2;
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo({ top: y, behavior: "instant" });
      await new Promise((r) => setTimeout(r, 120));
    }
    window.scrollTo({ top: 0, behavior: "instant" });
    await document.fonts.ready;
  });
  await photosLoaded(page);
  await page.waitForTimeout(1500);
}

// A picture taken before a photo has arrived would look like a change to the
// site. Photos still missing after 20 seconds fail the test, so that it is tried
// again. Broken photos count as arrived: they look the same every time.
async function photosLoaded(page) {
  const late = await page.evaluate(async () => {
    const waiting = new Set();
    const arrive = (img, name) => {
      waiting.add(name);
      const done = () => waiting.delete(name);
      return img.decode().then(done, () => {
        if (img.complete) return done();
        return new Promise((r) => ["load", "error"].forEach((e) => img.addEventListener(e, r, { once: true }))).then(done);
      });
    };
    const all = [];
    for (const img of document.images) {
      img.loading = "eager";
      const shown = img.getClientRects().length > 0;
      if (shown && (img.currentSrc || img.src)) all.push(arrive(img, img.currentSrc || img.src));
    }
    for (const el of document.querySelectorAll("body, body *")) {
      for (const [, url] of getComputedStyle(el).backgroundImage.matchAll(/url\("([^"]+)"\)/g)) {
        if (url.startsWith("data:") || !el.getClientRects().length) continue;
        const img = new Image();
        img.src = url;
        all.push(arrive(img, url));
      }
    }
    await Promise.race([Promise.all(all), new Promise((r) => setTimeout(r, 20_000))]);
    return [...waiting];
  });
  expect(late, "photos still loading").toEqual([]);
}
