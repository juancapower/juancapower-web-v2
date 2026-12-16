import { test, expect } from '@playwright/test';
import { socialCards, cardFile } from '../src/data/socialCards';

test('Public landing pages expose the correct share card without JavaScript', async ({ page, baseURL }) => {
  const root = new URL('/juancapower-web-v2/', baseURL);
  for (const { route } of socialCards) {
    const response = await page.request.get(new URL(route ? route + '/' : '', root).href);
    expect(response.ok()).toBeTruthy();
    const image = (await response.text()).match(/property="og:image" content="([^"]+)"/)?.[1];
    const url = new URL(cardFile(route), root);
    expect(image).toEqual('https://juancapower.github.io' + url.pathname);
    const preview = await page.goto(url.href);
    expect(preview?.headers()['content-type']).toContain('image/jpeg');
    const size = await page.locator('img').evaluate(async (img: HTMLImageElement) => {
      await img.decode();
      return [img.naturalWidth, img.naturalHeight];
    });
    expect(size).toEqual([1200, 630]);
  }
});
