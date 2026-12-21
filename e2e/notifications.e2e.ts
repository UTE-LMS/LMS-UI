import { expect, Page, test } from '@playwright/test';
import { ICoverageNotification } from '../src/app/core/models/notification/notification.model';
import { blockUnmockedApi, expectNoBlockingA11yViolations, TEST_DATA_LABEL } from './support';

const stamp = '2026-01-01T00:00:00Z';
const entries: ICoverageNotification[] = [
  { id: 'n1', programVersionId: 'pv1', readAt: null, resolvedAt: null },
  { id: 'n2', programVersionId: 'pv2', readAt: stamp, resolvedAt: stamp },
].map(entry => ({
  ...entry, type: 'CLO_PI_MISSING', title: TEST_DATA_LABEL, message: 'Thiếu liên kết CLO–PI',
  facultyId: 'faculty', sectionId: 'section', syllabusId: 'syllabus', affectedStudentCount: 1, createdAt: stamp,
}));

async function setup(page: Page, role: string, paged = false) {
  await blockUnmockedApi(page);
  let data = paged ? Array.from({ length: 21 }, (_, index) => ({ ...entries[0], id: `n${index + 1}` }))
    : entries.map(entry => ({ ...entry }));
  let failStatus = 0;
  let requests = 0;
  await page.route('**/api/v1/auth/login', route => route.fulfill({ json: {
    accessToken: 'token-gia-khong-co-gia-tri', tokenType: 'Bearer', expiresIn: 3600,
    user: { id: 'user-test', username: 'test-user', email: 'test@example.org',
      fullName: TEST_DATA_LABEL, status: 'ACTIVE', roles: [role], facultyId: 'faculty' },
  } }));
  await page.route('**/api/v1/auth/logout', route => route.fulfill({ status: 200, json: {} }));
  await page.route(/\/api\/v1\/notifications(?:\?.*)?$/, route => {
    requests++;
    if (failStatus) return route.fulfill({ status: failStatus, json: { status: failStatus, message: 'Lỗi thử nghiệm' } });
    const url = new URL(route.request().url());
    const unread = url.searchParams.get('unread');
    const resolved = url.searchParams.get('resolved');
    const filtered = data.filter(item => (unread === null || (item.readAt === null) === (unread === 'true'))
      && (resolved === null || (item.resolvedAt !== null) === (resolved === 'true')));
    const pageNumber = Number(url.searchParams.get('page') ?? 0);
    return route.fulfill({ json: { content: filtered.slice(pageNumber * 20, (pageNumber + 1) * 20), page: pageNumber,
      size: 20, totalElements: filtered.length, totalPages: Math.ceil(filtered.length / 20),
      last: pageNumber >= Math.ceil(filtered.length / 20) - 1 } });
  });
  await page.route('**/api/v1/notifications/unread-count', route => route.fulfill({ json: {
    count: data.filter(item => !item.readAt).length,
  } }));
  await page.route('**/api/v1/notifications/*/read', route => {
    const id = route.request().url().split('/').at(-2);
    data = data.map(item => item.id === id ? { ...item, readAt: stamp } : item);
    return route.fulfill({ status: 200, body: '' });
  });
  await page.route('**/api/v1/notifications/*/students?*', route => {
    const id = new URL(route.request().url()).pathname.split('/').at(-2);
    const pageNumber = Number(new URL(route.request().url()).searchParams.get('page') ?? 0);
    const total = paged ? 21 : 1;
    const content = Array.from({ length: total }, (_, index) => ({ id: `student-${id}-${index}`,
      studentCode: paged ? `TEST-${index + 1}` : `TEST-${id}`, fullName: TEST_DATA_LABEL }));
    return route.fulfill({ json: { content: content.slice(pageNumber * 20, (pageNumber + 1) * 20),
      page: pageNumber, size: 20, totalElements: total, totalPages: Math.ceil(total / 20), last: pageNumber === 1 || !paged } });
  });
  await page.route('**/api/v1/sections/section', route => route.fulfill({ json: { code: 'LOP-TEST' } }));
  await page.route('**/api/v1/syllabi/syllabus', route => route.fulfill({ json: { courseCode: 'HP-TEST', version: '1' } }));
  await page.route('**/api/v1/program-versions/*', route => route.fulfill({ json: {
    programCode: TEST_DATA_LABEL, version: route.request().url().endsWith('pv1') ? 'PV1' : 'PV2',
  } }));
  return { getRequests: () => requests, fail: (status = 500) => { failStatus = status; }, recover: () => { failStatus = 0; } };
}

async function login(page: Page) {
  await page.goto('/mng/notifications');
  await page.locator('#login-username').fill('nguoi-thu-nghiem');
  await page.locator('#login-password').fill('mat-khau-gia');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
}

async function chooseFilter(page: Page, label: string, option: string) {
  await page.locator('nz-select').filter({ has: page.getByLabel(label) }).locator('.ant-select-selector').click();
  await page.locator('.notification-filter-dropdown .ant-select-item-option').getByText(option, { exact: true }).click();
}

for (const role of ['ADMIN', 'DEAN', 'VICE_DEAN']) {
  test(`AC vai trò ${role} truy cập được danh sách`, async ({ page }) => {
    await setup(page, role);
    await login(page);
    await expect(page.getByRole('heading', { name: 'Thông báo thiếu liên kết CLO–PI' })).toBeVisible();
    await expect(page.getByRole('article')).toHaveCount(2);
  });
}

test('AC giảng viên không truy cập và không gọi API thông báo', async ({ page }) => {
  const api = await setup(page, 'LECTURER');
  await login(page);
  await expect(page).toHaveURL(/\/mng\/forbidden/);
  expect(api.getRequests()).toBe(0);
  await expect(page.getByRole('link', { name: /Thông báo/ })).toHaveCount(0);
});

test('AC lọc độc lập, xem sinh viên theo phiên bản và cập nhật số chưa đọc', async ({ page }) => {
  await setup(page, 'ADMIN');
  await login(page);
  const articles = page.getByRole('article');
  await expect(articles).toHaveCount(2);
  await expect(articles.nth(0)).toContainText('PV1');
  await expect(articles.nth(1)).toContainText('PV2');
  await expect(page.getByRole('link', { name: /Thông báo.*1 chưa đọc/ })).toBeVisible();
  await articles.nth(1).getByRole('button', { name: 'Xem sinh viên ảnh hưởng' }).click();
  await expect(page.getByText('TEST-n2')).toBeVisible();
  await expect(page.getByText('TEST-n1')).toHaveCount(0);
  await chooseFilter(page, 'Trạng thái đọc', 'Chưa đọc');
  await chooseFilter(page, 'Trạng thái xử lý', 'Đang xử lý');
  await expect(articles).toHaveCount(1);
  await articles.first().getByRole('button', { name: 'Đánh dấu đã đọc' }).click();
  await expect(page.getByText('Không có thông báo')).toBeVisible();
  await expect(page.getByRole('link', { name: /Thông báo.*0 chưa đọc/ })).toBeVisible();
  await chooseFilter(page, 'Trạng thái đọc', 'Đã đọc');
  await expect(articles).toHaveCount(1);
  await expect(articles.first()).toContainText('PV1');
  await chooseFilter(page, 'Trạng thái xử lý', 'Đã xử lý');
  await expect(articles).toHaveCount(1);
  await expect(articles.first()).toContainText('PV2');
});

test('AC hiển thị trạng thái tải khi API chưa trả kết quả', async ({ page }) => {
  await setup(page, 'ADMIN');
  await login(page);
  await expect(page.getByRole('article')).toHaveCount(2);
  let release: (() => void) | undefined;
  const waiting = new Promise<void>(resolve => { release = resolve; });
  await page.route(/\/api\/v1\/notifications\?.*unread=true/, async route => {
    await waiting;
    await route.fallback();
  });
  await chooseFilter(page, 'Trạng thái đọc', 'Chưa đọc');
  await expect(page.getByRole('status').filter({ hasText: 'Đang tải thông báo' })).toBeVisible();
  release?.();
  await expect(page.getByRole('article')).toHaveCount(1);
});

test('AC phân trang danh sách và phân trang sinh viên', async ({ page }) => {
  await setup(page, 'ADMIN', true);
  await login(page);
  await expect(page.getByRole('article')).toHaveCount(20);
  await page.locator('nz-pagination').first().getByTitle('2', { exact: true }).click();
  await expect(page.getByRole('article')).toHaveCount(1);
  await page.getByRole('button', { name: 'Xem sinh viên ảnh hưởng' }).click();
  await expect(page.getByText('TEST-20', { exact: true })).toBeVisible();
  await page.locator('nz-pagination').last().getByTitle('2', { exact: true }).click();
  await expect(page.getByText('TEST-21', { exact: true })).toBeVisible();
  await expect(page.getByText('TEST-20', { exact: true })).toHaveCount(0);
});

test('AC lỗi tải có thể thử lại', async ({ page }) => {
  const api = await setup(page, 'ADMIN');
  await login(page);
  await expect(page.getByRole('article')).toHaveCount(2);
  api.fail();
  await chooseFilter(page, 'Trạng thái đọc', 'Chưa đọc');
  await expect(page.getByRole('article')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Thử lại' })).toBeVisible();
  api.recover();
  await page.getByRole('button', { name: 'Thử lại' }).click();
  await expect(page.getByRole('article')).toHaveCount(1);
});

test('AC backend thu hồi quyền: xóa danh sách và sinh viên đang xem', async ({ page }) => {
  const api = await setup(page, 'DEAN');
  await login(page);
  await expect(page.getByRole('article')).toHaveCount(2);
  await page.getByRole('article').first().getByRole('button', { name: 'Xem sinh viên ảnh hưởng' }).click();
  await expect(page.getByText('TEST-n1')).toBeVisible();
  api.fail(403);
  await chooseFilter(page, 'Trạng thái đọc', 'Chưa đọc');
  await expect(page.getByRole('article')).toHaveCount(0);
  await expect(page.getByText('TEST-n1')).toHaveCount(0);
  await expect(page.getByText(/không có quyền/i).first()).toBeVisible();
});

test('AC đăng xuất từ tab khác xóa dữ liệu của phiên trước', async ({ page, context }) => {
  await setup(page, 'ADMIN');
  await login(page);
  await expect(page.getByRole('article')).toHaveCount(2);
  await page.getByRole('article').first().getByRole('button', { name: 'Xem sinh viên ảnh hưởng' }).click();
  await expect(page.getByText('TEST-n1')).toBeVisible();
  const other = await context.newPage();
  await setup(other, 'ADMIN');
  await other.goto('/mng/notifications');
  await expect(other.getByRole('article')).toHaveCount(2);
  await other.getByRole('button', { name: 'Đăng xuất', exact: true }).click();
  await expect(page.getByText('TEST-n1')).toHaveCount(0);
  await expect(page.getByRole('article')).toHaveCount(0);
  await setup(other, 'LECTURER');
  await login(other);
  await expect(other).toHaveURL(/\/mng\/forbidden/);
  await expect(page.getByText('TEST-n1')).toHaveCount(0);
  await expect(page.getByRole('link', { name: /Thông báo/ })).toHaveCount(0);
  await other.close();
});

for (const width of [375, 768, 1440]) {
  test(`AC giao diện rộng ${width}px và axe`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await setup(page, 'ADMIN');
    await login(page);
    await expect(page.getByRole('article')).toHaveCount(2);
    await expect(page.locator('.notification-filters')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    await expect(page.getByRole('article').first()).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    await expect(page.locator('.notification-filter-select .ant-select-selector').first()).toHaveCSS('background-color', 'rgb(248, 250, 252)');
    await page.locator('nz-select').filter({ has: page.getByLabel('Trạng thái đọc') }).locator('.ant-select-selector').click();
    await expect(page.locator('.notification-filter-dropdown .ant-select-dropdown')).toBeVisible();
    await expect(page.locator('.notification-filter-dropdown .ant-select-dropdown')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    await expect(page.locator('.notification-filter-dropdown').getByText('Chưa đọc', { exact: true })).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath('open-filter.png') });
    await page.keyboard.press('Escape');
    await page.getByRole('article').first().getByRole('button', { name: 'Xem sinh viên ảnh hưởng' }).click();
    await expect(page.locator('.notification-detail')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    await expect(page.getByRole('columnheader', { name: 'Mã sinh viên' })).toHaveCSS('background-color', 'rgb(239, 246, 255)');
    await page.screenshot({ path: testInfo.outputPath('notifications.png'), fullPage: true });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await expectNoBlockingA11yViolations(page);
  });
}
