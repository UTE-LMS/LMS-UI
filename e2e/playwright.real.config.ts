import { randomBytes } from 'node:crypto';
import { defineConfig, devices } from '@playwright/test';

/**
 * E2E với hệ thống thật (ADR 0003, bổ sung 2026-12-26): trình duyệt thật → bản build Angular → LMS-API → MongoDB.
 * Khác `playwright.config.ts` (API giả lập bằng page.route); hai bộ chạy riêng, xem doc/testing-and-quality.md.
 *
 * Playwright tự khởi động và tự dừng API và máy chủ tệp tĩnh của UI. Cần có trước: MongoDB (E2E_MONGODB_URI),
 * tệp JAR của LMS-API, bản build `npm run e2e:real:build`. Thiếu thứ nào thì lệnh dừng kèm lý do, không bỏ qua test.
 */
const apiPort = process.env['E2E_API_PORT'] ??= '18111';
const uiPort = process.env['E2E_UI_PORT'] ??= '14211';
const apiUrl = process.env['E2E_API_URL'] = `http://localhost:${apiPort}`;
const uiUrl = process.env['E2E_UI_URL'] = `http://localhost:${uiPort}`;

// Worker nạp lại tệp này nhưng thừa hưởng process.env, nên `??=` giữ một giá trị cho cả lần chạy.
// Tiền tố riêng cho mỗi lần chạy giúp tài khoản/dữ liệu không trùng; mật khẩu ngẫu nhiên, không lưu ở đâu.
process.env['E2E_RUN_KEY'] ??= `e2e${Date.now().toString(36)}`;
process.env['E2E_RUN_PASSWORD'] ??= randomBytes(24).toString('base64url');

export default defineConfig({
  testDir: './real',
  testMatch: '**/*.real.ts',
  outputDir: '../test-results/real',
  // Một worker và không tự chạy lại: test chập chờn phải lộ ra để sửa.
  workers: 1,
  retries: 0,
  forbidOnly: Boolean(process.env['CI']),
  reporter: [['list']],
  use: {
    baseURL: uiUrl,
    // Trace chứa mật khẩu và token của lần chạy, đều hết giá trị khi API dừng.
    trace: 'retain-on-failure',
    locale: 'vi-VN',
    // Service worker của bản production giữ cache giữa các lần tải và làm sự kiện mạng không ổn định.
    serviceWorkers: 'block',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      name: 'LMS-API',
      command: 'node e2e/real/start-api.mjs',
      cwd: '..',
      url: `${apiUrl}/actuator/health/readiness`,
      reuseExistingServer: false,
      timeout: 180_000,
    },
    {
      name: 'LMS-UI',
      command: 'node e2e/real/serve-ui.mjs',
      cwd: '..',
      url: uiUrl,
      reuseExistingServer: false,
      timeout: 15_000,
    },
  ],
});
