import {test as base, expect} from '@playwright/test';

// Page and navigation suites exercise the visit after the welcome.
// welcome.spec.ts uses a fresh tab and tests the actual first visit.
const test = base.extend({
  page: async ({page, baseURL}, use) => {
    await page.addInitScript(origin => {
      if (location.origin === origin && window === window.top) {
        sessionStorage.setItem('juancapower.welcome.v1', '1');
        sessionStorage.setItem('juancapower.sleigh.2026', '1');
      }
    }, new URL(baseURL!).origin);
    await use(page);
  },
});
export {test, expect};
