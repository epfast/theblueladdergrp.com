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

// Playwright squeezes the page for an instant while it measures it. Galleries
// that rearrange themselves would then drop their photos and load them again,
// so once a page is ready it no longer hears about changes in size.
function ignoreResizing() {
  window.ResizeObserver = class extends window.ResizeObserver {
    constructor(callback) {
      super((...args) => {
        if (!window.qaHoldStill) callback(...args);
      });
    }
  };
  window.addEventListener("resize", (event) => window.qaHoldStill && event.stopImmediatePropagation(), true);
}

for (const path of site.pages) {
  test(`looks the same as live: ${path}`, async ({ page }) => {
    await page.addInitScript(everythingInView);
    await page.addInitScript(ignoreResizing);
    await page.goto(path);
    await settle(page);
    await page.addStyleTag({ content: css });
    await page.evaluate(() => (window.qaHoldStill = true));
    const name = path === "/" ? "home" : path.slice(1).replaceAll("/", "-");
    await expect(page).toHaveScreenshot(`${name}.png`, { fullPage: true, timeout: 20_000 });
  });
}
