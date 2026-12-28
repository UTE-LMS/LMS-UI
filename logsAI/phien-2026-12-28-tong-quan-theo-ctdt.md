# Phiên ngày 2026-12-28 — Tổng quan theo khoa, CTĐT, phiên bản

- **Sinh viên yêu cầu:** `TinMH` (theo `git config user.name`).
- **Công cụ / mô hình:** Claude Code, `claude-opus-5-6`.
- **Phạm vi:** trang Tổng quan (`/mng/dashboard`). Không sửa backend, không thêm thư viện.
- **Prompt chính (tóm tắt):** thiết kế rồi làm trang Tổng quan sao cho trước khi hiện phải chọn: quản trị viên chọn khoa → CTĐT →
  phiên bản; trưởng khoa chọn CTĐT → phiên bản; đẹp và hợp với web; cho xem bản thiết kế trước khi viết mã. Sinh viên đã duyệt
  bản thiết kế ("duyệt"), sau đó yêu cầu push và tạo MR.
- **Quyết định do AI đề xuất, sinh viên cần xác nhận:** nhớ phạm vi đã chọn trong phiên (sessionStorage, chỉ ID, xóa khi đăng xuất);
  phó trưởng khoa dùng như trưởng khoa; giảng viên giữ trang cũ (backend không trả PI/PLO cho giảng viên); bỏ thẻ "Lớp học phần trong
  phạm vi" ở trang mới vì API không đếm được lớp theo phiên bản.
- **Thay đổi so với quyết định cũ:** US-DASH-01/AC-3 trước đây chỉ cho dùng bảng, không dùng biểu đồ. Bản thiết kế được duyệt có thanh
  phân bố đạt / chưa đạt / thiếu dữ liệu, luôn kèm số bằng chữ.
- **File AI sinh:** `src/app/mng/dashboard/{dashboard.util.ts,dashboard-scope.storage.ts}`, `lecturer-dashboard/`, `program-dashboard/`
  (gồm `scope-picker/`, `attainment-bar/`), `src/app/shared/widget/scroll-focus/`, `e2e/dashboard.e2e.ts`, các tệp `.spec.ts` đi kèm, tệp này.
- **File AI sửa:** `dashboard.component.{ts,html,spec.ts}`, `aggregate-results-table.component.{ts,html}`, `auth.service.{ts,spec.ts}`,
  `system.constant.ts`, `admin-ui.css`, `README.md`, `uml/dac-ta/13-do-luong.md`. Xóa `dashboard.component.css` (tệp rỗng).
- **Sinh viên đã sửa/rà soát:** chờ sinh viên rà soát.
- **Commit:** xem lịch sử nhánh `feat/dashboard-scope-picker`.

## Kiểm chứng đã làm

| Lệnh | Kết quả |
|---|---|
| `npm run lint` | 0 lỗi |
| `npm run test:ci` | 173 tệp, 1647/1647 test pass; dòng 93,03% |
| `npm run test:ci:app` | 1647/1647 pass; dòng toàn `src/app` 86,41% (ngưỡng 85%) |
| `npm run build` | Thành công |
| `npm run e2e` (API giả lập) | 41/41 pass, gồm 5 test mới; axe không còn vi phạm serious/critical ở hai màn mới |

Chưa làm: chạy với backend thật (`npm run e2e:real`); chụp lại ảnh Tổng quan trong `README.md`; vẽ lại sơ đồ tuần tự UC_DL02
(sơ đồ hiện chỉ đúng với luồng của giảng viên).

## Lỗi của AI đã phát hiện

| Lỗi | Cách phát hiện | Nguyên nhân | Đã sửa |
|---|---|---|---|
| Mock E2E dùng đường dẫn `/aggregates` | E2E đỏ, trang báo lỗi tải | Đoán đường dẫn, không đọc `url.constant.ts` | Đổi thành `/aggregate-results` |
| Dòng trống thừa ở đầu bảng, tiêu đề cột bảng PI đè nhau | Xem ảnh chụp thật (unit test vẫn xanh) | Dùng lại lớp `ui-pdf-table-wrapper` mà chưa xét dòng đo ẩn của nz-table và `nowrap` | Loại dòng đo khỏi CSS; cho tiêu đề xuống dòng |
| Vùng cuộn của bảng không dùng được bằng bàn phím; chữ xanh lá thiếu tương phản | axe trong E2E | nz-table không đặt `tabindex`; `emerald-600` chỉ đạt 3,65:1 (màu có sẵn từ trước) | Thêm `ScrollFocusDirective`; đổi sang `emerald-700` |

## Để vấn đáp

- **Làm gì?** `ScopePickerComponent` hiển thị các cột chọn và phát sự kiện. `ProgramDashboardComponent` gọi API danh mục, rồi lấy lần
  tính SUCCESS mới nhất của phiên bản và kết quả PLO, PI của lần tính đó.
- **Vì sao có?** PLO/PI thuộc về một phiên bản CTĐT. Hiện chung "lần tính gần nhất toàn hệ thống" dễ khiến người xem hiểu nhầm số liệu
  là của chương trình khác.
- **Tham số từ đâu?** 100 là kích thước trang tối đa của backend. Mọi tỷ lệ do API trả; giao diện chỉ sắp xếp và định dạng. "5 PI thấp
  nhất" là lựa chọn trình bày, không phải ngưỡng đo. `switchMap` để hủy yêu cầu cũ khi đổi khoa nhanh.
- **Bỏ đi thì sao?** Đo lường và báo cáo vẫn chạy; người quản lý phải vào trang Đo lường tự tìm lần tính của từng phiên bản. Khóa khoa ở
  giao diện chỉ để tiện dùng, quyền do backend kiểm tra.
