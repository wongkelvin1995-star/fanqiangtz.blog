import { test, expect } from '@playwright/test';

const WIDTHS = [1920, 1440, 1280, 1024, 768, 430, 390, 375, 320];
const PAGES = ['/', '/navigation/', '/brands/flyv/', '/speedtest/lingdongyun-2000/', '/compare/', '/tools/', '/pricing/', '/faq/', '/articles/fanqiang-meaning/'];

for (const w of WIDTHS) {
  test(`无横向溢出 @${w}px`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: 900 });
    const bad: string[] = [];
    for (const p of PAGES) {
      await page.goto(p);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (over > 1) bad.push(`${p} 溢出 ${over}px`);
    }
    expect(bad, bad.join('\n')).toEqual([]);
  });
}
