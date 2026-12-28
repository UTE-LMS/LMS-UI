import { defineConfig } from 'vitest/config';

/**
 * Chỉ dùng cho cấu hình `app-coverage` trong angular.json (`npm run test:ci:app`): ghi báo cáo ra thư mục riêng để
 * không đè lên báo cáo của cổng `core` ở coverage/LMS-UI. Builder của Angular chưa có tùy chọn này trong angular.json.
 */
export default defineConfig({
  test: {
    coverage: {
      reportsDirectory: 'coverage/LMS-UI-app',
    },
  },
});
