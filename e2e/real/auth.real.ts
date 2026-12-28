import { expect } from '@playwright/test';
import { loginAs, submitLogin, test, username } from './support';

test.describe('Đăng nhập và phân quyền với API thật (US-01, US-02)', () => {
  test('sai mật khẩu: API từ chối, ở lại trang đăng nhập và không vào được khu quản lý', async ({ page }) => {
    const loginResponse = page.waitForResponse('**/api/v1/auth/login');
    await submitLogin(page, username('admin'), 'mat-khau-sai-co-y');

    expect((await loginResponse).status()).toBe(401);
    await expect(page.getByRole('alert')).toContainText('Tên đăng nhập hoặc mật khẩu không chính xác');
    await page.goto('/mng/users');
    await expect(page).toHaveURL(/\/auth\/login\?returnUrl=/);
  });

  test('quản trị viên đăng nhập đúng: vào Tổng quan và mở được danh sách người dùng', async ({ page, adminApi }) => {
    await loginAs(page, 'admin');
    await expect(page.getByRole('heading', { name: 'Tổng quan' })).toBeVisible();

    await page.goto('/mng/users');
    // CSDL thử giữ tài khoản của các lần chạy trước nên không giả định tài khoản nào nằm ở trang đầu: đối chiếu với API.
    const firstPage = await adminApi.get<{ content: { username: string; }[]; }>('/api/v1/users?page=0&size=10');
    expect(firstPage.content.length).toBeGreaterThan(0);
    for (const user of firstPage.content) {
      await expect(
        page.getByRole('row').filter({ has: page.getByText(user.username, { exact: true }) }),
      ).toBeVisible();
    }
  });

  test('giảng viên: trang quản trị báo không có quyền và API trả 403', async ({ page, adminApi, lecturerApi }) => {
    await loginAs(page, 'lecturer');
    await page.goto('/mng/users');
    await expect(page).toHaveURL(/\/mng\/forbidden$/);
    await expect(page.getByRole('heading', { name: 'Bạn không có quyền xem trang này' })).toBeVisible();

    // Chặn ở giao diện chưa đủ: gọi thẳng API cũng phải bị từ chối. ADMIN gọi cùng địa chỉ được 200 để chắc 403 là do vai trò.
    expect((await lecturerApi.raw.get('/api/v1/users')).status()).toBe(403);
    expect((await adminApi.raw.get('/api/v1/users')).status()).toBe(200);
  });
});
