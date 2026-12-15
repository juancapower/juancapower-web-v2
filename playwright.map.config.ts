import {defineConfig} from '@playwright/test';
const baseURL='http://127.0.0.1:4344';
export default defineConfig({
  testDir:'./map-tests',outputDir:'./test-results/map-pdf',workers:1,timeout:45000,reporter:'list',
  use:{baseURL,reducedMotion:'reduce',channel:process.env.MAP_CHROME==='1'?'chrome':undefined},
  webServer:{command:'npm run preview:map',url:baseURL+'/test-power4/',reuseExistingServer:!process.env.CI},
});
