import { expect, Page, test } from '@playwright/test';
import { blockUnmockedApi, expectNoBlockingA11yViolations, TEST_DATA_LABEL } from './support';

const FACULTIES = [
  { id: 'f1', code: 'CNTT', name: 'Công nghệ thông tin', isActive: true },
  { id: 'f2', code: 'DDT', name: 'Điện - Điện tử', isActive: true },
];
const PROGRAMS = [
  { id: 'p1', code: 'KTPM', name: `Kỹ thuật phần mềm (${TEST_DATA_LABEL})`, facultyId: 'f1' },
  { id: 'p2', code: 'HTTT', name: 'Hệ thống thông tin', facultyId: 'f1' },
];
const VERSIONS = [
  { id: 'v1', programId: 'p1', version: '2022', status: 'ACTIVE', applicableCohort: 'K22', totalCredits: 132, ploCount: 3, piCount: 7 },
  { id: 'v2', programId: 'p1', version: '2018', status: 'ARCHIVED', applicableCohort: 'K18', totalCredits: 150, ploCount: 2, piCount: 4 },
];
const RUN = {
  id: 'r1', scope: 'PROGRAM', programVersionId: 'v1', official: false, stale: true, staleReason: 'Điểm đã thay đổi',
  status: 'SUCCESS', finishedAt: '2026-01-01T03:00:00Z',
};

/** Số đếm tự đặt: 45 ghi danh; các tỷ lệ bên dưới tính tay từ số đếm, không lấy từ mã nguồn. */
const aggregate = (level: string, code: string, passed: number, failed: number, rate: number | null, ofEnrolled: number | null) => ({
  id: code, runId: 'r1', level, subjectId: code, subjectCode: code, counts: { enrolled: 45, passed, failed },
  evaluated: passed + failed, insufficientData: 45 - passed - failed, mean: rate, passRate: rate, passRateOfEnrolled: ofEnrolled,
  dataCompleteness: Math.round((passed + failed) / 45 * 1e4) / 1e4,
});
const PLOS = [
  aggregate('PLO', 'PLO1', 32, 8, 0.8, 0.7111),
  aggregate('PLO', 'PLO2', 18, 22, 0.45, 0.4),
  aggregate('PLO', 'PLO3', 0, 0, null, null),
];
const PIS = [
  aggregate('PI', 'PI1.1', 32, 8, 0.8, 0.7111), aggregate('PI', 'PI1.2', 20, 20, 0.5, 0.4444),
  aggregate('PI', 'PI1.3', 36, 4, 0.9, 0.8), aggregate('PI', 'PI2.1', 18, 22, 0.45, 0.4),
  aggregate('PI', 'PI2.2', 30, 10, 0.75, 0.6667), aggregate('PI', 'PI3.1', 24, 16, 0.6, 0.5333),
  aggregate('PI', 'PI3.2', 0, 0, null, null),
];

async function openDashboard(page: Page, role: string): Promise<void> {
  await blockUnmockedApi(page);
  const list = (content: object[]) => ({ json: { content, page: 0, size: 100, totalElements: content.length, totalPages: 1, last: true } });
  await page.route('**/api/v1/auth/login', route => route.fulfill({ json: {
    accessToken: 'token-gia-khong-co-gia-tri', tokenType: 'Bearer', expiresIn: 3600,
    user: { id: 'u1', username: 'test-user', email: 'test@example.org', fullName: TEST_DATA_LABEL, status: 'ACTIVE',
      roles: [role], facultyId: role === 'ADMIN' ? undefined : 'f1' },
  } }));
  await page.route('**/api/v1/notifications/unread-count', route => route.fulfill({ json: { count: 0 } }));
  await page.route(/\/api\/v1\/faculties(?:\?.*)?$/, route => route.fulfill(list(FACULTIES)));
  await page.route(/\/api\/v1\/programs(?:\?.*)?$/, route => {
    const facultyId = new URL(route.request().url()).searchParams.get('facultyId');
    return route.fulfill(list(PROGRAMS.filter(p => p.facultyId === facultyId)));
  });
  await page.route(/\/api\/v1\/program-versions(?:\?.*)?$/, route => {
    const programId = new URL(route.request().url()).searchParams.get('programId');
    return route.fulfill(list(VERSIONS.filter(v => v.programId === programId)));
  });
  await page.route(/\/api\/v1\/calculation-runs(?:\?.*)?$/, route => {
    const versionId = new URL(route.request().url()).searchParams.get('programVersionId');
    return route.fulfill(list(versionId === 'v1' ? [RUN] : []));
  });
  await page.route(/\/api\/v1\/calculation-runs\/r1\/aggregate-results/, route => {
    const level = new URL(route.request().url()).searchParams.get('level');
    return route.fulfill(list(level === 'PLO' ? PLOS : PIS));
  });
  await page.goto('/mng/dashboard');
  await page.locator('#login-username').fill('nguoi-thu-nghiem');
  await page.locator('#login-password').fill('mat-khau-gia');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page.getByRole('heading', { name: 'Tổng quan', level: 1 })).toBeVisible();
}

test('US-DASH-02/AC-2: ADMIN chọn khoa, CTĐT, phiên bản rồi mới thấy số liệu', async ({ page }) => {
  await openDashboard(page, 'ADMIN');
  const confirm = page.getByRole('button', { name: 'Xem tổng quan' });
  await expect(confirm).toBeDisabled();
  await expect(page.getByTestId('plo-table')).toHaveCount(0);
  await page.getByRole('button', { name: 'Công nghệ thông tin' }).click();
  await page.getByRole('button', { name: /Kỹ thuật phần mềm/ }).click();
  await page.getByRole('button', { name: /2022/ }).click();
  await expectNoBlockingA11yViolations(page);
  await confirm.click();

  await expect(page.getByTestId('plo-table')).toContainText('45 ghi danh: 32 đạt, 8 chưa đạt, 5 thiếu dữ liệu');
  await expect(page.getByRole('row', { name: /PLO3/ })).toContainText('Chưa đủ dữ liệu');
  await expect(page.getByTestId('dashboard-run-context')).toContainText('Không chính thức');
  await expectNoBlockingA11yViolations(page);

  await page.reload();
  await expect(page.getByTestId('current-scope')).toContainText('KTPM');
});

test('US-DASH-02/AC-3: DEAN chỉ chọn CTĐT và phiên bản; phiên bản chưa tính hiện trạng thái trống', async ({ page }) => {
  await openDashboard(page, 'DEAN');
  await expect(page.getByTestId('locked-faculty')).toContainText('CNTT - Công nghệ thông tin');
  await expect(page.getByTestId('scope-faculty')).toHaveCount(0);
  await page.getByRole('button', { name: /Kỹ thuật phần mềm/ }).click();
  await page.getByRole('button', { name: /2018/ }).click();
  await page.getByRole('button', { name: 'Xem tổng quan' }).click();
  await expect(page.getByText('Phiên bản này chưa có lần tính nào hoàn tất.')).toBeVisible();
});

for (const width of [768, 1024, 1440]) {
  test(`US-DASH-02/AC-7: không tràn ngang ở bề rộng ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await openDashboard(page, 'ADMIN');
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    await page.getByRole('button', { name: 'Công nghệ thông tin' }).click();
    await page.getByRole('button', { name: /Kỹ thuật phần mềm/ }).click();
    await page.getByRole('button', { name: /2022/ }).click();
    expect(await overflow()).toBeLessThanOrEqual(0);
    await page.screenshot({ path: testInfo.outputPath(`chon-${width}.png`), fullPage: true });
    await page.getByRole('button', { name: 'Xem tổng quan' }).click();
    await expect(page.getByTestId('plo-table')).toBeVisible();
    expect(await overflow()).toBeLessThanOrEqual(0);
    await page.screenshot({ path: testInfo.outputPath(`xem-${width}.png`), fullPage: true });
  });
}
