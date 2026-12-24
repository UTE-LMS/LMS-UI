import { expect, test } from '@playwright/test';
import { blockUnmockedApi, expectNoBlockingA11yViolations } from './support';

const LANDING_HEADING = 'Mỗi chấm là một dòng điểm';

test.describe('Định tuyến cơ bản', () => {
  test('đường dẫn không tồn tại được đưa về trang giới thiệu (không trắng trang)', async ({ page }) => {
    await blockUnmockedApi(page);
    await page.goto('/duong-dan-khong-ton-tai');
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { name: LANDING_HEADING })).toBeVisible();
  });

  test('trang giới thiệu không có vi phạm tiếp cận mức serious/critical (axe)', async ({ page }) => {
    await blockUnmockedApi(page);
    await page.goto('/');
    await expect(page.getByRole('heading', { name: LANDING_HEADING })).toBeVisible();
    await expectNoBlockingA11yViolations(page);
  });

  test('trang giới thiệu: nút chính dẫn tới đăng nhập', async ({ page }) => {
    await blockUnmockedApi(page);
    await page.goto('/');
    await page.getByTestId('landing-cta').click();
    await expect(page).toHaveURL(/\/auth\/login$/);
  });

  for (const [width, height] of [[320, 568], [390, 844], [844, 390], [768, 1024], [1440, 900], [2560, 1440]]) {
    test(`trang giới thiệu vừa màn hình ${width}x${height}: không cuộn ngang, nút chính nằm trọn trong màn đầu`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await blockUnmockedApi(page);
      await page.goto('/');
      const cta = page.getByTestId('landing-cta');
      await expect(cta).toBeInViewport({ ratio: 1 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    });
  }

  test('trang giới thiệu gồm 3 màn: mở đầu, truy vết, màn kết có nút đăng nhập và chân trang chính ở dưới', async ({ page }) => {
    await blockUnmockedApi(page);
    await page.goto('/');
    const current = page.locator('.panel.is-on');
    await expect(current).toContainText(LANDING_HEADING);
    expect(await page.evaluate(() => document.documentElement.scrollHeight / window.innerHeight)).toBeGreaterThanOrEqual(3);
    await page.mouse.move(300, 400);
    await page.mouse.wheel(0, 300);
    await expect(current).toContainText('truy được về điểm gốc');
    await page.waitForTimeout(1200); // chờ chữ hiện rõ rồi mới đo tương phản
    await expectNoBlockingA11yViolations(page);
    const closingSection = page.locator('section.closing');
    await closingSection.scrollIntoViewIfNeeded();
    await expect(closingSection.getByRole('link', { name: 'Đăng nhập' })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('contentinfo')).toHaveCount(1);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await expect(current).toContainText(LANDING_HEADING);
  });

  test('chưa đăng nhập vào trang quản lý tổng quan: chuyển về đăng nhập kèm returnUrl', async ({ page }) => {
    await blockUnmockedApi(page);
    await page.goto('/mng/dashboard');
    await expect(page).toHaveURL(/\/auth\/login\?returnUrl=%2Fmng%2Fdashboard$/);
  });
});
