# Kiểm thử, coverage và phân tích tĩnh của UI

Tài liệu này gắn với issue UI #10 (phân tích tĩnh, cổng coverage) và #12 (E2E). Số liệu coverage dưới đây là kết quả đo
thật ngày 2026-12-27 trên nhánh `test/ui-coverage-src-app`; chạy lại bằng lệnh nêu kèm, đừng trích dẫn số cũ.

## Lệnh

| Lệnh | Tác dụng |
|---|---|
| `npm run lint` | ESLint (`angular-eslint`, `@stylistic`) trên `src/**/*.ts`, `src/**/*.html`, `e2e/**/*.ts`; phải 0 lỗi |
| `npm test` | unit test Vitest ở chế độ theo dõi (phát triển) |
| `npm run test:ci` | `ng test --no-watch --coverage`: chạy một lần, báo cáo coverage ở `coverage/LMS-UI/`, **fail nếu dưới ngưỡng** (cổng `core`) |
| `npm run test:ci:app` | như trên nhưng đo **toàn bộ `src/app`** (cấu hình `app-coverage`), báo cáo ở `coverage/LMS-UI-app/`, fail nếu dưới ngưỡng chống tụt |
| `npm run e2e:install` | tải Chromium cho Playwright (một lần) |
| `npm run e2e` | E2E Playwright + axe (tự chạy `ng serve`; đặt `E2E_BASE_URL` để trỏ tới môi trường khác) |
| `npm run e2e:real` | E2E với API và MongoDB thật, không giả lập (cần chuẩn bị trước, xem mục E2E) |

## Cổng coverage

Cấu hình trong `angular.json` (mục `test`, builder `@angular/build:unit-test`, đúng các khóa `coverageInclude`,
`coverageExclude`, `coverageReporters`, `coverageThresholds` của schema builder đã cài):

- Nhà cung cấp coverage: `@vitest/coverage-v8` 4.1.12, ghim cùng `vitest` 4.1.12 (cùng major 4, cùng phiên bản).
- Ngưỡng: **`lines` ≥ 70**. Nếu thấp hơn, `ng test` thoát với mã lỗi và CI đỏ (đã kiểm chứng bằng cách tạm đặt 99:
  báo "Coverage for lines (92.88%) does not meet global threshold (99%)", mã thoát 1).
- Báo cáo: `text`, `html`, `lcovonly` (cho SonarCloud) và `json-summary`, đều nằm trong `coverage/LMS-UI/`; CI đăng
  tải thư mục này thành artifact `coverage-report`.

### Tập tệp tính coverage (và lý do)

Tính trên `src/app/core/{builder,guards,interceptors,services,validators}/**/*.ts`, loại tệp `*.spec.ts`. Đây là mọi
mã có logic ở tầng `core` hiện có: gọi HTTP và xác thực (`services`, `interceptors`), bảo vệ route (`guards`), kiểm
tra dữ liệu nhập (`validators`) và logic danh sách phân trang (`builder`), khớp danh sách "HTTP/auth/interceptors/
guards/validators/services/builders" của rule 04. Không tính:

- `core/models`, `core/constants`: chỉ khai báo kiểu/hằng, không có hành vi để kiểm thử.
- `core/core.providers.ts`: chỉ nối cấu hình thư viện (DI), không có logic của nhóm.
- `shared/`, `layout/`, `auth/`, `main/`, `mng/` (component): không nằm trong cổng này. **Con số của cổng không nói
  gì về component**; xem phép đo toàn ứng dụng ngay dưới.

### Đo toàn bộ `src/app` (chống tụt)

Cấu hình `test.configurations.app-coverage` trong `angular.json`, chạy bằng `npm run test:ci:app`. Cổng `core` ở trên giữ
nguyên phạm vi và ngưỡng 70%; hai phép đo độc lập, phép này không thay cổng kia.

- Tính trên mọi tệp `src/app/**/*.ts` (244 tệp), kể cả tệp chưa có test nào chạm tới (tính là 0%): `*.routes.ts`,
  `*.menu.ts`, `app.config.ts`, hằng và model. Chỉ loại thứ không phải mã sản phẩm: `**/*.spec.ts` và
  `src/app/testing/**` (hàm trợ giúp cho test). Mã sinh từ template HTML không được tính.
- Ngưỡng: `lines` ≥ **85**, đặt ngay dưới số đo được (86.16%) để coverage không tụt trở lại; phần chênh khoảng 1 điểm để
  các nhánh khác đang làm song song không đỏ chỉ vì thêm vài dòng. Khi số đo tăng ổn định thì **nâng** ngưỡng theo, không
  hạ. Đây là mức chặn dưới, không phải mục tiêu.
- `vitest.app-coverage.config.ts` chỉ đổi thư mục báo cáo để không đè lên báo cáo của cổng `core` (tệp mà Sonar đọc).
- CI: job `test` trong `.github/workflows/ci.yml` chạy bước này sau cổng `core`; báo cáo nằm chung artifact
  `coverage-report`. **Chưa có lần chạy CI thật nào** để dẫn chứng: đây là workflow GitHub Actions, kho GitLab gộp hiện
  không có `.gitlab-ci.yml` nên không tự chạy bước này.

### Kết quả đo (2026-12-27)

| Phạm vi | Lines | Statements | Branches | Functions |
|---|---|---|---|---|
| Cổng `core` (`npm run test:ci`) | **92.88%** (1851/1993) | 92.93% (2051/2207) | 86.37% (1388/1607) | 93.36% (506/542) |
| Toàn bộ `src/app`, trước khi thêm test (1441 test) | 82.31% (8987/10919) | 82.42% (9936/12055) | 78.74% (7125/9049) | 76.19% (2377/3120) |
| Toàn bộ `src/app`, sau khi thêm test (1581 test) | **86.16%** (9408/10919) | 85.99% (10366/12055) | 81.83% (7405/9049) | 79.33% (2475/3120) |

Số 41.74% (518/1241 dòng) ghi trước đây đo ngày 2026-11-02, khi mã mới có khoảng 1/9 số dòng hiện nay; không còn dùng
để so sánh.

Theo thư mục (dòng lệnh, toàn bộ `src/app`):

| Thư mục | Trước | Sau |
|---|---|---|
| `core/` | 92.23% (2019/2189) | 92.33% (2021/2189) |
| `shared/` | 86.77% (820/945) | 87.30% (825/945) |
| `mng/` | 81.55% (5418/6644) | 87.78% (5832/6644) |
| `auth/` | 74.72% (133/178) | 74.72% (133/178) |
| `layout/` | 70.14% (155/221) | 70.14% (155/221) |
| `main/` (trang công khai) | 63.82% (441/691) | 63.82% (441/691) |
| `app.*.ts` (gốc) | 1.96% (1/51) | 1.96% (1/51) |

Tệp được bổ sung test (chọn theo rủi ro nghiệp vụ và số dòng chưa phủ):

| Tệp | Trước | Sau | Nội dung test thêm |
|---|---|---|---|
| `score-import.component.ts` | 84.02% | 95.86% | chặn theo vai trò, lớp, trạng thái bài; lỗi kiểm tra và xác nhận lô |
| `detail-assessment.component.ts` | 73.94% | 95.18% | xung đột 409, thay đổi chưa lưu, xóa bài, quyền theo khoa, bao phủ CLO |
| `assessment-import-modal.component.ts` | 59.69% | 88.48% | ba chế độ nhập, ca âm, chống gửi hai lần |
| `calculations-page.component.ts` | 80.51% | 97.46% | lọc, phân trang, 403/500, theo dõi lượt đang chạy |
| `reports-page.component.ts` | 80.34% | 96.90% | lọc, quyền giảng viên, liên kết trực tiếp, xuất tệp |
| `audit-diff.util.ts` | 72.36% | 93.50% | so sánh trước/sau, 0 khác thiếu, sửa điểm |
| `course-modal.component.ts` | 25.97% | 93.51% | payload, mã bất biến, 422 khóa theo CTĐT, phạm vi khoa |
| `curriculum-import.controller.ts` | 71.65% | 93.70% | ba bước nhập CTĐT và ca lỗi từng bước |
| `syllabus-import.controller.ts` | 74.39% | 92.07% | ca âm hai tệp CSV, trạng thái chờ, 409 |

Còn thấp, chưa làm: `main/landing` (hoạt ảnh trang chủ), `app.component.ts`, `main-layout`, `register`,
`program-courses-table`, `list-assessments`, `course-import-modal`. Trong cổng `core`, thấp nhất là `utils.service.ts` 66.28%.

Coverage chỉ cho biết dòng nào **đã chạy**, không chứng minh test phát hiện được lỗi. Với chín tệp test mới đã thử cài
một lỗi vào mỗi tệp nguồn tương ứng: tám lỗi bị phát hiện ngay; lỗi ở `reports-page` (bỏ điều kiện giữ báo cáo của liên
kết trực tiếp) lọt qua, nên test đó được viết lại và đã phát hiện được lỗi đó.

### Khi `main` thay đổi

Nhánh `feat/f01-ui-screens` (PR #8) viết lại `can-active.guard.ts`, `auth.service.ts`, `handler-error.service.ts`,
`auth.interceptor.ts` và hai `list-mng-*.builder.ts`, đồng thời có spec riêng cho guard/auth/handler-error cùng đường
dẫn với spec trong PR này. Người merge sau cần giải quyết xung đột: giữ spec của PR #8 cho ba tệp đó, cập nhật spec
builder theo mô hình phân trang mới (`page`/`size` thay cho `pageable`), rồi chạy lại `npm run test:ci` để xác nhận
ngưỡng.

## Truy vết test ↔ AC

Test mới gắn mã AC theo mẫu `US-xx/AC-y` trong tên `describe`:

- Dùng AC có sẵn của backend khi hành vi khớp: `US-01/AC-6`, `US-03/AC-2` (chưa xác thực bị từ chối), `US-02/AC-4`
  (không đủ vai trò → từ chối), `US-40/AC-4` (lỗi không lộ chi tiết nội bộ).
- Phần hạ tầng UI không có user story nên dùng mã tạm **`NT-UI/AC-n`** (nền tảng UI), đề xuất trong PR này và cần hai
  sinh viên xác nhận/đưa vào `doc/test-plan.md`: AC-1 bộ kiểm tra form (validators); AC-2 bảo vệ rời trang
  (`canDeactivate`); AC-3 danh sách phân trang (`createListManager*`); AC-4 tiện ích văn bản/số (`UtilsService`);
  AC-5 `FormValidatorService`; AC-6 nhận diện loại tệp theo chữ ký byte; AC-7 `FileService`; AC-8 `SeoService` và
  `LatexService`; AC-9 cấu hình runtime (`runtime-config`).

Ca âm/biên có mặt ở từng nhóm (giá trị rỗng/null, đầu vào sai định dạng, 401/403/500, mất kết nối, dữ liệu bị sửa
tay trong localStorage, URL lạ trong cấu hình...). Giá trị kỳ vọng tính tay từ đặc tả (ví dụ đọc số "1205" thành
"Một nghìn hai trăm lẻ năm"), không lấy từ chính mã.

### Hành vi hiện tại đáng chú ý (phát hiện khi viết test)

- `CheckFileTypeService.checkTypeOfBlob` ném lỗi khi tệp ngắn hơn 12 byte (chữ ký JPEG-Exif dài nhất) thay vì trả về
  chuỗi rỗng; một test ghi nhận hành vi này ("đặc tính hiện tại"). Nên sửa trước khi dùng cho tải tệp điểm.
- `auth.interceptor.ts` gắn `Authorization: Bearer` cả cho yêu cầu tới `googleapis.com` khi đã đăng nhập (nhánh
  `GOOGLE_URL` không chặn bước gắn token phía sau). Hiện không có đường gọi nào tới Google nên chưa gây rò rỉ.
- `UtilsService.readNumberAsText` bản tiếng Anh cho ra "Fif" thay vì "Five" với số 5 (chuỗi `if\s` không khớp vì kết
  quả đã được cắt khoảng trắng). Mã thừa từ khung ban đầu; test chỉ kiểm bản tiếng Việt.
- Có 6 tệp nguồn còn `eslint-disable` (các tệp thuộc khung ban đầu, trong đó `handler-error.service.ts` do nhánh khác
  đang viết lại); PR này không thêm cái nào mới.

## SonarCloud

`sonar-project.properties` cấu hình nguồn, loại trừ (`src/assets/**` chứa thư viện bên thứ ba), đường dẫn
`coverage/LMS-UI/lcov.info`. **Chưa chạy được** vì cần người có quyền tạo dự án; các bước:

1. Đăng nhập sonarcloud.io bằng tài khoản GitHub, nhập tổ chức/repo `UTE-LMS/LMS-UI`.
2. Tạo token (My Account → Security) và lưu thành secret `SONAR_TOKEN` của repo.
3. Đặt variable repo: `SONAR_ORGANIZATION`, `SONAR_PROJECT_KEY` (giá trị lấy từ trang dự án Sonar, không đoán), rồi
   `SONAR_ENABLED=true`.
4. Tắt "Automatic Analysis" trong cài đặt dự án Sonar (nếu bật sẽ xung đột với phân tích từ CI).

Mục tiêu theo rule 03: 0 Blocker/Critical, trùng lặp ≤ 3%. Sonar tính coverage trên toàn bộ nguồn nên sẽ thấp hơn
con số của cổng (xem bảng trên). Chưa có số liệu Sonar thật; đừng ước lượng.

## E2E và tiếp cận

Xem `doc/adr/0003-playwright-e2e.md`. Kết quả chạy cục bộ ngày 2026-11-02 bằng `npm run e2e` (Chromium headless,
`ng serve`): 9 test, 9 pass. Hai test axe ban đầu fail vì vi phạm thật; đã sửa mã giao diện (không tắt rule axe).
Trang forbidden và chuyển hướng 401/403 của guard chưa có trên `main` nên chưa có E2E (xem ADR 0003, mục giới hạn).

### E2E với API và MongoDB thật (`npm run e2e:real`, bổ sung 2026-12-26)

Bộ `npm run e2e` ở trên giả lập mọi lời gọi API bằng `page.route`, nên không phát hiện được lỗi ở chỗ nối giữa UI và
API (đường dẫn, tên trường, CORS, phân quyền, ghi CSDL). Bộ thứ hai, tách riêng, chạy trình duyệt thật với bản build
Angular, tệp JAR của `LMS-API` và MongoDB thật; **không giả lập API nào của hệ thống**. Test nằm ở `e2e/real/*.real.ts`:

| Test | Kiểm tra |
|---|---|
| Sai mật khẩu | API trả 401, thông báo trên form, không vào được khu quản lý |
| ADMIN đăng nhập | vào Tổng quan, mở được danh sách người dùng |
| LECTURER vào trang quản trị | trang "Không có quyền" **và** `GET /api/v1/users` trả 403 (ADMIN nhận 200) |
| Nhập điểm hợp lệ | tải tệp mẫu → tải lên → xem trước (chưa lưu gì) → xác nhận → mức đạt CLO trên giao diện; đối chiếu lại qua API với số tính tay |
| Nhập tệp có lỗi | báo đúng dòng sai, nút xác nhận bị khóa, không điểm nào được lưu |

Chuẩn bị (Docker, JDK 25; làm một lần, làm lại khi mã API hoặc UI đổi):

```
# 1. MongoDB riêng cho kiểm thử, xóa đi được bất cứ lúc nào (trong thư mục LMS-API)
docker build -f docker/mongo/Dockerfile -t lms-mongo .
docker run -d --name lms-mongo-e2e -e MONGO_PORT=27111 -p 127.0.0.1:27111:27111 lms-mongo

# 2. Tệp JAR của API (trong thư mục LMS-API; tạo src/main/resources/application.properties từ tệp mẫu nếu chưa có)
./mvnw -DskipTests package

# 3. UI (trong thư mục LMS-UI)
npm ci
npm run e2e:install
npm run e2e:real:build
```

Chạy (Git Bash; ở `cmd` dùng `set` thay cho phép gán đầu dòng):

```
E2E_MONGODB_URI='mongodb://localhost:27111/learning_outcomes?replicaSet=rs0' npm run e2e:real
```

- Playwright tự khởi động API (cổng 18111) và máy chủ tệp tĩnh của UI (cổng 14211), chạy xong tự dừng. Đổi cổng bằng
  `E2E_API_PORT`, `E2E_UI_PORT`; chỉ định JAR khác bằng `E2E_API_JAR`.
- Thiếu MongoDB, JAR hoặc bản build, hay API không khởi động được, thì lệnh **thất bại kèm lý do**, không bỏ qua test.
  Log của API: `<thư mục tạm>/lms-e2e-real-18111/api.log`.
- Dữ liệu mang nhãn **DỮ LIỆU THỬ NGHIỆM**: tài khoản do profile `demo` của API tạo, phần còn lại dựng qua API. Mỗi lần
  chạy dùng tiền tố mới và mật khẩu ngẫu nhiên (không lưu trong repo) nên chạy lại nhiều lần được mà không cần dọn. Dữ liệu
  cũ vẫn nằm trong CSDL, vì vậy chỉ dùng CSDL riêng; dọn sạch bằng `docker rm -f -v lms-mongo-e2e`.
- Bản build là cấu hình production, chỉ khác tệp `index.html`: `index.prod.html` ép chuyển sang https nên không chạy được
  ở máy cục bộ (cấu hình `e2e-real` trong `angular.json`). Service worker bị tắt trong trình duyệt kiểm thử.
- **Chưa có trong CI**: pipeline hiện tại nằm ở từng thư mục con và chỉ build một phía, chưa có job nào dựng đủ UI, API và
  MongoDB.

Kết quả cục bộ ngày 2026-12-27 (Windows 11, JDK 25, MongoDB 8.0, Chromium headless): 4 lần chạy liên tiếp trên cùng một CSDL,
mỗi lần 5/5 test pass, 30–38 giây. Thử cố ý cấu hình sai CORS của API: 3/3 test đăng nhập fail, đúng như mong đợi.

Lỗi sản phẩm phát hiện khi viết bộ này (chưa sửa): ô "Tìm tên đăng nhập" ở `/mng/users` chỉ lọc trong trang đang hiển thị,
vì `GET /api/v1/users` không có tham số tìm kiếm. Khi có hơn 10 người dùng, tìm một tài khoản nằm ở trang sau sẽ báo "Không tìm
thấy".
