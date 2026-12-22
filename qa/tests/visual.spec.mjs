import { test, expect, settle, site } from "./fixtures.mjs";

const css = `${site.hideInScreenshots.join(", ")} { visibility: hidden !important; }`;

// Sections that fade in and out as they scroll past would be caught halfway.
// Telling the page that everything is on screen keeps all of them shown.
function everythingInView() {
  window.IntersectionObserver = class {
    constructor(callback) {
      this.callback = callback;
    }
    observe(target) {
      const box = target.getBoundingClientRect();
      const entry = { target, isIntersecting: true, intersectionRatio: 1, boundingClientRect: box, intersectionRect: box, rootBounds: null, time: performance.now() };
      queueMicrotask(() => this.callback([entry], this));
    }
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  };
}

for (const path of site.pages) {
  test(`looks the same as live: ${path}`, async ({ page }) => {
    await page.addInitScript(everythingInView);
    await page.goto(path);
    await settle(page);
    await page.addStyleTag({ content: css });
    const name = path === "/" ? "home" : path.slice(1).replaceAll("/", "-");
    await expect(page).toHaveScreenshot(`${name}.png`, { fullPage: true, timeout: 20_000 });
  });
}
