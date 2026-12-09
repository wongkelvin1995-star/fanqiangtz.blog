import { test, expect } from '@playwright/test';
import brandsData from '../src/data/generated/brands.json' with { type: 'json' };

const N = brandsData.length;

const visibleItems = (page: import('@playwright/test').Page) => page.locator('[data-navtool] .nav-item:visible');

test.describe('梯子导航中心', () => {
  test('默认显示全部品牌，搜索可按名称/别名过滤', async ({ page }) => {
    await page.goto('/navigation/');
    await expect(visibleItems(page)).toHaveCount(N);
    await expect(page.locator('[data-count]')).toHaveText(String(N));
    await page.fill('#nf-q', '飞v');
    await expect(visibleItems(page)).toHaveCount(1);
    await expect(visibleItems(page).first()).toContainText('FLYV', { ignoreCase: true });
    await page.fill('#nf-q', 'zzzz-不存在');
    await expect(visibleItems(page)).toHaveCount(0);
    await expect(page.locator('[data-empty]')).toBeVisible();
  });

  test('URL ?q= 参数预填搜索', async ({ page }) => {
    await page.goto('/navigation/?q=' + encodeURIComponent('梯子云'));
    await expect(page.locator('#nf-q')).toHaveValue('梯子云');
    expect(await visibleItems(page).count()).toBeGreaterThanOrEqual(1);
    expect(await visibleItems(page).count()).toBeLessThan(N);
  });

  test('预算筛选只保留最低月付不超过阈值的品牌，重置恢复', async ({ page }) => {
    await page.goto('/navigation/');
    await page.check('input[name=budget][value="20"]');
    const mins = await visibleItems(page).evaluateAll((els) => els.map((e) => Number((e as HTMLElement).dataset.min)));
    expect(mins.length).toBeGreaterThan(0);
    expect(mins.length).toBeLessThan(N);
    for (const m of mins) expect(m).toBeLessThanOrEqual(20);
    await page.click('button[type=reset]');
    await expect(visibleItems(page)).toHaveCount(N);
  });

  test('排序：最低月付从低到高', async ({ page }) => {
    await page.goto('/navigation/');
    await page.selectOption('[data-sort]', 'min');
    const mins = await visibleItems(page).evaluateAll((els) => els.map((e) => Number((e as HTMLElement).dataset.min)));
    expect(mins).toEqual([...mins].sort((a, b) => a - b));
  });

  test('推广链接带 sponsored nofollow noopener', async ({ page }) => {
    await page.goto('/navigation/');
    const rels = await page.locator('a[target=_blank]').evaluateAll((as) => as.map((a) => a.getAttribute('rel') ?? ''));
    expect(rels.length).toBeGreaterThan(0);
    for (const r of rels) for (const k of ['sponsored', 'nofollow', 'noopener']) expect(r).toContain(k);
  });
});

test('站内搜索下拉返回结果', async ({ page }) => {
  await page.goto('/');
  await page.locator('#q').focus();
  await page.fill('#q', '梯子');
  await expect(page.locator('#search-results')).toBeVisible();
  expect(await page.locator('#search-results li').count()).toBeGreaterThan(0);
});

test('品牌对比：默认 3 列，最多 4 个', async ({ page }) => {
  await page.goto('/compare/');
  const checked = page.locator('[data-compare-form] input[name=b]:checked');
  await expect(checked).toHaveCount(3);
  const unchecked = page.locator('[data-compare-form] input[name=b]:not(:checked)');
  await unchecked.nth(0).check();
  await expect(checked).toHaveCount(4);
  await unchecked.nth(0).click();
  await expect(checked).toHaveCount(4);
  const cols = await page.locator('[data-compare-table] thead th[data-col]:visible').count();
  expect(cols).toBe(4);
});

test.describe('计算器', () => {
  test('月付/年付成本计算', async ({ page }) => {
    await page.goto('/tools/');
    const c = page.locator('[data-calc=cost]');
    await c.locator('[name=monthly]').fill('30');
    await c.locator('[name=yearly]').fill('300');
    await expect(c.locator('output')).toContainText('¥25');
    await expect(c.locator('output')).toContainText('节省');
    await expect(c.locator('output')).toContainText('¥60');
  });

  test('每 GB 成本与倍率', async ({ page }) => {
    await page.goto('/tools/');
    const c = page.locator('[data-calc=pergb]');
    await c.locator('[name=price]').fill('120');
    await c.locator('[name=months]').fill('12');
    await c.locator('[name=gb]').fill('100');
    await c.locator('[name=rate]').fill('2');
    await expect(c.locator('output')).toContainText('¥0.1');
    await expect(c.locator('output')).toContainText('¥0.2');
  });

  test('多品牌套餐比较器生成表格', async ({ page }) => {
    await page.goto('/tools/');
    const c = page.locator('[data-calc=compare]');
    await c.locator('[name=p1]').selectOption({ index: 1 });
    await c.locator('[name=p2]').selectOption({ index: 2 });
    await expect(c.locator('[data-compare-out] tbody tr')).toHaveCount(2);
  });
});

test('测速图点击放大并可用 Esc 关闭', async ({ page }) => {
  await page.goto('/speedtest/flyv-1700/');
  await page.locator('[data-zoom]').first().click();
  const box = page.locator('#lightbox');
  await expect(box).toBeVisible();
  await expect(box.locator('img')).toHaveAttribute('src', /\.webp$/);
  await page.keyboard.press('Escape');
  await expect(box).toBeHidden();
});

test('FAQ 共 35 条，默认全部展开，可手动收起', async ({ page }) => {
  await page.goto('/faq/');
  const items = page.locator('.faq details');
  await expect(items).toHaveCount(35);
  await expect(page.locator('.faq details[open]')).toHaveCount(35);
  await items.first().locator('summary').click();
  await expect(items.first()).not.toHaveAttribute('open', '');
});

test('首页 FAQ 默认全部展开', async ({ page }) => {
  await page.goto('/');
  const all = await page.locator('.faq details').count();
  expect(all).toBeGreaterThan(0);
  await expect(page.locator('.faq details[open]')).toHaveCount(all);
});

test('不存在的路径返回真实 404 状态码', async ({ request }) => {
  const r = await request.get('/no-such-page-xyz/');
  expect(r.status()).toBe(404);
  expect(await r.text()).toContain('noindex');
});

test('无尾斜杠地址 301 到带斜杠地址', async ({ request }) => {
  const r = await request.get('/navigation', { maxRedirects: 0 });
  expect(r.status()).toBe(301);
  expect(r.headers()['location']).toContain('/navigation/');
});

test('首页完整品牌介绍按站长编辑顺序排列', async ({ page }) => {
  await page.goto('/');
  const names = await page.locator('#m-brands ~ .brand-row h3 a').allTextContents();
  expect(names.slice(0, 12)).toEqual(['灵动云', '暮光加速', '微风网络', '飞猫云', '大佬云', '飞V', '浪网', '隐形人', '梯子云', '无忧连接', 'Firefly', '全球云']);
  expect(names).toHaveLength(N);
});

test('首页热门机场推荐：六家按指定顺序，分时段表含浪网待补充', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.hero .kicker')).toHaveText('机场推荐 · 翻墙梯子 · 梯子导航 · 消费者研究');
  const names = await page.locator('.featured-item h3 > a').allTextContents();
  expect(names).toEqual(['灵动云', '暮光加速', 'FLYV', '浪网', '隐形人', '梯子云']);
  await expect(page.locator('.featured-item').first()).toContainText('仅为推广返利关系');
  const rows = page.locator('.timeslot-table tbody tr');
  await expect(rows).toHaveCount(7);
  await expect(rows.filter({ hasText: '22:00–23:00' })).toContainText('待补充');
  // 品牌名链接指向站内详情页，推广链接单独且带 sponsored
  for (const a of await page.locator('.featured-item h3 > a').all()) expect(await a.getAttribute('href')).toMatch(/^\/brands\/[a-z0-9]+\/$/);
  for (const a of await page.locator('.featured-item a[target=_blank]').all()) expect(await a.getAttribute('rel')).toContain('sponsored');
});

test('首页标题与 H1 符合规格', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('翻墙梯子｜翻墙知识、梯子导航与机场推荐指南');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveText('翻墙梯子：翻墙知识与梯子导航中心');
});
