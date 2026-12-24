# Nhật ký sử dụng AI (AI Usage Log) - repo LMS-UI

Phục vụ Rubric TC2.3 và Mục 8 #5. Nhật ký này dành cho repo `LMS-UI`; repo `LMS-API` có nhật ký riêng tại
`D:\TLCN\LMS-API\logsAI\ai-usage-log.md` (cùng định dạng). Khi nộp, gộp hai nhật ký.
Quy tắc ghi: `.claude/rules/01-ai-usage-and-ownership.md`.

- Ghi đúng sự thật; kê khai phải khớp `git log` và phần vấn đáp (mâu thuẫn = G4).
- Agent điền các cột về công cụ, phạm vi, prompt, file. Cột **"Sinh viên đã sửa/rà soát"** và **"Commit"**
  do sinh viên điền sau khi đọc và hiểu mã.
- Mỗi vị trí mã AI sinh phải được sinh viên giải thích được (mục tiêu 100% khi hội đồng chọn ≥ 5 vị trí).

## A. Nhật ký phiên làm việc

| # | Ngày | Sinh viên | Công cụ / mô hình | Phạm vi | Prompt chính (tóm tắt) | File AI sinh/sửa | Sinh viên đã sửa/rà soát | Kiểm chứng đã làm | Commit |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 2026-10-20 | _chờ điền_ | Claude Code, claude-sonnet-5-5 | Soạn bộ rule cho repo UI (CLAUDE.md tự chứa + 4 rule), tạo nhật ký AI riêng cho repo | "set rule bên phần UI cho tôi" | `CLAUDE.md`, `.claude/rules/01…04`, `logsAI/ai-usage-log.md` | _Chờ sinh viên rà soát_ | Đọc `angular.json`, `app.config.ts`, `app.ts`, `app.spec.ts`, `package.json`, `.prettierrc`, `.editorconfig`, `.gitignore`, `.vscode/mcp.json`; đối chiếu rubric. Chưa chạy `ng build`/`ng test` (chưa có mã mới) | Nhánh `chore/project-setup` (sinh viên điền mã commit) |
| 2 | 2026-10-20 | _chờ điền_ | Claude Code, claude-sonnet-5-5 | Ghi quyết định "cho dùng thư viện" vào rule; ghim phiên bản theo Angular 21 | "cho dùng thư viện" | `CLAUDE.md`, `.claude/rules/01…04` | _Chờ sinh viên rà soát_ | `npm view` kiểm tra `latest` của @angular/material, primeng, angular-eslint đều cần Angular 22; xác nhận có bản 21.x (`@angular/material@21.2.14`, `primeng@21.1.10`, `angular-eslint@21.4.0`, `@vitest/coverage-v8@4.1.12`) và peerDependencies tương thích. Chưa cài gì | Nhánh `chore/project-setup` (sinh viên điền mã commit) |
| 3 | 2026-10-20 | _chờ điền_ | Claude Code, claude-sonnet-5-5 | Cài ESLint và gói coverage; vá lỗ hổng phụ thuộc; README; khung CI | "bạn hãy làm theo hướng bạn nghĩ tối ưu nhất" | `package.json`, `package-lock.json`, `angular.json`, `eslint.config.js`, `README.md`, `.github/workflows/ci.yml`, `CLAUDE.md`, `.claude/rules/03…` | _Chờ sinh viên rà soát_ | Baseline trước khi sửa: `ng test` 2 pass, `ng build` OK. `ng add angular-eslint@21.4.0`; `@vitest/coverage-v8` ghim 4.1.10 rồi 4.1.12 khớp `vitest`. `npm audit` ban đầu 26 lỗ hổng (3 critical): `npm audit fix` còn 11; `npm install` nhóm Angular bị ERESOLVE (không dùng `--force`); `ng update @angular/core@21.2.25 @angular/cli@21.2.27` thành công → `npm audit` = 0. Sau cùng `npm run lint` sạch, `ng test --coverage` 2 pass, `ng build` OK. **Chưa kiểm chứng:** `ci.yml` trên GitHub | Nhánh `chore/project-setup` (sinh viên điền mã commit) |
| 4 | 2026-10-27 | TinMH (IT) | Claude Code, claude-sonnet-5-5 | Khởi tạo tài liệu Hợp đồng API liên repo (`API-CONTRACT.md`) cho Bước 00 và lộ trình F01-F08 | "khởi tạo tài liệu hợp đồng API (D:\TLCN\LMS-UI\doc\API-CONTRACT.md) để Frontend và Backend giao tiếp thống nhất qua từng bước" | `doc/API-CONTRACT.md`, `logsAI/ai-usage-log.md` | _Chờ sinh viên rà soát_ | Đối chiếu cấu trúc `ErrorResponse` và `ErrorCode` enum trong `LMS-API`; kiểm tra định dạng ISO-8601 UTC và ObjectId 24 ký tự hex; đối soát endpoint Actuator `/actuator/health` (UP/DOWN) và `/actuator/info`; xác thực bảng ánh xạ HTTP status và hướng dẫn xử lý UI trên Angular Reactive Forms | _Chờ sinh viên điền commit_ |
| 5 | 2026-10-27 | TinMH (IT) | Teamwork Agent, Claude Sonnet | Cập nhật hợp đồng API liên repo (API-CONTRACT.md) cho F01 theo R1 và đồng bộ nhật ký AI | "Cập nhật hợp đồng API tại D:\TLCN\LMS-UI\doc\API-CONTRACT.md theo R1: chuẩn hóa tiền tố /api/v1/, loại bỏ /auth/refresh và DELETE /users/{id}, chuyển /users/me sang /auth/me, chuẩn hóa GET /users phân trang envelope, quy định mã 401 login và DTOs" | `doc/API-CONTRACT.md`, `logsAI/ai-usage-log.md` | _Chờ sinh viên rà soát_ | Đối chiếu chi tiết từng DTO và endpoint với `doc/plan/F01-nguoi-dung-phan-quyen.md`, `ADR 0002` và `ORIGINAL_REQUEST.md`; kiểm tra ràng buộc phân trang envelope chuẩn (page >= 0, 1 <= size <= 100); xác thực quy tắc xử lý mã 401 cho form đăng nhập UI; kiểm tra tính bất biến của username và các guards bảo vệ tài khoản ADMIN. | _Chờ sinh viên điền commit_ |
| 6 | 2026-10-31 | TinMH (IT) | Claude Code, claude-sonnet-5-5 | Dựng giao diện F01 (người dùng và phân quyền) theo thiết kế LOMS trên canvas: đăng nhập, danh sách/thêm/sửa người dùng, khóa/mở khóa, route + menu theo vai trò, trang "Không có quyền"; sửa lớp HTTP (interceptor, xử lý lỗi, guard) theo `API-CONTRACT.md` §3 | "build cho tôi màn hình ở F01 để tôi hoàn thiện phase này" (kèm liên kết canvas thiết kế) | `src/app/auth/login/*`, `src/app/auth/auth.routes.ts`, `src/app/mng/users/**`, `src/app/mng/forbidden/*`, `src/app/mng/mng.routes.ts`, `src/app/core/services/{auth,user,common}/*`, `src/app/core/{guards,interceptors,validators,models,constants,builder}/*`, `src/app/layout/mng/*`, `src/environments/environment.ts`, `tsconfig.json` (alias `@builder/*`), các file `*.spec.ts` | _Chờ sinh viên rà soát_ | `npm ci` (node_modules đang thiếu ng-zorro, ngx-toastr…); `npm run build:dev` và `npm run build` (production, không vượt budget); `npm run lint` = 0 lỗi; `ng test --no-watch --coverage`: 14 file, 106 test pass. Chưa chạy với backend thật và chưa xem trên trình duyệt (không có backend/trình duyệt trong phiên) | _chưa commit_ |
| 7 | 2026-11-02 | TinMH (chờ xác nhận IBS/IT) | Claude Code, claude-sonnet-5-5 (điều phối + 2 subagent) | F00 phía UI: PR #41 (thành phần dùng chung: huy hiệu trạng thái điểm, khối mẫu số, nhãn "Không chính thức", cảnh báo `isStale`, nhãn rubric/Bloom; xử lý lỗi API thống nhất: retry GET, timeout, gắn `fieldErrors` vào form, `app-error-state`) và PR #42 (ADR không SSR, cổng coverage 70% cho `core/*`, CI 7 job, Dockerfile nginx + cấu hình runtime, khung deploy staging, Playwright + axe) | "làm các issue F00, hoàn thiện toàn bộ" (staging chỉ chuẩn bị, bảo vệ `main` chỉ viết hướng dẫn, sửa hết vi phạm, tạo PR) | Xem PR #41 (base `feat/f01-ui-screens`) và #42 (base `main`); ADR `doc/adr/0001-spa-tinh-khong-ssr.md`, `0002-ci-cd-ui.md`, `0003-playwright-e2e.md`; `doc/testing-and-quality.md`; `doc/deploy/staging.md` | _Chờ sinh viên rà soát_ | Do agent chạy thật: PR #41 lint sạch, 381 test pass, build production OK; PR #42 lint sạch, 205 test pass, coverage `core/*` 92,88% (toàn `src/app` 41,74%), E2E 9/9 trên Chromium, `docker build` + smoke, Trivy sau `apk upgrade` 0, gitleaks lịch sử sạch, CI thật xanh 6 chặng. **Chưa chạy/chưa đo:** Sonar, deploy staging, thời gian commit→staging, E2E trên backend thật, kiểm tra bằng mắt trên trình duyệt (PR #41) | PR #41, #42 - chưa merge; điền mã commit sau khi merge |
| 8 | 2026-11-05 | minhat5 (chờ xác nhận IBS/IT) | Antigravity, Gemini 3.8 Flash | Tái cấu trúc layout Admin theo đúng UI.pdf: Top navbar màu xanh navy, logo trường HCMUTE, menu chỉ hiển thị chức năng đang có (Tổng quan, Người dùng, Chương trình), dropdown người dùng có nút Đăng xuất; thêm phân hệ quản trị danh mục CTĐT cho Admin (/mng/programs) | "Giờ code lại trang admin cho giống bố cục với trong file UI.pdf được không, khác cái logo thì đặt là hình logo trường có sẵn trong assets và các chức năng nào không có thì đừng đưa vào trong header hay sidebar bây giờ chỉ đưa những gì có thôi, còn ở người dùng khi đã đăng nhập bấm vô thì có nút đăng xuất" | `src/app/layout/mng/*`, `src/app/mng/programs/*`, `src/app/mng/users/list-users/*`, `src/app/core/services/program/*`, `src/app/core/models/program/*`, `src/app/core/constants/url.constant.ts`, `src/app/mng/mng.routes.ts` | _Chờ sinh viên rà soát_ | `npm test` 50 file, 564 test pass; `npx eslint` trên toàn bộ file mới/sửa = 0 lỗi; `npm run build:dev` biên dịch thành công. | _chưa commit_ |

| 9 | 2026-11-05 | minhat5 (chờ xác nhận IBS/IT) | Antigravity, Gemini 3.8 Flash | Đồng bộ API cập nhật trạng thái phiên bản CTĐT: bỏ status khỏi IProgramVersionUpdateRequest, thêm IProgramVersionStatusUpdateRequest và updateProgramVersionStatus (PUT /api/v1/program-versions/{id}/status); cập nhật form-curriculum-version và list-curriculum-versions | "giờ sửa cả bên UI cho sử dụng đúng API đi không lỗi" | `src/app/core/constants/url.constant.ts`, `src/app/core/models/program/program-version.model.ts`, `src/app/core/services/program/program-version.service.ts`, `src/app/core/services/program/program-version.service.spec.ts`, `src/app/mng/curriculum/form-curriculum-version/form-curriculum-version.component.ts`, `src/app/mng/curriculum/list-curriculum-versions/list-curriculum-versions.component.ts`, `src/app/mng/curriculum/list-curriculum-versions/list-curriculum-versions.component.html`, `src/app/mng/curriculum/list-curriculum-versions/list-curriculum-versions.component.spec.ts` | _Chờ sinh viên rà soát_ | `npm test -- --no-watch`: 56 test files, 592/592 test pass 100%; `npm run build:dev` biên dịch thành công; kiểm chứng khớp API với LMS-API | _chưa commit_ |
| 10 | 2026-11-06 | minhat5 (chờ xác nhận IBS/IT) | Antigravity, Gemini 4 Argon (Medium) | Hoàn thiện giao diện F02 Khung CTĐT & Chuẩn đầu ra (#17, #18, #19, #20): liên kết bấm trực tiếp vào tên phiên bản / nút Xem cho mọi trạng thái phiên bản để mở trang chi tiết (`DetailCurriculumVersionComponent`) gồm 4 thẻ tổng quan, bảng cây PLO/PI, ma trận đóng góp I/R/M và danh sách học phần; bỏ thanh tab không cần thiết; tách bạch chặt chẽ quyền `ADMIN` (chỉ đọc ở `/mng/curriculum`, không được sửa phiên bản hay duyệt ĐBCL theo ADR 0004 & ADR 0005); sửa lỗi độ tương phản màu WCAG AA (3 phần tử trên `/mng/forbidden` và `ManagementHeaderComponent`) | "ở giao diện khung ctdt và chuẩn đầu ra, khi bấm vào một phiên bản chương trình đào tạo nào đó cho hiện lên chi tiết bên trong như nào đi", "thôi bỏ tab đó đi nghe không hợp lí lắm bỏ luôn hiển thị tab trên giao diện luôn chỉ hiển thị bảng thôi", "admin đâu có quyền sửa phiên bản chương trình đào tạo với duyệt mà cho chức năng vô giao diện vậy", "Error: Vi phạm tiếp cận serious/critical: color-contrast (3 phần tử)" | `src/app/mng/curriculum/curriculum.routes.ts`, `src/app/mng/curriculum/list-curriculum-versions/*`, `src/app/mng/curriculum/detail-curriculum-version/*`, `src/app/layout/mng/management-header/*`, `src/app/mng/forbidden/forbidden.component.html`, `logsAI/ai-usage-log.md` | _Chờ sinh viên rà soát_ | `npx eslint src/app` = 0 lỗi; `npm run test:ci`: 56 test files, 595/595 test pass (coverage 90.44% statements, 89.66% lines); kiểm tra tỷ lệ tương phản WCAG AA ≥ 4.5:1 cho `.role-avatar-circle` (7.05:1) và văn bản trên `/mng/forbidden` (7.18:1) | PR #45 (`ad0eb7f` + bản vá color-contrast) |
| 11 | 2026-11-09 | minhat5 (IT) | Antigravity, Gemini 3.8 Flash | Giao diện nạp danh mục học phần hàng loạt từ tệp CSV (F03 US-09/AC-4, ADR 0010 - Quản trị viên): tạo `CourseImportModalComponent` hỗ trợ tải file mẫu `courses_template.csv`, kéo thả chọn file `.csv`, gọi `POST /api/v1/courses/import`, hiển thị thống kê tổng quan và bảng chi tiết các dòng lỗi Best-effort; bổ sung nút "Nhập từ CSV" trên `ListCoursesComponent` chỉ dành cho ADMIN; viết bộ unit test toàn diện cho component và service | "tạo plan code giao diện cho chức năng này đi", "bắt đầu luôn" | `src/app/core/models/course/course.model.ts`, `src/app/core/constants/url.constant.ts`, `src/app/core/services/course/course.service.ts`, `src/app/core/services/course/course.service.spec.ts`, `src/app/mng/courses/course-import-modal/**`, `src/app/mng/courses/list-courses/*`, `logsAI/ai-usage-log.md` | _Chờ sinh viên rà soát_ | `npx eslint` trên toàn bộ file mới/sửa = 0 lỗi; `npm test -- --watch=false` đạt 66/66 test files, 646/646 test pass 100%; `npm run build:dev` biên dịch thành công 0 lỗi. | `281093e` |
| 12 | 2026-11-10 | minhat5 (IT) | Antigravity, Gemini 3.8 Flash | Hoàn thiện tìm kiếm môn học, phân trang cuộn vô tận và chế độ xem môn phụ trách (`ListSyllabiComponent`): (1) Chuyển sang tìm kiếm Server-side (`GET /api/v1/courses?search=...`) có cơ chế Debounce 300ms qua RxJS Subject, `debounceTime`, `distinctUntilChanged`, `switchMap`, và `takeUntilDestroyed`; (2) Tách bạch `scopedCourses` nạp danh sách môn học trong `scopeCourseIds` qua `forkJoin(getCourseById)`, đảm bảo luôn hiển thị đầy đủ môn phụ trách; (3) Tích hợp Infinite Scroll cuộn vô tận trên dropdown `<nz-select>` qua sự kiện `(nzScrollToBottom)` và `onCourseScrollToBottom()` để tải các trang tiếp theo (`page: 1, 2...`) khi từ khóa trả về > 100 kết quả; (4) Hoàn thiện `toggleShowAllCourses()`; (5) Viết bộ 10 unit tests kiểm thử debounce, deep linking, scope phụ trách và infinite scroll | "sao tôi import vô hết rồi mà qua bên đề cương search thử học phần lập trình hướng đối tượng nó lại không hiện ra ta trong khi danh sách đã có", "cái nút showAllCourses() chưa thực sự hoạt động đúng, bấm vào không hiển thị course đang phụ trách ra", "Nếu một từ khóa tìm kiếm chung chung... xử lý tình huống này nữa" | `src/app/mng/syllabi/list-syllabi/list-syllabi.component.ts`, `src/app/mng/syllabi/list-syllabi/list-syllabi.component.html`, `src/app/mng/syllabi/list-syllabi/list-syllabi.component.spec.ts`, `logsAI/ai-usage-log.md` | _Chờ sinh viên rà soát_ | `npx eslint src/app/mng/syllabi/list-syllabi/` = 0 lỗi; `npm run build:dev` biên dịch thành công; bộ kiểm thử `npm test -- --watch=false` đạt 67/67 files, 656/656 test pass 100%. | Nhánh `feat/syllabi-course-server-search` |
| 13 | 2026-11-13 | minhat5 (IT) | Antigravity, Gemini 3.8 Flash | Đồng bộ và tái cấu trúc toàn diện phân hệ Đánh giá môn học theo đặc tả OBE v0.7 & ADR 0014: (1) Loại bỏ Rubric, luồng Approval của Head of Dept; thay bằng luồng Khóa ma trận (lock) / Mở khóa (unlock); (2) Đồng bộ ma trận câu hỏi và cấu trúc cloWeights `[{ cloId, weight }]`, outcomeMappings `[{ cloId, maxScore }]`, mức Bloom 1-6; (3) Thêm trường passThreshold (PLO/PI) và weight (PI/CLO link); (4) Cập nhật toàn bộ các modal, trang chi tiết, tổng quan độ phủ CLO/Bloom và 100% unit tests | "lên plan để refactor lại UI cho đúng với code mới hiện tại, trong plan có ghi đảm bảo sao để commit lên không bị conflict và chạy qua các test trên git khi tạo pull request", "thực hiện đi" | `src/app/core/models/assessment/*`, `src/app/core/constants/assessment-display.constant.ts`, `src/app/core/constants/url.constant.ts`, `src/app/core/services/assessment/*`, `src/app/mng/assessments/**`, `src/app/core/models/program/plo-pi.model.ts`, `src/app/core/models/course/clo.model.ts`, `src/app/mng/curriculum/**`, `logsAI/ai-usage-log.md` | _Chờ sinh viên rà soát_ | `npm run lint` = 0 lỗi; `npm run test:ci` 799/799 test pass (100%), core coverage 90.28%; `npm run build` production thành công. | `770790e` |
| 14 | 2026-11-13 | minhat5 (IT) | Antigravity, Gemini 3.8 Flash | Hoàn thiện Giai đoạn 3 & 4 theo chuẩn OBE v0.7: (1) Bổ sung nhập liệu passThreshold cho PLO, passThreshold + weight cho PI trong Wizard CTĐT; (2) Tối ưu CSS form-curriculum-version loại bỏ hoàn toàn cảnh báo vượt budget 4.0 kB của Angular production build; (3) Xây dựng giao diện nhập điểm thi theo lô 2-pha (F05b Score Import) gồm tải CSV, ánh xạ cột câu hỏi tự động, xem trước thống kê dòng hợp lệ / dòng lỗi / điểm số, cảnh báo ô trống/vắng gán 0.0, xác nhận ghi điểm (confirm) và hủy lô (rollback); (4) Viết bộ unit tests cho ScoreImportService và ScoreImportComponent | "lên plan để refactor lại UI cho đúng với code mới hiện tại...", "thực hiện đi" | `src/app/mng/curriculum/form-curriculum-version/*`, `src/app/core/models/assessment/score-import.model.ts`, `src/app/core/services/assessment/score-import.service.*`, `src/app/mng/assessments/score-import/*`, `src/app/mng/assessments/assessments.routes.ts`, `src/app/mng/assessments/detail-assessment/*`, `logsAI/ai-usage-log.md` | _Chờ sinh viên rà soát_ | `npm run lint` = 0 lỗi; `npm run test:ci`: 813/813 test pass (100%), coverage lines 90.13%; `npm run build` production 0 lỗi, 0 warning. | `e8d89eb` |
| 15 | 2026-11-17 | minhat5 | Antigravity | Đồng bộ phân trang 4 API đo lường/báo cáo (`IPagedResults`), bộ lọc `student-results` (`subjectId`, `passed`, `studentId`) & `analytics` (`subjectIds`, `passed`, `lecturerIds`, `passThreshold`), và màn hình Kiểm tra đề thi bám sát chuẩn đầu ra (`/mng/sections/:sectionId/assessment-alignment`) | "Cập nhật UI (LMS-UI, Angular 21 + TypeScript) theo thay đổi API backend LMS-API: A. Phân trang 4 API, B. Bộ lọc mới cho kết quả đo lường & ma trận đa chiều, C. Màn hình Kiểm tra đề thi có bám sát chuẩn đầu ra" | `src/app/core/constants/url.constant.ts`, `src/app/core/models/measurement/*`, `src/app/core/models/assessment/assessment.model.ts`, `src/app/core/services/measurement/*`, `src/app/core/services/course/section.service*`, `src/app/mng/calculations/*`, `src/app/mng/reports/*`, `src/app/mng/analytics/*`, `src/app/mng/dashboard/*`, `src/app/mng/sections/assessment-alignment/*`, `src/app/mng/sections/sections.routes.ts`, `src/app/mng/sections/detail-section/detail-section.component.html`, `logsAI/ai-usage-log.md` | _Chờ sinh viên rà soát_ | `npm run check` (`ng lint` + `ng build --configuration development`) = 0 lỗi; `npm run test:ci`: 99/99 test files, 1023/1023 tests pass (100%), coverage statements 93.31%, lines 92.96%. | _chưa commit_ |
| 16 | 2026-12-01 | minhat5 | Antigravity | Sửa lỗi CI job `test` và tách cấu hình dev `environment.ts` trên nhánh `feat/import-override-scores-filter-analytics`: (1) bổ sung `initState: EMPTY` cho `socialStub` trong `login.component.spec.ts`; (2) điều chỉnh điều kiện `if` bước `Upload coverage report` trong `.github/workflows/ci.yml` để không báo lỗi phụ `No files were found: coverage/` khi test fail nhưng vẫn giữ `if-no-files-found: error` khi test pass; (3) tạo mẫu `src/environments/environment.example.ts`, đưa `/src/environments/environment.ts` vào `.gitignore`/`.dockerignore` và gỡ theo dõi khỏi Git (`git rm --cached`), thêm `scripts/ensure-env.mjs` gắn vào các lệnh `npm` trong `package.json` và cập nhật `README.md` để tự khởi tạo `environment.ts` khi thiếu. | Dán lỗi CI `No files were found with the provided path: coverage/`, log 17/18 test fail trong `login.component.spec.ts` (`GoogleSigninButtonDirective`), yêu cầu sửa và gitignore `environment` kèm tạo file example. | `src/environments/environment.example.ts`, `.gitignore`, `.dockerignore`, `scripts/ensure-env.mjs`, `package.json`, `README.md`, `src/app/auth/login/login.component.spec.ts`, `.github/workflows/ci.yml`, `logsAI/ai-usage-log.md` | _Chờ sinh viên rà soát_ | Giả lập clone sạch (xóa `src/environments/environment.ts` trước khi chạy `npm run lint` và trước `npm run build`): `ensure-env.mjs` đều tự tạo lại `src/environments/environment.ts` từ `environment.example.ts`; `npm run lint` = 0 lỗi; `npm run build` production = 0 lỗi (2 cảnh báo budget sẵn có: initial 2.06 MB / 2.00 MB, `list-faculties.component.css` 4.20 kB / 4.00 kB); `npm run test:ci`: 115/115 test files, 1233/1233 tests pass (`login.component.spec.ts` 18/18 pass), coverage statements 92.1% (1809/1964), lines 92.03% (1618/1758), có `coverage/LMS-UI/lcov.info`; `git status` xác nhận `src/environments/environment.ts` đã bỏ theo dõi và bị ignore. | _chưa commit_ |
| 17 | 2026-12-10 | minhat5 | Antigravity, Gemini 4 Neon (High) | Đồng bộ `LMS-UI` với `LMS-API` (ADR 0019): gộp chức năng import CLO và import Chương học vào duy nhất luồng import Đề cương (Excel 2 sheet `CLOs` & `Chapters` hoặc CSV 2 tệp `file` + `chaptersFile`), đồng thời gỡ bỏ hoàn toàn chức năng và endpoint import chương riêng lẻ (`/chapters/import`, `/chapters/import-template`, `ChapterImportModalComponent`, `ChapterImportPanelComponent`); cập nhật `ISyllabusCsvImportResponse` (`chapterCount`, `chapters`), `SyllabusService`, `SyllabusImportModalComponent`, `DetailSyllabusComponent`, `ListSyllabiComponent`, unit tests và `doc/API-CONTRACT.md`. | "Cập nhật Frontend `LMS-UI` (Angular + TypeScript) để đồng bộ với thay đổi Backend `LMS-API` (ADR 0019): gộp chức năng import CLO và import Chương học vào duy nhất luồng import Đề cương (Excel 2 sheet hoặc CSV 2 tệp), đồng thời gỡ bỏ hoàn toàn chức năng import chương riêng lẻ." | Sửa: `src/app/core/constants/url.constant.ts`, `src/app/core/models/course/syllabus.model.ts`, `src/app/core/services/common/import-file.util.ts`, `src/app/core/services/common/import-file.util.spec.ts`, `src/app/shared/widget/import-file-picker/import-file-picker.component.ts`, `src/app/core/services/course/syllabus.service.ts`, `src/app/core/services/course/syllabus.service.spec.ts`, `src/app/mng/syllabi/detail-syllabus/detail-syllabus.component.*`, `src/app/mng/syllabi/syllabus-import-modal/syllabus-import.controller.ts`, `src/app/mng/syllabi/syllabus-import-modal/syllabus-import-modal.component.*`, `src/app/mng/syllabi/list-syllabi/list-syllabi.component.ts`, `src/app/mng/syllabi/list-syllabi/list-syllabi.component.spec.ts`, `doc/API-CONTRACT.md`, `logsAI/ai-usage-log.md`. Xóa: `src/app/mng/syllabi/chapter-import-modal/*`, `src/app/mng/syllabi/chapter-import-panel/*`. | _Chờ sinh viên rà soát_ | Quét toàn repo (`src`, `e2e`, `doc`) 0 tham chiếu tới `chapters/import`, `importChapters`, `downloadChaptersImportTemplate`, `ISyllabusChapterImportResponse`, `ChapterImportModalComponent`, `ChapterImportPanelComponent`; `npm run lint` = 0 lỗi; `npm run test:ci`: 149/149 test files, 1338/1338 tests pass (coverage statements 92.14%, lines 92.01%); `npm run build` production = 0 lỗi, 0 cảnh báo. | Nhánh `feat/syllabus-unified-import-adr0019` |
| 18 | 2026-12-10 | minhat5 | OpenCode (Muse Spark) | Đồng bộ màn hình Kiểm tra độ bám sát chuẩn đầu ra với ADR 0020 backend: thêm model IChapterBrief, uncoveredChapters/uncoveredChapterCount và mã cảnh báo CHAPTER_NOT_COVERED; hiển thị banner cấp lớp các chương chưa có bài kiểm tra bao phủ (null title chỉ hiện code); bổ sung hiển thị text warnings từ chapterCoverage ở danh sách và chi tiết bài kiểm tra (không tự tính coverage ở frontend). | Cập nhật LMS-UI theo thay đổi GET /api/v1/sections/{sectionId}/assessment-alignment (ADR 0020): 2 trường uncovered*, warnings CHAPTER_NOT_COVERED; backend cũ undefined/null coi như rỗng; đề cương chưa có chương thì không cảnh báo. | src/app/core/models/assessment/assessment.model.ts, src/app/mng/sections/assessment-alignment/assessment-alignment.component.ts, src/app/mng/sections/assessment-alignment/assessment-alignment.component.html, src/app/mng/sections/assessment-alignment/assessment-alignment.component.spec.ts, src/app/mng/assessments/list-assessments/list-assessments.component.html, src/app/mng/assessments/list-assessments/list-assessments.component.spec.ts, src/app/mng/assessments/detail-assessment/detail-assessment.component.html, src/app/mng/assessments/detail-assessment/detail-assessment.component.spec.ts, logsAI/ai-usage-log.md | _Chờ sinh viên rà soát_ | Test liên quan (alignment+list+detail+chapter-coverage-banner): 4 files, 28/28 pass; npm run lint: All files pass linting; npm run build:dev: Application bundle generation complete. Chưa kiểm chứng với backend thật (cần LMS-API ADR0020 chạy trực tiếp). | _chưa commit_ |

| 19 | 2026-12-10 | minhat5 | OpenCode (Muse Spark) | Ba cải tiến UI (giữ nguyên nhánh `main` hiện tại, chưa tạo nhánh/PR - chờ sinh viên quyết): (1) tooltip toàn văn CLO ở combobox thêm câu hỏi - gán `[nzTitle]` (thuộc tính `title` trình duyệt tự tạo, hộp đen khi lia chuột) trên `nz-option`, giữ nguyên cắt 50 ký tự của nhãn hiển thị; (2) chi tiết đề cương hiển thị thêm nội dung PI và mã+nội dung PLO cha của từng liên kết CLO-PI, tái dùng API `PIS`/`PLOS` sẵn có theo `programVersionId` (mỗi phiên bản gọi tối đa 1 lần cho PIS và 1 lần cho PLOS, lỗi tải không mất danh sách CLO), không thêm API mới ở backend, không tự tính công thức đo lường; (3) nút bật/tắt “Chỉ học phần khoa của tôi” ở Kho học phần - bật thì gửi `facultyId` của chính người dùng, tắt thì không gửi (toàn trường) cho mọi role. **Đính chính cùng phiên:** lượt đầu giả định sai “backend tự giới hạn DEAN/VICE_DEAN theo khoa”; sinh viên phản hồi đã kiểm tra backend cho xem toàn bộ, và agent đã đối chiếu trực tiếp `D:\Code\Project\LMS-API\...\CourseController.java:48-68` (không `@PreAuthorize`/không ép khoa ở `GET /api/v1/courses`) + `CourseServiceImpl.java:84-106` (chỉ lọc khi có tham số `facultyId`) - lỗi cũ là UI tự gửi `facultyId` cứng cho DEAN/VICE_DEAN; đã sửa logic ở `list-courses.component.ts` và test DEAN tương ứng (test cũ khẳng định hành vi sai nên được viết lại, không xóa/skip). Trang kiểm tra đề thi (assessment-alignment) giữ nguyên theo xác nhận của sinh viên (chỉ làm ở chi tiết đề cương). | “ở trang thêm câu hỏi vào cấu trúc đánh giá, combobox không đủ để hiển thị hết nội dung clo thì phải có phương án nào đó để hiển thị hết ra như lia chuột vào thì cái đen đen do trình duyệt tự tạo ra hiển thị hết nội dung, trang chi tiết đề cương khi hiển thị danh mục chuẩn đầu ra học phần có hiển thị liên kết với PI rồi nhưng cần hiển thị thêm nội dung của PI đó và hiển thị xem luôn là liên kết với PLO nào và nội dung là gì luôn thì cần thêm API nào tương tự cho trang kiểm tra đề thi cũng hiển thị nội dung PI với PLO luôn, ở trang học phần thì cho thêm nút để hiển thị các học phần theo khoa mà role đó được quản lý” - xác nhận phạm vi: chỉ chi tiết đề cương; nút bật/tắt “Chỉ khoa của tôi”. | `src/app/mng/assessments/assessment-item-modal/assessment-item-modal.component.ts`, `src/app/mng/assessments/assessment-item-modal/assessment-item-modal.component.html`, `src/app/mng/assessments/assessment-item-modal/assessment-item-modal.component.spec.ts`, `src/app/mng/syllabi/detail-syllabus/detail-syllabus.component.ts`, `src/app/mng/syllabi/detail-syllabus/detail-syllabus.component.html`, `src/app/mng/syllabi/detail-syllabus/detail-syllabus.component.spec.ts`, `src/app/mng/courses/list-courses/list-courses.component.ts`, `src/app/mng/courses/list-courses/list-courses.component.html`, `src/app/mng/courses/list-courses/list-courses.component.spec.ts`, `logsAI/ai-usage-log.md` | _Chờ sinh viên rà soát_ | Đọc mã ng-zorro 21.2.14 (`ng-zorro-antd-select.mjs`) xác nhận `nzTitle` → `attr.title` trên host của `NzOptionItemComponent` nên trình duyệt tự vẽ tooltip; `npm run lint` sạch; `npm run test:ci`: 149/149 test files pass (1347 tests; lần chạy đầu 1 test đỏ do `?.trim() ??` không rơi xuống bản tóm tắt khi nguyên văn rỗng - đã sửa bằng kiểm tra chuỗi rỗng tường minh, không nới assertion); `npm run build` production: Application bundle generation complete. Đối chiếu backend trực tiếp tại `D:\Code\Project\LMS-API` (đường dẫn trong CLAUDE.md `D:\TLCN\LMS-API` không tồn tại trên máy này); chưa chạy thử với backend đang sống. Sau đính chính: `npm run lint` sạch, `npm run test:ci` 149/149 files pass, `npm run build` production thành công. | _chưa commit_ |

| 20 | 2026-12-10 | minhat5 | OpenCode (Muse Spark) | Đồng bộ UI với 3 thay đổi backend đã triển khai (chưa kiểm chứng integration/MockMvc với Mongo thật; UI test bằng mock service/HttpTestingController): (A) Analytics giảng viên dùng batch enrollments `GET /api/v1/sections/enrollments?sectionIds=...` thay vòng lặp `getEnrollments` theo từng lớp + cắt size=100; chunk 100 ids/lần, lỗi 403/404 hiện rõ dưới dropdown, không fallback. (B) Chi tiết đề cương dùng `GET /api/v1/syllabi/{id}/detail` 1 request (bỏ forkJoin PI→PLO theo N PV, bỏ lọc PV gọi API lại); `IPi.ploCode` + `ISyllabusDetailResponse`/`IProgramVersionBlock`; `getCourseById` chỉ còn giữ cho kiểm tra faculty khi khóa (syllabus đã có courseCode/Name). Giữ tooltip CLO và nút lọc khoa chưa commit từ mục #19. (C) `cloCode` enrich trên `IOutcomeMapping`/`IAssessmentCloWeight`/`byClo`, totals `sectionCloWeightTotals` từ `/coverage` thay `buildSectionCloWeightMap` tự cộng ở detail/review (util giữ nguyên cho nơi khác); panel ghi “theo dữ liệu đã lưu”; `chapterCoverageView` đổi tên nhãn xem trước cục bộ. Mọi field mới optional/nullable-safe cho backend cũ. | Prompt triển khai A/B/C theo backend #8/#2/#1 kèm ràng buộc tôn trọng thay đổi chưa commit, không thêm thư viện, không tự tính đo lường, chạy lint/test/build thật, ghi log mục 20. | `src/app/core/constants/url.constant.ts`, `src/app/core/models/course/section.model.ts`, `src/app/core/models/course/syllabus.model.ts`, `src/app/core/models/program/plo-pi.model.ts`, `src/app/core/models/assessment/assessment.model.ts`, `src/app/core/services/course/enrollment.service.ts`, `src/app/core/services/course/enrollment.service.spec.ts`, `src/app/core/services/course/syllabus.service.ts`, `src/app/mng/analytics/analytics-page.component.ts`, `src/app/mng/analytics/analytics-page.component.html`, `src/app/mng/analytics/analytics-page.component.spec.ts`, `src/app/mng/syllabi/detail-syllabus/detail-syllabus.component.ts`, `src/app/mng/syllabi/detail-syllabus/detail-syllabus.component.html`, `src/app/mng/syllabi/detail-syllabus/detail-syllabus.component.spec.ts`, `src/app/mng/assessments/assessments.util.ts`, `src/app/mng/assessments/detail-assessment/detail-assessment.component.ts`, `src/app/mng/assessments/detail-assessment/detail-assessment.component.html`, `src/app/mng/assessments/detail-assessment/detail-assessment.component.spec.ts`, `src/app/mng/assessments/review-assessment/review-assessment.component.ts`, `src/app/mng/assessments/review-assessment/review-assessment.component.html`, `src/app/mng/assessments/review-assessment/review-assessment.component.spec.ts`, `src/app/mng/assessments/shared/clo-weight-status-chip/clo-weight-status-chip.component.ts`, `src/app/mng/assessments/shared/clo-weight-status-chip/clo-weight-status-chip.component.html`, `src/app/mng/assessments/shared/clo-weight-status-chip/clo-weight-status-chip.component.spec.ts`, `logsAI/ai-usage-log.md` | _Chờ sinh viên rà soát_ | `npm run lint`: All files pass linting; `npm run test:ci`: 149/149 test files, 1352/1352 tests pass; `npm run build`: Application bundle generation complete. Chưa kiểm chứng với backend thật (integration test Mongo/MockMvc chưa chạy theo bối cảnh backend). | _chưa commit_ |

| 21 | 2026-12-10 | minhat5 | OpenCode (Muse Spark) | Thay toàn bộ gạch dài U+2014 (em dash) và gạch vừa U+2013 (en dash) thành gạch thường '-' trong toàn bộ src (trừ thư viện `src/assets/libs` và file `.map`): đợt 1 thay 72+7 vị trí trong file dirty AI tạo/sửa, đợt 2 thay tiếp 34 vị trí U+2013 trong cùng phạm vi, đợt 3 quét toàn src thay 215 U+2014 + 65 U+2013 còn sót trong 92 file committed. Giữ nguyên thư viện ngoài và sourcemap. | "thay toàn bộ - dài do AI tạo ra thành - thường theo mã html" / "thay cả U+2013" / "thay trong toàn bộ src code luôn" | `logsAI/ai-usage-log.md` và toàn bộ `src/**` trừ `src/assets/libs/**` và `*.map` (92 file đợt toàn-src; danh sách đầy đủ trong `git diff --stat`) | _Chờ sinh viên rà soát_ | Quét lại toàn src (trừ libs/.map): 0 U+2014, 0 U+2013; libs/.map giữ nguyên 56 ký tự; `npm run lint` sạch; `npm run test:ci` 149/149 files pass; `npm run build` production thành công. | _chưa commit_ |

| 22 | 2026-12-10 | minhat5 | OpenCode (Muse Spark) | Đồng bộ UI đợt 2 backend (A/B/C đã xong ở mục #20, đợt này làm D-G; integration/MockMvc chưa kiểm chứng, test bằng mock service): (D) `GET /sections/{id}/assessments-workspace` cho nhánh SECTION của list-assessments (1 request thay chuỗi 5-6), templates rỗng hiện "Không có khung mẫu khả dụng", nhánh TEMPLATE giữ nguyên. (E) `GET /calculation-runs/dashboard-summary` thay đếm sections size=1 + tự chọn run + aggregates theo level; latestSuccessfulRun null hiện trạng thái trống, lecturer-only ẩn PI/PLO kèm ghi chú quyền. (F) Scores page mới `IAssessmentScorePageResponse` (sectionCode/itemColumns), bỏ getSection đợt 2, cột pivot từ itemColumns backend, phân trang vẫn theo sinh viên. (G) `ISection.termStatus`, `IImportBatch.uploadedByName/confirmedByName`; score-import/roster-import bỏ getTermById (depth 3->2), null không chặn oan; import-batches hiện tên fallback "-". Mọi field mới optional/nullable-safe. | Prompt triển khai đợt 1+đợt 2 A-H kèm ràng buộc tôn trọng working tree (đặc biệt detail-syllabus A/B/C), không thêm thư viện, không tự tính đo lường, chạy lint/test/build thật. | `src/app/core/constants/url.constant.ts`, `src/app/core/models/course/section.model.ts`, `src/app/core/models/measurement/measurement.model.ts`, `src/app/core/models/assessment/assessment.model.ts`, `src/app/core/models/assessment/score-import.model.ts`, `src/app/core/services/course/section.service.ts`, `src/app/core/services/measurement/calculation.service.ts`, `src/app/core/services/assessment/assessment.service.ts`, `src/app/mng/assessments/list-assessments/list-assessments.component.ts`, `src/app/mng/assessments/list-assessments/list-assessments.component.html`, `src/app/mng/assessments/list-assessments/list-assessments.component.spec.ts`, `src/app/mng/dashboard/dashboard.component.ts`, `src/app/mng/dashboard/dashboard.component.html`, `src/app/mng/dashboard/dashboard.component.spec.ts`, `src/app/mng/assessments/assessment-scores/assessment-scores.component.ts`, `src/app/mng/assessments/assessment-scores/assessment-scores.component.html`, `src/app/mng/assessments/assessment-scores/assessment-scores.component.spec.ts`, `src/app/mng/assessments/score-import/score-import.component.ts`, `src/app/mng/assessments/score-import/score-import.component.spec.ts`, `src/app/mng/sections/roster-import/roster-import.component.ts`, `src/app/mng/sections/roster-import/roster-import.component.html`, `src/app/mng/sections/roster-import/roster-import.component.spec.ts`, `src/app/mng/assessments/import-batches/import-batches.component.html`, `logsAI/ai-usage-log.md` | _Chờ sinh viên rà soát_ | `npm run lint` sạch; `npm run test:ci` lần 1 đỏ 1 test timeout ở calculations-page (phép hợp quyền, không đụng D-G; chạy riêng file đó 8/8 pass trong 28s), các màn D-G pass; `npm run build` production thành công. Chưa kiểm chứng với backend thật. | _chưa commit_ |
| 23 | 2026-12-12 | minhat5 | Antigravity, Gemini 4 Neon (Medium) | Đồng bộ `LMS-UI` với `LMS-API` (ADR 0022): gỡ bỏ hoàn toàn cơ chế `verification` (`VerificationStatus`, `IVerification*`, `verification`, `verificationStatus`, `VerificationBadgeComponent`, `VERIFICATION_DISPLAY`, `LINK_NOT_VERIFIED`) và endpoint/hàm `confirm-import` ở luồng import CTĐT & Đề cương (`ProgramVersionService`, `SyllabusService`); đồng bộ luồng import 2 bước stateless preview (`/import/preview` trả `programVersionId`/`syllabusId` có thể `null`) -> gửi lại file + form data lên `/import`; giữ nguyên luồng nhập điểm `ImportBatch` (`score-import`). | "Cập nhật Frontend (`LMS-UI`, Angular + TypeScript) để đồng bộ với thay đổi mới nhất từ Backend `LMS-API` (ADR 0022: bỏ hoàn toàn cơ chế `verification` và endpoint `confirm-import` ở luồng import CTĐT & Đề cương)." | Xóa: `src/app/core/models/measurement/verification.model.ts`, `src/app/core/models/program/program-verification.model.ts`, `src/app/shared/widget/verification-badge/*`. Sửa: `src/app/core/constants/{measurement-display.constant.ts,url.constant.ts}`, `src/app/core/models/program/{program.model.ts,program-version.model.ts,plo-pi.model.ts}`, `src/app/core/models/course/{syllabus.model.ts,clo.model.ts}`, `src/app/core/models/measurement/report-context.model.ts`, `src/app/core/services/program/program-version.service.*`, `src/app/core/services/course/syllabus.service.*`, `src/app/mng/curriculum/curriculum-version-import-modal/*`, `src/app/mng/curriculum/list-curriculum-versions/*`, `src/app/mng/curriculum/detail-curriculum-version/{detail-curriculum-version.component.spec.ts,clo-pi-matrix-table/clo-pi-matrix-table.component.spec.ts,clo-pi-links-import-modal/*}`, `src/app/mng/syllabi/syllabus-import-modal/*`, `src/app/mng/syllabi/list-syllabi/*`, `src/app/shared/widget/{unofficial-label/*,report-context-block/report-context-block.component.spec.ts}`, `src/app/testing/e2e/{test-helpers.ts,tier4-workflow-qa.spec.ts}`, `logsAI/ai-usage-log.md`. | _Chờ sinh viên rà soát_ | Quét `src/` 0 tham chiếu sót ngoài `score-import` (`ImportBatch`); `npm run lint` = 0 lỗi; `npm run test:ci`: 148/148 test files, 1352/1352 tests pass (statements 91.84%, lines 91.68%); `npm run build` production = 0 lỗi, 0 cảnh báo. Chưa kiểm chứng với backend thật. | _chưa commit_ |
| 24 | 2026-12-14 | minhat5 | Antigravity, Gemini 4 Neon (Medium) | Đồng bộ quy tắc khóa trạng thái với `LMS-API` + hỗ trợ kéo-thả cho toàn bộ vùng chọn tệp import (`compact` & `dropzone`): (1) `DetailCurriculumVersionComponent` hiển thị thông báo/tooltip khóa cấu trúc PLO/PI ở trạng thái `ACTIVE`/`ARCHIVED` (chỉ xem, cần import phiên bản CTĐT mới nếu thay đổi); (2) `CloPiMatrixTableComponent` & `CloPiLinksImportModalComponent`: disable nút Import liên kết CLO-PI khi phiên bản CTĐT `ARCHIVED`, đề cương `ARCHIVED`, hoặc đã có liên kết (`links.length > 0`) kèm tooltip `"Ánh xạ CLO-PI đã được thiết lập và khóa, không thể import đè lại"`, hiển thị rõ lỗi `422 CLO_PI_LINK_LOCKED`; (3) `ScoreImportComponent` gỡ bỏ điều kiện chặn `syllabusStatus === 'ARCHIVED'`, giữ chặn theo `section.status === 'LOCKED'`, `termStatus` (`SCORE_LOCKED`/`CLOSED`), `assessment.status === 'DRAFT'`, đồng thời cập nhật thông điệp hộp thoại khóa CTĐT/đề cương; (4) `ImportFilePickerComponent` hỗ trợ kéo-thả tệp ở cả `variant="compact"` và `variant="dropzone"`. | "giao diện các trang import có trang cho kéo thả file từ ngoài vào có trang không cho chỉnh sửa lại để cho phép hết"; "Cập nhật UI trong repo `LMS-UI` để đồng bộ với quy tắc khóa trạng thái mới vừa cập nhật ở backend `LMS-API` (PLO/PI, CLOPI, Nhập điểm khi ARCHIVED, unit test, lint/test, ai-usage-log.md)." | `src/app/shared/widget/import-file-picker/*`, `src/app/mng/curriculum/detail-curriculum-version/{detail-curriculum-version.component.*,clo-pi-matrix-table/*,clo-pi-links-import-modal/*}`, `src/app/mng/curriculum/list-curriculum-versions/list-curriculum-versions.component.ts`, `src/app/mng/assessments/score-import/score-import.component.*`, `src/app/mng/syllabi/{detail-syllabus/detail-syllabus.component.ts,list-syllabi/list-syllabi.component.ts,syllabus-import-modal/syllabus-import-modal.component.html}`, `logsAI/ai-usage-log.md`. | _Chờ sinh viên rà soát_ | `npm run check` (`ng lint` + `ng build --configuration development`) = 0 lỗi; `npx ng test --no-watch` toàn bộ 148/148 test files, 1360/1360 tests pass (100%). Chưa kiểm chứng trực tiếp với backend `LMS-API` đang chạy. | _chưa commit_ |
| 25 | 2026-12-14 | minhat5 | Antigravity, Gemini 4 Neon (Medium) | Đồng bộ quyền đổi trạng thái lớp học phần (`PUT /api/v1/sections/{id}/status`) trên `DetailSectionComponent`: mở nút "Đổi trạng thái lớp" cho `LECTURER` phụ trách lớp (`OPEN` <-> `CLOSED` -> `LOCKED`), disable kèm tooltip/banner `"Lớp đã khóa sổ điểm (LOCKED). Liên hệ Trưởng/Phó khoa nếu cần mở lại."` khi `LECTURER` thuần xem lớp `LOCKED`; giữ nguyên ẩn nút "Đổi giảng viên" với `LECTURER`, giữ bắt buộc nhập `reason` khi `ADMIN`/`DEAN`/`VICE_DEAN` mở lại từ `LOCKED`, và hiển thị nguyên văn thông điệp lỗi `403`/`422` từ backend. | "Cập nhật UI trong repo `LMS-UI` để đồng bộ với quyền đổi trạng thái lớp học phần mới vừa cập nhật ở backend `LMS-API` (LECTURER đổi OPEN/CLOSED/LOCKED, khóa mở lại LOCKED, unit test, lint/test, ai-usage-log.md)." | `src/app/mng/sections/detail-section/detail-section.component.ts`, `src/app/mng/sections/detail-section/detail-section.component.html`, `src/app/mng/sections/detail-section/detail-section.component.spec.ts`, `logsAI/ai-usage-log.md`. | _Chờ sinh viên rà soát_ | `detail-section.component.spec.ts` 28/28 tests pass; `npm run check` (`ng lint` + `ng build --configuration development`) = 0 lỗi. Chưa kiểm chứng trực tiếp với backend `LMS-API` đang chạy. | _chưa commit_ |
| 26 | 2026-12-14 | minhat5 | Antigravity, Gemini 4 Neon (Medium) | Đồng bộ UI Import bài đánh giá / mẫu bài đánh giá / ma trận câu hỏi (`AssessmentService`, `AssessmentImportModalComponent`) với thiết kế 2 sheet mới của `LMS-API`: bỏ hoàn toàn `chapterCodes`, tách `CloWeights` (`cloCode`, `cloWeight`) khỏi `Items` (`itemCode`, `bloomLevel`, `cloCode`, `maxScore`); tải mẫu `GET /syllabi/{id}/assessments/import-template` ưu tiên `.xlsx` 2 sheet kèm `chapterIds` đang chọn trên form và hỗ trợ 2 nút CSV (`part=items` & `part=cloWeights`) kèm gợi ý chọn chương trước; khi chọn tệp `.csv` hiển thị ô chọn tùy chọn `cloWeightsFile` và append vào `FormData`, khi chọn `.xlsx` tự ẩn/xóa `cloWeightsFile`; hiển thị nguyên văn lỗi/cảnh báo từ backend. | "Cập nhật UI trong repo `LMS-UI` cho chức năng Import bài đánh giá / mẫu bài đánh giá / ma trận câu hỏi để đồng bộ với thiết kế 2 sheet mới ở backend `LMS-API`." | `src/app/core/services/assessment/assessment.service.ts`, `src/app/core/services/assessment/assessment.service.spec.ts`, `src/app/mng/assessments/assessment-import-modal/assessment-import-modal.component.ts`, `src/app/mng/assessments/assessment-import-modal/assessment-import-modal.component.html`, `src/app/mng/assessments/assessment-import-modal/assessment-import-modal.component.spec.ts`, `logsAI/ai-usage-log.md`. | _Chờ sinh viên rà soát_ | `assessment.service.spec.ts` (14/14) & `assessment-import-modal.component.spec.ts` (4/4): 18/18 tests pass; `npm run check` (`ng lint` + `ng build --configuration development`) = 0 lỗi. Chưa kiểm chứng trực tiếp với backend `LMS-API` đang chạy. | _chưa commit_ |
| 27 | 2026-12-14 | minhat5 | Antigravity, Gemini 4 Neon (Medium) | Gỡ bỏ phần ánh xạ cột thủ công ("2. Ánh xạ cột dữ liệu trong tệp") khỏi `ScoreImportComponent`, giữ luồng chọn tệp điểm `.csv`/`.xlsx` -> tải lên & phân tích (`Validate`) -> hiển thị thống kê và bảng các dòng lỗi tương tự các màn hình import khác. | "không cần đâu bỏ đi sai đâu báo lỗi đó hiển thị các dòng lỗi giống như các chức năng import khác thôi" | `src/app/mng/assessments/score-import/score-import.component.html`, `src/app/mng/assessments/score-import/score-import.component.ts`, `src/app/mng/assessments/score-import/score-import.component.spec.ts`, `logsAI/ai-usage-log.md`. | _Chờ sinh viên rà soát_ | `score-import.component.spec.ts` 18/18 tests pass; `npm run check` (`ng lint` + `ng build --configuration development`) = 0 lỗi. Chưa kiểm chứng trực tiếp với backend `LMS-API` đang chạy. | _chưa commit_ |
| 28 | 2026-12-15 | minhat5 | Antigravity, Gemini 4 Neon (Medium) | Rà soát & sửa các vi phạm kiến trúc theo `angular_component_rulebook.md` và `angular_model_service_rulebook.md`, đồng thời bổ sung widget `BreadcrumbComponent` và breadcrumb route-driven cho toàn bộ `/mng/*`: (1) bỏ `standalone: true` ở 3 component, thêm `DestroyRef` vào `takeUntilDestroyed(this.destroyRef)` ở `detail-users`, bỏ `triggerReload()` dư thừa trong `ngOnInit()` của `list-faculties`, thêm `readonly` cho `inject()`/`signal()`/`model()`/`input()` ở 7 component + 2 service; (2) sửa alias `@layouts/*` trong `tsconfig.json` (`src/app/layout/*`) và import `@models/assessment/assessment.model` ở `section.model.ts`; (3) chuẩn hóa tiền tố `I` cho 15 interface model trong `student.model.ts` và `measurement.model.ts` (cập nhật 21 file) và gỡ 3 alias dư ở `term.model.ts`; (4) bổ sung `[nzScroll]` cho 8 `nz-table` (thêm `nzSize="middle"` ở `list-curriculum-versions`) và `(keydown.enter)="$event.preventDefault()"` cho 2 form modal; (5) tạo `BreadcrumbComponent` (`@widget/breadcrumb`), khai báo `data.breadcrumb`/`breadcrumbParents` trong `mng.routes.ts` và 6 route con, tích hợp vào `ManagementLayoutComponent` (duyệt từ `this.route.root` tránh lặp `/mng/mng/*`). | "check lại toàn bộ project xem đã làm kiến trúc đúng với rulebook chưa", "sửa lại cho đúng kiến trúc đồng thời bổ sung thêm breadcrumb cho mng" | `tsconfig.json`, `src/app/auth/{auth.routes.ts,register/*,reset-password/*}`, `src/app/main/main.routes.ts`, `src/app/layout/{main/*,mng/management-header/*,mng/management-layout/*}`, `src/app/core/models/{course/section.model.ts,course/term.model.ts,student/student.model.ts,measurement/measurement.model.ts}`, `src/app/core/services/{measurement/*,student/*}`, `src/app/mng/{mng.routes.ts,users/*,curriculum/*,syllabi/*,sections/*,assessments/*,reports/*,calculations/*,analytics/*,dashboard/*,faculties/*,courses/*,students/*}`, `src/app/shared/component-shared/{trace-modal/*,measurement/*}`, `src/app/shared/widget/{breadcrumb/*,import-error-table/*}`, `logsAI/ai-usage-log.md`. | _Chờ sinh viên rà soát_ | `npm run build:dev` = 0 lỗi (chạy lại lần cuối sau khi sửa `ManagementLayoutComponent`); `eslint` sạch 0 lỗi (đã sửa lỗi `no-unsafe-*` trên `breadcrumb.component.spec.ts` và kiểm tra lại `management-layout.component.ts`); test mục tiêu với `$env:NODE_OPTIONS="--localstorage-file=..."` (do máy chạy Node v26.12.1 làm `localStorage` bị `undefined` nếu thiếu cờ này): 7/7 test files, 65/65 tests pass (`breadcrumb`, `management-layout`, `detail-users`, `list-faculties`, `list-students`, `reports-page`, `calculations-page`). | _chưa commit_ |
| 29 | 2026-12-16 | minhat5 | Antigravity, Gemini 4 Neon (Medium) | Cập nhật trang bảng điểm (`AssessmentScoresComponent`) hiển thị thêm mức đạt từng CLO cho từng sinh viên theo hợp đồng Backend Phương án 1 (`AssessmentScorePageResponse`: `cloColumns`, `studentCloAttainments`): thêm `IScoreCloColumn` và `IStudentCloAttainmentCell` trong `assessment.model.ts`, giữ optional tương thích ngược; hiển thị cột CLO kèm ngưỡng đạt trên header, phần trăm & nhãn Đạt/Chưa đạt với `COMPUTED`, nhãn trạng thái `RESULT_STATUS_LABEL`/`PLACEHOLDER` với `INSUFFICIENT_DATA`/`NOT_APPLICABLE` (không hiển thị `0%`), hỗ trợ bấm `Truy vết` mở `TraceModalComponent` khi có `resultId`, cập nhật `tableScroll` và bổ sung 4 unit test mới; sau đó gỡ bỏ thẻ thống kê "Tỷ lệ điểm TB (trang hiện tại)" và `averagePercentage` theo yêu cầu. | "Cập nhật trang bảng điểm bài kiểm tra (`AssessmentScoresComponent`) để hiển thị thêm mức đạt của từng CLO cho từng sinh viên theo dữ liệu backend mới bổ sung ở Phương án 1..."; "xoá luôn tỷ lệ điểm trung bình đi" | `src/app/core/models/assessment/assessment.model.ts`, `src/app/mng/assessments/assessment-scores/assessment-scores.component.ts`, `src/app/mng/assessments/assessment-scores/assessment-scores.component.html`, `src/app/mng/assessments/assessment-scores/assessment-scores.component.spec.ts`, `logsAI/ai-usage-log.md`. | _Chờ sinh viên rà soát_ | `npm run lint` = 0 lỗi (`All files pass linting.`); `assessment-scores.component.spec.ts` (với `$env:NODE_OPTIONS="--localstorage-file=..."`): 12/12 tests pass; `npm run build` (production) & `npm run build:dev` = 0 lỗi (trước khi gỡ `averagePercentage`), sau gỡ `averagePercentage` đã chạy lại `npm run lint` và `assessment-scores.component.spec.ts` 12/12 pass. Chưa chạy với backend sống và chưa chạy toàn bộ suite. | `bebd601` (PR #93) + bản sửa cục bộ chưa commit |
| 30 | 2026-12-24 | minhat5 | Antigravity, Gemini Neon (Medium) | Đưa trang giới thiệu công khai (`LandingComponent`) vào dùng chung `MainLayoutComponent` và đồng bộ `MainHeaderComponent` trên mọi trang thuộc `MainLayout` (`/`, `/auth/*`, `/programs`) theo rulebook: (1) chuyển route `''` (`LandingComponent`) vào `children` của `MainLayoutComponent` trong `main.routes.ts`; (2) `MainLayoutComponent` nhận diện `isLandingPage()` để render `<main class="flex-1"><router-outlet /></main>` tràn màn hình (không bọc khung `nz-content`), giữ `<app-main-header [isLanding]="isLandingPage()" />` ở trên và `<app-main-footer />` ở dưới; (3) `MainHeaderComponent` giữ logo `ute_bdrp.png`/`ute_logo.png` cũ, gỡ nút `Hướng dẫn` & `VI/EN` cũ, đồng bộ style header giống `youth.hcmute.edu.vn` (tab dạng pill xanh khi active cho `Trang chủ`, tab chữ + icon xanh không viền cho `Chương trình đào tạo`, `Đề cương` tạm chưa gán link, nút `Đăng nhập` dạng pill đỏ có icon user khi chưa đăng nhập, và menu tài khoản/đăng xuất khi đã đăng nhập dùng `[nzTrigger]="'click'"` + `[nzPlacement]="'bottomRight'"` tránh giựt/lệch khi rê chuột xuống); (4) `LandingComponent` bỏ header/footer riêng và khối `.legal`, đổi màn kết `.closing` sang `<section class="closing" aria-labelledby="landing-closing-title">`; (5) cập nhật unit test `landing.component.spec.ts`, `main-header.component.spec.ts` và E2E `e2e/routing.e2e.ts`. | "đọc lại rulebook trước khi thực hiện việc sau: ở trang landing page hiện tại đang bị khác header cũ với footer cũ..."; "ý tôi là cái landing page cũng sử dụng main-layout luôn ý nhưng sửa theo yêu cầu trên"; "bỏ tag legal trong landing đi"; "sao chuyển sang trang login vẫn là header cũ vậy" (chọn đồng bộ toàn bộ `MainLayout`). | `src/app/main/main.routes.ts`, `src/app/layout/main/main-layout/main-layout.component.*`, `src/app/layout/main/main-header/main-header.component.*`, `src/app/main/landing/landing.component.*`, `e2e/routing.e2e.ts`, `logsAI/ai-usage-log.md`. | _Chờ sinh viên rà soát_ | `npm run lint` = 0 lỗi (`All files pass linting.`); `landing.component.spec.ts` (4/4) & `main-header.component.spec.ts` (3/3) với `$env:NODE_OPTIONS="--no-experimental-webstorage"` (Node v26.12.1): 7/7 tests pass; `npm run build` (production) = 0 lỗi, 0 cảnh báo. Chưa chạy Playwright E2E trên trình duyệt thật. | _chưa commit_ |
| 31 | 2026-12-24 | minhat5 | Antigravity, Gemini Neon (Medium) | Xây dựng luồng tra cứu tách trang theo đúng rulebook khi bấm tab `Chương trình đào tạo` trên `MainHeaderComponent`: (1) gắn route `/catalog` (`catalog.routes.ts`, `UrlConstant.ROUTE.MAIN.CATALOG_*`) cho tab `Chương trình đào tạo` kèm highlight `.is-active`; (2) `CatalogFacultiesComponent` (`/catalog/faculties`) gọi `GET /api/v1/faculties` dạng thẻ tương tự `HomeProgramPickerComponent`, xử lý nhiều khoa bằng phân trang server-side (`nz-pagination`, 12/24/48 mỗi trang) và tìm kiếm debounce 350ms; (3) `CatalogProgramsComponent` (`/catalog/faculties/:facultyId/programs`) hiển thị thẻ CTĐT của khoa kèm tìm kiếm/phân trang và breadcrumb; (4) `CatalogProgramVersionsComponent` (`/catalog/faculties/:facultyId/programs/:programId/versions`) tích hợp đầy đủ phân trang + lọc server-side của `GET /api/v1/program-versions` (`page`, `size`, `programId`, `facultyId`, `cohort`, `status`, `search`), lưới thẻ tối đa 4 cột/hàng kèm `nz-pagination` (8/16/24 bản/trang), xem tab Chuẩn đầu ra (PLO/PI) và tab Học phần theo học kỳ; (5) `CatalogCourseSyllabiComponent` (`/catalog/faculties/:facultyId/programs/:programId/versions/:versionId/courses/:courseId/syllabi`) gọi thẳng `getSyllabiByCourse` (hiện đầy đủ mọi phiên bản đề cương kể cả khi chưa liên kết CLO-PI, kèm lọc `search`/`status`, lưới tối đa 4 cột và `nz-pagination` 8/16/24 đề cương/trang như trang phiên bản CTĐT) và 1 request `GET /api/v1/syllabi/{id}/detail` hiển thị Danh mục Chuẩn đầu ra Học phần (CLO + mức Bloom + ngưỡng đạt mặc định) và Danh mục Chương & Phân bổ CLO theo chương (bỏ phần ma trận/liên kết CLO-PI, tỷ trọng CLO và bỏ `forkJoin`/`getCloPiMatrix`); (6) bổ sung 4 file unit test mới và cập nhật `main-header.component.spec.ts`. | "giờ khi bấm vào tab chương trình đào tạo thì hiển thị ra các khoa hiện có trong hệ thống thông qua api GET /api/v1/faculties thành các thẻ component gioongs như home-program-picker, nhớ có xử lí tình huống nếu có quá nhiều khoa, sau khi chọn khoa thì sẽ sang trang hiển thị các chương trình đào tạo hiện có của khoa đó và sau khi chọn chương trình đào tạo thì sẽ có các phiên bản chương trình để xem và tương tự khi trong chương trình sẽ có các đề cương giống như trang home hiện có nhưng tách từng trang thành component riêng tránh code quá nhiều trong 1 trang nhớ đảm bảo rulebook" | `src/app/core/constants/url.constant.ts`, `src/app/main/main.routes.ts`, `src/app/layout/main/main-header/main-header.component.*`, `src/app/main/catalog/catalog.routes.ts`, `src/app/main/catalog/catalog-faculties/*`, `src/app/main/catalog/catalog-programs/*`, `src/app/main/catalog/catalog-program-versions/*`, `src/app/main/catalog/catalog-course-syllabi/*`, `logsAI/ai-usage-log.md`. | _Chờ sinh viên rà soát_ | `npm run lint` = 0 lỗi (`All files pass linting.`); 5 file unit test (`catalog-faculties`, `catalog-programs`, `catalog-program-versions`, `catalog-course-syllabi`, `main-header`) với `$env:NODE_OPTIONS="--no-experimental-webstorage"`: 5/5 files, 12/12 tests pass; `npm run build` (production) = 0 lỗi, 0 cảnh báo. Chưa kiểm chứng với backend sống. | _chưa commit_ |
| 32 | 2026-12-24 | minhat5 | Antigravity, Gemini Neon (Medium) | Gắn luồng tra cứu cho tab `Đề cương` trên `MainHeaderComponent`: (1) thêm route `/catalog/courses` (`CatalogCoursesComponent`) và `/catalog/courses/:courseId/syllabi` (tái sử dụng trực tiếp `CatalogCourseSyllabiComponent` với breadcrumb `Đề cương học phần > Tên học phần`), gắn `routerLink` + highlight `.is-active` cho tab `Đề cương`; (2) xây dựng `CatalogCoursesComponent` gọi `GET /api/v1/courses` (`CourseService.getCourses`) hiển thị dạng thẻ học phần kèm lọc theo Khoa (`nz-select`), tìm kiếm debounce 350ms, phân trang server-side (`nz-pagination`, 12/24/48 học phần/trang), trạng thái skeleton/rỗng/lỗi; (3) bổ sung unit test `catalog-courses.component.spec.ts` và cập nhật `main-header.component.spec.ts`. | "ở tab đề cương khi bấm vào sẽ hiển thị danh sách học phần hieện có trên hệ thống thiết kế sao cho đẹp và đảm bảo rulebook, nhớ phân trang, khi chọn 1 học phần sẽ chuyển sang xem chi tiết đề cương với nội dung giống như bên catalog đó" | `src/app/core/constants/url.constant.ts`, `src/app/main/catalog/catalog.routes.ts`, `src/app/layout/main/main-header/main-header.component.*`, `src/app/main/catalog/catalog-courses/*`, `src/app/main/catalog/catalog-course-syllabi/catalog-course-syllabi.component.ts`, `logsAI/ai-usage-log.md`. | _Chờ sinh viên rà soát_ | `npm run lint` = 0 lỗi (`All files pass linting.`); 3 file unit test (`catalog-courses`, `catalog-course-syllabi`, `main-header`) với `$env:NODE_OPTIONS="--no-experimental-webstorage"`: 3/3 files, 9/9 tests pass; `npm run build` (production) = 0 lỗi, 0 cảnh báo. Chưa kiểm chứng với backend sống. | PR #100 (`e55037d`) |
| 33 | 2026-12-24 | minhat5 | Antigravity, Gemini Neon (Medium) | Thay thế hoàn toàn `src/app/main/home/` (`/programs`): (1) chuyển đích điều hướng mặc định sau đăng nhập (`LoginComponent`), sau đổi mật khẩu (`ChangePasswordComponent`) và nút CTA khi đã đăng nhập trên `LandingComponent` sang `/mng/dashboard`; (2) thêm nút `Về trang chủ` (`data-testid="mng-back-to-main"`, link `/`) ngay phía trên footer của sidebar `ManagementHeaderComponent` để chuyển ngược về cổng công khai từ mọi trang `/mng/*`; (3) gỡ route `/programs`, `UrlConstant.ROUTE.MAIN.PROGRAMS` và xóa thư mục `src/app/main/home/`; (4) cập nhật unit tests (`login`, `change-password`, `landing`, `management-header`) và E2E (`e2e/login.e2e.ts`, `e2e/routing.e2e.ts`). | "thay thế đi sau kkhi đăng nhập đổi mật khẩu thì sang trang landing hoặc mng/dashboard. đôgnf thời ở trang mng dashboard thêm nút ở đâu đó cho hợp lí để chuyển ngược về main" | Xóa: `src/app/main/home/**`. Sửa: `src/app/auth/login/login.component.*`, `src/app/auth/change-password/change-password.component.*`, `src/app/main/landing/landing.component.*`, `src/app/main/main.routes.ts`, `src/app/core/constants/url.constant.ts`, `src/app/layout/mng/management-header/management-header.component.{html,spec.ts}`, `e2e/login.e2e.ts`, `e2e/routing.e2e.ts`, `logsAI/ai-usage-log.md`. | _Chờ sinh viên rà soát_ | `npm run lint` = 0 lỗi (`All files pass linting.`); 4 file unit test (`landing`, `management-header`, `change-password`, `login`) với `$env:NODE_OPTIONS="--no-experimental-webstorage"`: 4/4 files, 34/34 tests pass; `npm run build` (production) = 0 lỗi, 0 cảnh báo. Chưa chạy Playwright E2E trên trình duyệt thật. | _chưa commit_ |

### Bài học ghi nhận (ứng viên cho mục B khi sinh viên xác nhận)

- Cài từng gói `@angular/*` bằng `npm install` gây ERESOLVE vì các gói ghim phiên bản của nhau; phải dùng `ng update`.
- `npm audit fix` không nâng được các gói bị chặn bởi ràng buộc peer nên cần bước thứ hai.

## B. Lỗi / ảo giác của AI đã phát hiện (mục tiêu ≥ 5, kèm phân tích nguyên nhân)

| # | Ngày | Mô tả lỗi | Phát hiện bằng cách nào | Nguyên nhân | Commit sửa |
|---|---|---|---|---|---|
| 1 | 2026-10-31 | Dùng `String.replace` trong script Node để sửa `url.constant.ts` với chuỗi thay thế chứa `$'`, JavaScript hiểu `$'` là "phần văn bản sau chỗ khớp" nên file bị nhân đôi nội dung và hỏng | `git diff` thấy file phình bất thường; khôi phục bằng `git checkout -- <file>` rồi sửa lại bằng công cụ Edit | AI không nhớ `$'`, `$&`, `$1` là mẫu đặc biệt của tham số thay thế trong `String.prototype.replace` | _chưa commit_ |
| 2 | 2026-10-31 | Gắn `[nzStatus]` lên `<nz-input-password>`; import `@builder/...` khi `tsconfig.json` chưa khai báo alias; gán `Observable<Object> | Observable<null>` cho `Observable<void>` | `ng build` báo NG8002, TS2307, TS2322 | AI đoán API của ng-zorro 21 và đoán alias theo `angular_component_rulebook.md` mà không đối chiếu `tsconfig.json`/tài liệu đúng phiên bản | _chưa commit_ |
| 3 | 2026-10-31 | Validator email dùng giá trị chưa trim nên email có khoảng trắng thừa (dán từ nơi khác) bị báo "không hợp lệ", trong khi backend vẫn trim và chấp nhận (`API-CONTRACT.md` §5.3.2) | Test `form-users.component.spec.ts` ca "gửi username/email đã trim + lowercase" đỏ | AI viết test theo hợp đồng nhưng form ban đầu kiểm tra trên giá trị thô; lỗi lộ nhờ test hợp đồng chứ không phải nhờ chạy tay | _chưa commit_ |
| 4 | 2026-10-31 | Test danh sách đếm số lần gọi API ngay sau `triggerReload()` nên thấy 1 thay vì 2 | 3 test đỏ trong `list-users.component.spec.ts` | `toObservable` phát lại bất đồng bộ qua effect; test thiếu `await fixture.whenStable()`. Mã chạy đúng, lỗi nằm ở test; đã sửa test chứ không nới assertion | _chưa commit_ |
| 5 | 2026-11-02 | Regex `runtime-config` chấp nhận `//evil.example.org`; regex nginx `{8}` không đặt trong dấu nháy làm nginx không khởi động; image nền có CVE có bản vá | Test âm; chạy container thật; Trivy | Thiếu ca âm; cú pháp nginx; image nền cũ - thêm `apk upgrade` | PR #42 |
| 6 | 2026-11-02 | Import sai `NzToolTipModule` (đúng `NzTooltipModule`); regex nhận diện chi tiết nội bộ dùng `\bException\b` bỏ sót `MongoSocketException` | TypeScript báo lỗi; test bắt được | Nhớ sai tên API; regex quá hẹp | PR #41 |
| 7 | 2026-11-02 | Định dùng `OnlineStatusService` trong interceptor, nhưng service này không `providedIn: root` | Chạy test | Giả định phạm vi provider; đổi sang đọc `navigator.onLine` | PR #41 |
| 8 | 2026-11-02 | Giả định chưa kiểm chứng: mọi tỷ lệ trong `aggregate_results` là phân số 0-1; hợp đồng F06/F07 chưa mô tả | Tự rà khi viết `IAggregateDenominator`; ghi vào điểm cần xác nhận | Hợp đồng chưa có (xem TD-26 ở `LMS-API/doc/tech-debt.md`) | PR #41 |
| 9 | 2026-11-05 | Trên màn hình danh sách phiên bản CTĐT (`list-curriculum-versions`), nút "Áp dụng" (`confirmActivateVersion`) bị đặt nhầm trong nhánh `isQaOfficer()` và gọi `updateProgramVersion` kèm `status: 'ACTIVE'`, trong khi backend chỉ cho phép `PROGRAM_MANAGER` đổi trạng thái vòng đời (QA gọi sẽ bị 403) | Sinh viên phát hiện khi kiểm tra luồng phân quyền giữa QA duyệt ĐBCL và chỉnh sửa/áp dụng phiên bản CTĐT | AI nhầm lẫn giữa quyền thẩm định chất lượng (`verification.status` của `QA_OFFICER`) với quyền quản lý vòng đời phiên bản (`status` của `PROGRAM_MANAGER`) | _chưa commit_ |
| 10 | 2026-11-05 | Trong `list-curriculum-versions.component.spec.ts`, mock `getRoleAssignments` trả về `[]` để test `canManage() == false`, nhưng test báo lỗi `expected true to be false` | Chạy `npm test -- --no-watch` (Vitest báo fail 1 test) | Không đọc kỹ computed `canManage()`: khi user vẫn có role `PROGRAM_MANAGER` mà `scopeProgramIds` rỗng thì hàm coi là không giới hạn scope và trả `true`. Đã sửa test bằng cách đổi role sang `LECTURER` | _chưa commit_ |
| 11 | 2026-11-06 | Trong `ListCurriculumVersionsComponent`, `DetailCurriculumVersionComponent` và `curriculum.routes.ts`, các hàm `canManage`, `canEdit`, `isQaOfficer` từng gộp `SystemConstant.ROLE.ADMIN` vào quyền sửa phiên bản CTĐT và quyền duyệt ĐBCL, vi phạm ADR 0004 & ADR 0005 | Sinh viên phát hiện khi rà soát giao diện ("admin đâu có quyền sửa phiên bản chương trình đào tạo với duyệt mà cho chức năng vô giao diện vậy") và đối chiếu Issue #17, #20 | AI áp dụng thói quen "ADMIN toàn quyền" của CRUD thông thường sang phân hệ học thuật chuyên môn mà không đối chiếu ranh giới phân quyền giữa `ADMIN` (chỉ quản lý danh mục ngành `/mng/programs`), `PROGRAM_MANAGER` (soạn thảo phiên bản, PLO/PI, ma trận I/R/M) và `QA_OFFICER` (thẩm định độc lập) | PR #45 (`ad0eb7f`) |
| 12 | 2026-11-06 | Trên trang `/mng/forbidden`, kiểm thử E2E `e2e/login.e2e.ts:189:7` báo 3 phần tử vi phạm `serious: color-contrast`: (1) `.role-avatar-circle` (`#ffffff` trên nền `#d97706`, tương phản 3.18:1 < 4.5:1) ở `ManagementHeaderComponent`, và (2)-(3) hai thẻ `<p class="text-[#66727f]">` ở `ForbiddenComponent` hiển thị trên nền `#f0f4f9` mới của `.management-content-area` (tương phản 4.44:1 < 4.5:1) | CI GitHub Actions chạy Playwright + `@axe-core/playwright` (`expectNoBlockingA11yViolations` tại `e2e/support.ts:20`) trên PR #45 | Khi đổi nền `.management-content-area` từ `#ffffff` sang `#f0f4f9` và thiết kế `.role-avatar-circle` màu cam `#d97706`, AI chỉ ước lượng bằng mắt mà không tính toán tỷ lệ tương phản luminance theo công thức WCAG 2.1 AA (≥ 4.5:1). Đã sửa `.role-avatar-circle` sang `#92400e` (7.05:1) và văn bản phụ của `forbidden.component.html` sang `#46525f` (7.18:1) | PR #45 |
| 13 | 2026-11-06 | Trong `AssignCourseModalComponent` (`src/app/mng/syllabi/assign-course-modal/assign-course-modal.component.ts`), hàm `effect()` đọc trực tiếp `this.lecturers().length === 0` mà không bọc trong `untracked()` và không có cờ `hasLoadedLecturers`; khi `userSvc.filter(0, 100)` trả về danh sách giảng viên rỗng (`[]`), `this.lecturers.set(list)` tạo tham chiếu mảng mới làm kích hoạt lại `effect()` liên tục (vòng lặp vô hạn gọi API + bật `ngx-spinner` chặn toàn bộ thao tác bấm nút `X` hoặc `Đóng` trên modal) | Sinh viên phát hiện khi mở modal Phân công Giảng viên biên soạn trên trình duyệt ("cái form hiển thị phân công giảng viên biên soạn bấm x hay đóng không được ta") | AI đọc signal `this.lecturers()` bên trong `effect()` rồi lại ghi đè `this.lecturers.set(list)` trong callback bất đồng bộ của cùng luồng đó, đồng thời quên rằng `signal([])` so sánh bằng `Object.is` nên mỗi lần `.set([])` đều tạo tham chiếu mảng mới. Đã sửa bằng cách bọc phần xử lý trong `untracked()`, thêm cờ `hasLoadedLecturers` và bổ sung `[nzFooter]` tường minh + `(nzVisibleChange)` | _chưa commit_ |
| 14 | 2026-11-07 | Trong `ListSyllabiComponent` và `DetailSyllabusComponent`, các computed `canCreateSyllabus`, `canEditClo`, `canApproveSyllabus` từng cho phép role `ADMIN` tạo đề cương, thêm/sửa/xóa CLO và duyệt `CONFIRMED`, vi phạm ranh giới thẩm quyền học thuật và bị lệch với Backend (BE commit `ade4c16`) | Sinh viên phát hiện khi rà soát phân quyền ("admin vẫn nên có quyền biên soạn đề cương à") | AI lặp lại thói quen gán quyền `ADMIN` vào nghiệp vụ học thuật sư phạm tương tự như lỗi #11 ở F02. Đã sửa thu hồi toàn bộ quyền biên soạn và phê duyệt của `ADMIN`, chuyển giao diện sang chế độ Chỉ đọc (Read-only) cho Admin theo đúng ADR 0010 | _chưa commit_ |
| 15 | 2026-11-13 | Trong `form-curriculum-version.component.ts`, các phương thức `savePloSequential` và `savePisOfPlo` từng thiếu gửi `passThreshold` cho PLO và `weight`, `passThreshold` cho PI sang backend | Đối chiếu DTO `PloRequest` và `PiRequest` trong `LMS-API` | AI không rà soát ràng buộc `@NotNull` của Schema v0.7 trên các trường đo lường chuẩn đầu ra mới. Đã bổ sung control nhập liệu và validation tương ứng trong form và sequential save | `refactor/v0.7-obe-ui` |
| 16 | 2026-11-13 | Khi tạo component `ScoreImportComponent`, gọi `this.assessmentSvc.getAssessmentById(...)` thay vì `getAssessment(...)`, và `npm test` với cờ `--include=**/score-import*` vô tình khớp cả tệp template `.html` gây lỗi compiler | Vitest và Angular compiler báo lỗi TS2551 và "No loader configured for .html files" | AI đoán tên phương thức service thay vì kiểm tra khai báo `assessment.service.ts`; và dùng wildcard quá rộng trong lệnh test. Đã sửa gọi `getAssessment` và ghim pattern `--include=**/score-import*.spec.ts` | `refactor/v0.7-obe-ui` |

## C. Danh sách kiểm soát đầu ra AI đã áp dụng

Mỗi PR có AI hỗ trợ tick các mục trong `.claude/rules/01-ai-usage-and-ownership.md` §3: `ng build`/`ng test` đã chạy
thật; API đã đối chiếu tài liệu chính thức đúng phiên bản; package mới có lý do và giấy phép; không có secret/dữ
liệu thật; không chép mã ngoài; hợp đồng API đối chiếu backend; nghiệp vụ hiển thị đúng `02-domain-and-ux.md`.

## D. Nguồn và giấy phép của mã/tài liệu tham khảo

| Ngày | Nội dung | Nguồn (URL) | Giấy phép | Dùng ở đâu |
|---|---|---|---|---|
| 2026-11-02 | @playwright/test 1.63.0, playwright-core 1.63.0, @axe-core/playwright 4.13.0 (+ axe-core 4.13.0), @vitest/coverage-v8 4.1.12 | npm | Apache-2.0 / Apache-2.0 / MPL-2.0 / MPL-2.0 (đọc từ `node_modules`, sinh viên kiểm lại) | `package.json` (PR #42) |
| 2026-11-02 | gitleaks 8.30.1 (MIT), Trivy 0.76.0 (Apache-2.0) - binary ghim SHA-256; nginx-unprivileged 1.30.6 (Apache-2.0) | GitHub releases; Docker Hub | Như cột nội dung | `.github/workflows/ci.yml`, `Dockerfile` (PR #42) |

## E. Để vấn đáp - 4 câu hỏi bảo vệ đồ án tốt nghiệp trước Hội đồng (Dành cho Sinh viên IT và IBS)

Phần này chuẩn bị sẵn nội dung trả lời cho 4 câu hỏi trọng tâm của Hội đồng bảo vệ đồ án tốt nghiệp liên quan đến sự phối hợp giữa Frontend (`LMS-UI` - Angular 21) và Backend (`LMS-API`), tài liệu hợp đồng giao tiếp API và kiến trúc phân tầng:

---

### Câu hỏi 1: Bạn đã làm gì trong bước này? (What did you do?)

#### Trả lời góc nhìn Sinh viên IT:
- **Xây dựng Hợp đồng giao tiếp API chính thức (`LMS-UI/doc/API-CONTRACT.md`):** Đóng vai trò Single Source of Truth giữa Frontend và Backend.
- **Quy chuẩn hóa giao thức dữ liệu:**
  - Quy ước Base URL cục bộ (`http://localhost:8080`) và tiền tố `/api/v1` cho mọi endpoint nghiệp vụ.
  - Chuẩn hóa định dạng thời gian toàn hệ thống theo ISO-8601 UTC (`YYYY-MM-DDTHH:mm:ssZ`), loại trừ rủi ro lệch múi giờ giữa trình duyệt client và máy chủ.
  - Chuẩn hóa định dạng định danh khóa chính `ObjectId` gồm đúng 24 ký tự hex (`^[0-9a-fA-F]{24}$`).
- **Tích hợp cơ chế truy vết phân tán (`X-Correlation-Id`):** Thiết lập quy định để Angular HTTP Interceptor truyền và nhận header `X-Correlation-Id`, dùng để hiển thị trên Toast cảnh báo khi có sự cố giúp đối soát log máy chủ.
- **Chuẩn hóa xử lý lỗi thống nhất (US-40):** Đặc tả cấu trúc JSON lỗi `{ timestamp, status, code, message, path, fieldErrors }` cùng bảng ánh xạ chi tiết 7 mã trạng thái HTTP (400, 401, 403, 404, 409, 422, 500) sang hành vi điều khiển giao diện Angular (Reactive Forms highlight viền đỏ, Toast cảnh báo, Modal xung đột dữ liệu, chuyển hướng đăng nhập khi 401).
- **Khởi tạo khung tích hợp Actuator và lộ trình F01-F08:** Tài liệu hóa các endpoint `/actuator/health` và `/actuator/info` cùng danh mục endpoint dự kiến cho 8 module nghiệp vụ tiếp theo.

#### Trả lời góc nhìn Sinh viên IBS:
- **Thiết kế trải nghiệm người dùng số (UX/UI Governance):** Tham gia định hình cơ chế tương tác khi người dùng gặp sự cố. Thay vì để hệ thống hiển thị những mã lỗi kỹ thuật khó hiểu (như "MongoWriteException" hay "NullPointerException"), chúng tôi đã chuẩn hóa bảng thông điệp bằng tiếng Việt thân thiện, rõ ràng, hướng dẫn cụ thể hành động tiếp theo cho giảng viên và sinh viên.
- **Đảm bảo tính liên tục của quy trình nghiệp vụ số:** Đưa ra giải pháp xử lý xung đột dữ liệu (HTTP 409) và lỗi vi phạm quy tắc nghiệp vụ (HTTP 422) sao cho form nhập liệu trên màn hình không bị xóa trắng khi người dùng bấm lưu bị lỗi, giúp giảng viên không bị mất công sức nhập lại bảng điểm.
- **Xây dựng hợp đồng hợp tác liên nhóm:** Đảm bảo hai nhóm phụ trách Frontend và Backend có cùng một nhận thức nghiệp vụ chung, tránh sai lệch và mâu thuẫn trong quá trình phát triển dự án.

---

### Câu hỏi 2: Vì sao phần này có mặt và đóng vai trò gì trong đề tài đo lường chuẩn đầu ra? (Why in thesis?)

#### Trả lời góc nhìn Sinh viên IT:
- **Loại bỏ sự phụ thuộc lỏng lẻo và rủi ro lệch giao thức:** Dự án gồm 2 repository độc lập (`LMS-API` và `LMS-UI`). Nếu không có một hợp đồng API được công bố và chốt từ Bước 00, việc phát triển Frontend sẽ dựa trên phỏng đoán, dẫn đến tình trạng sai lệch tên trường (ví dụ `studentId` vs `student_id`), sai định dạng ngày tháng, hoặc xử lý lỗi rời rạc khiến ứng dụng Angular bị crash khi gặp ngoại lệ.
- **Hỗ trợ kiến trúc 3 tầng từ phía Frontend:** Cấu trúc hợp đồng phản ánh đúng mô hình DTO từ tầng Presentation của Backend, bảo đảm tính độc lập giữa mô hình lưu trữ CSDL (Document) và mô hình hiển thị dữ liệu người dùng (DTO/View Model).

#### Trả lời góc nhìn Sinh viên IBS:
- **Tối ưu hóa hành trình người dùng và giảm chi phí hỗ trợ đào tạo:** Một hệ thống quản lý học tập và đo lường chuẩn đầu ra phục vụ cho toàn trường với hàng nghìn giảng viên và sinh viên. Giao diện người dùng phải minh bạch, khi thao tác sai phải chỉ rõ lý do nghiệp vụ (ví dụ: "Trọng số các bài kiểm tra chưa đủ 100%", "Bài đánh giá đã khóa điểm không được phép sửa câu hỏi"). Hợp đồng API đảm bảo mọi thông điệp lỗi nghiệp vụ phản ánh đúng thực tế quy chế đào tạo.

---

### Câu hỏi 3: Các tham số, cấu hình, thư viện từ đâu mà có? (Where do params/libs come from?)

#### Trả lời góc nhìn Sinh viên IT:
- **Cấu trúc `ErrorResponse` và enum `ErrorCode`:** Căn cứ trực tiếp theo yêu cầu User Story US-40 và tài liệu kế hoạch nền tảng dùng chung `doc/plan/00-nen-tang-chung.md`.
- **Định dạng `ObjectId` (24-char hex):** Là cấu trúc BSON ObjectID 12-byte chuẩn của MongoDB.
- **Chuẩn ISO-8601 UTC:** Là tiêu chuẩn quốc tế về trao đổi dữ liệu ngày giờ, tương thích hoàn toàn giữa kiểu `Instant` của Java 25 và đối tượng `Date`/`string` của TypeScript/JavaScript.
- **Header `X-Correlation-Id`:** Chuẩn công nghiệp trong kiến trúc ứng dụng web phân tán, tích hợp với SLF4J MDC ở Backend.
- **Quy tắc điều khiển Form Angular:** Căn cứ theo mô hình Reactive Forms và HttpInterceptor của Angular 21 (`@angular/common/http`).

#### Trả lời góc nhìn Sinh viên IBS:
- **Danh mục mã trạng thái HTTP nghiệp vụ (400, 401, 403, 404, 409, 422, 500):** Dựa trên quy trình nghiệp vụ đào tạo thực tế tại trường (ví dụ 401 là hết hạn phiên làm việc của giảng viên; 403 là giảng viên không được phép duyệt ma trận đề thi vốn thuộc thẩm quyền Trưởng bộ môn; 422 là vi phạm quy chế phân bổ điểm học phần).

---

### Câu hỏi 4: Nếu bỏ thành phần này đi thì hệ thống hoặc đề tài sẽ bị ảnh hưởng/phá vỡ ra sao? (What breaks if removed?)

#### Trả lời góc nhìn Sinh viên IT:
- **Nếu không có `API-CONTRACT.md`:**
  - Nhóm Frontend và Backend sẽ phát triển trong tình trạng "mù thông tin", dễ dẫn đến xung đột khi tích hợp API (Integration Hell).
  - Frontend không thể xây dựng cơ chế xử lý lỗi tập trung; mỗi màn hình sẽ phải tự viết mã xử lý lỗi riêng lẻ, dẫn đến mã nguồn UI bị trùng lặp, vi phạm tiêu chí chất lượng mã nguồn (TC2.4).
  - Khi có lỗi 500 từ Backend, Frontend không có mã `X-Correlation-Id` để hiển thị cho người dùng, khiến việc gỡ lỗi (debugging) giữa hai nhóm trở nên bất khả thi.

#### Trả lời góc nhìn Sinh viên IBS:
- **Nếu bỏ việc chuẩn hóa hợp đồng lỗi nghiệp vụ:**
  - Người dùng (giảng viên, sinh viên, cán bộ khảo thí) sẽ phải nhìn thấy các màn hình trắng hoặc các thông báo lỗi kỹ thuật vô nghĩa.
  - Tăng đột biến số lượng yêu cầu hỗ trợ kỹ thuật (support tickets), giảm sút mức độ hài lòng của người dùng đối với sản phẩm số, và làm suy giảm tính chuyên nghiệp của đề tài tốt nghiệp trước Hội đồng đánh giá.

---

### Bổ sung cho Phiên #5: 4 câu hỏi vấn đáp bảo vệ đồ án liên quan đến Hợp đồng API F01 (R1)

#### Câu hỏi 1: Bạn đã làm gì trong bước này? (What did you do?)
- **Góc nhìn Sinh viên IT:**
  - Hoàn thiện và cập nhật hợp đồng API liên repo (`LMS-UI/doc/API-CONTRACT.md`) cho phân hệ F01 (Xác thực và Quản trị người dùng) theo nguyên tắc API Contract First của ADR 0002.
  - Chuẩn hóa tiền tố định tuyến `/api/v1/` cho toàn bộ 8 endpoint F01.
  - Loại bỏ các endpoint thừa không nằm trong phạm vi kiến trúc F01: loại bỏ `/auth/refresh` (chỉ sử dụng JWT HS256 ngắn hạn kèm quản lý phiên qua `tokenVersion`), loại bỏ `DELETE /users/{id}` (thay thế bằng cơ chế khóa tài khoản `PUT /users/{id}/status` sang `LOCKED`).
  - Chuẩn hóa endpoint lấy thông tin cá nhân từ `/users/me` sang `/auth/me` để tách biệt khỏi namespace quản trị `/users/**` vốn chỉ dành cho `ADMIN`.
  - Định nghĩa khuôn dạng phân trang chuẩn hệ thống (Pagination Envelope: `content`, `page`, `size`, `totalElements`, `totalPages`, `last`), loại bỏ bộ lọc vai trò/khoa tại `GET /api/v1/users`, và quy định mã lỗi HTTP 400 `VALIDATION_ERROR` khi `page < 0`, `size < 1` hoặc `size > 100`.
  - Bổ sung quy định xử lý mã lỗi HTTP 401 tại Mục 3: Phân biệt rõ giữa 401 của các API nghiệp vụ thông thường (xóa token, redirect `/login`, toast hết hạn) với 401 tại `POST /api/v1/auth/login` (hiển thị thông báo trực tiếp tại form đăng nhập, không tự động xóa token và không redirect).
  - Chi tiết hóa đầy đủ Request/Response DTOs, header `Authorization: Bearer <token>`, và các mã lỗi theo Mục 2.
- **Góc nhìn Sinh viên IBS:**
  - Định nghĩa trải nghiệm người dùng số nhất quán khi đăng nhập và quản lý tài khoản. Xử lý triệt để lỗi trải nghiệm người dùng phổ biến khi trang đăng nhập bị "nháy" hoặc vòng lặp chuyển hướng do HTTP Interceptor xử lý sai mã 401.
  - Thiết lập cơ chế kiểm soát dữ liệu đầu vào thân thiện (Human-Centered Design): khi người dùng nhập sai số trang hoặc kích thước trang vượt ngưỡng 100, hệ thống đưa ra thông báo cảnh báo rõ ràng thay vì để giao diện bị treo hay trả về trang trắng.

#### Câu hỏi 2: Vì sao phần này có mặt và đóng vai trò gì trong đề tài đo lường chuẩn đầu ra? (Why in thesis?)
- **Góc nhìn Sinh viên IT:**
  - Đóng vai trò Single Source of Truth giữa hai nhóm phát triển độc lập (Frontend Angular 21 và Backend Spring Boot 4).
  - Đảm bảo tuân thủ nguyên tắc Contract-First Development (ADR 0002): Mọi cấu trúc DTO, URL, query param và HTTP status phải được thống nhất trước khi viết code backend, triệt tiêu nguy cơ bất đồng bộ mã nguồn khi ghép nối hệ thống.
- **Góc nhìn Sinh viên IBS:**
  - Phân hệ người dùng và phân quyền (F01) là nền tảng quản trị của toàn bộ đề tài: chỉ khi giảng viên, trưởng bộ môn, cán bộ khảo thí được định danh và phân quyền chính xác theo từng lớp học phần/CTĐT thì việc nhập điểm và tính toán kết quả chuẩn đầu ra (F05, F06) mới đảm bảo tính pháp lý và tính toàn vẹn dữ liệu.

#### Câu hỏi 3: Các tham số, cấu hình, thư viện từ đâu mà có? (Where do params/libs come from?)
- **Góc nhìn Sinh viên IT:**
  - Cấu trúc Envelope phân trang (`content`, `page`, `size`, `totalElements`, `totalPages`, `last`) xuất phát từ chuẩn `org.springframework.data.domain.Page` của Spring Data kết hợp cấu trúc phân trang phổ biến trên Angular Material / PrimeNG Table.
  - Các tham số `page` (zero-indexed) và `size` (mặc định 20, tối đa 100) được thiết lập để tối ưu hiệu năng truy vấn MongoDB, chống nghẽn bộ nhớ khi bảng dữ liệu người dùng tăng cao.
  - Danh mục mã lỗi (`VALIDATION_ERROR`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `BUSINESS_RULE_VIOLATION`, `INTERNAL_ERROR`) kế thừa từ enum `ErrorCode` của US-40.
  - Giới hạn mật khẩu 8-72 bytes UTF-8 bắt nguồn từ giới hạn thuật toán băm BCrypt.
- **Góc nhìn Sinh viên IBS:**
  - Danh mục 7 vai trò (`ADMIN`, `PROGRAM_MANAGER`, `DEPARTMENT_HEAD`, `QA_OFFICER`, `LECTURER`, `STUDENT`, `VIEWER`) và 3 cấp phạm vi (`programIds`, `courseIds`, `sectionIds`) căn cứ theo sơ đồ tổ chức thực tế của Trường Đại học Sư phạm Kỹ thuật TP.HCM (HCMUTE) quy định trong tài liệu `GiaiThich_CoSoDuLieu.md` §4.1.

#### Câu hỏi 4: Nếu bỏ thành phần này đi thì hệ thống hoặc đề tài sẽ bị ảnh hưởng/phá vỡ ra sao? (What breaks if removed?)
- **Góc nhìn Sinh viên IT:**
  - Nếu không cập nhật hợp đồng, Frontend Angular sẽ gọi sai endpoint (ví dụ vẫn gọi `GET /api/v1/users/me` thay vì `GET /api/v1/auth/me`), hoặc gọi `POST /api/v1/auth/refresh` vốn không tồn tại trên Backend → HTTP 404.
  - Nếu không có quy định phân biệt mã 401 tại `/api/v1/auth/login`, HTTP Interceptor trên Angular sẽ bắt mã 401 khi người dùng nhập sai mật khẩu rồi tự động xóa storage và redirect về `/login`, tạo ra vòng lặp vô hạn (Infinite Redirect Loop) hoặc làm mất thông báo lỗi sai mật khẩu.
  - Nếu thiếu envelope phân trang chuẩn, component bảng danh sách người dùng trên Angular sẽ không parse được dữ liệu hoặc hiển thị sai số trang.
- **Góc nhìn Sinh viên IBS:**
  - Người dùng nhập sai mật khẩu sẽ không hiểu vì sao đăng nhập thất bại do màn hình bị reset liên tục.
  - Khi quản trị viên truy vấn danh sách người dùng lớn mà không có giới hạn phân trang chuẩn, hệ thống dễ rơi vào tình trạng quá tải, gây gián đoạn quy trình nghiệp vụ số của nhà trường.



---

## Phiên #9: Đồng bộ thiết kế trang Người dùng và Chương trình đào tạo theo UI.pdf

### 1. Bối cảnh và Yêu cầu
- Yêu cầu từ người dùng: Cải tổ và làm đồng bộ lại toàn bộ giao diện quản trị Admin gồm:
  1. Trang danh sách người dùng (`src/app/mng/users/list-users/`).
  2. Trang chi tiết/thêm/sửa người dùng (`src/app/mng/users/detail-users/`, `src/app/mng/users/form-users/`).
  3. Trang quản lý danh mục chương trình đào tạo (`src/app/mng/programs/list-programs/`).
  Đảm bảo tuân thủ thiết kế và trải nghiệm thực tế trong tài liệu đặc tả `UI.pdf` (trang 3, 4, 33, 34, 35, 38).
- Giữ nguyên toàn bộ các bất biến nghiệp vụ:
  - F01 US-02/AC-5: Tự khóa tài khoản chính mình bị chặn bằng hộp thoại thông tin ("Không thể khóa tài khoản của bạn"). Khóa tài khoản quản trị viên cuối cùng trả về lỗi 422 và giải thích bằng thông điệp backend.
  - Fail-closed RBAC: Chỉ hiển thị nút thêm/sửa chương trình cho vai trò `ADMIN`.
  - Mọi trường dữ liệu, validation, API endpoint và 564 unit test đều phải giữ vững 100% pass rate.

### 2. Các thay đổi kỹ thuật chính
1. **Trang Người dùng và phân quyền (`ListUsersComponent`)**:
   - Header: Breadcrumb `Hệ thống`, tiêu đề `Người dùng và phân quyền`, phần mô tả `Tài khoản do quản trị viên cấp. Giảng viên chỉ thao tác trên học phần được phân công.`
   - Thêm ô tìm kiếm tức thì `Tìm tên đăng nhập` kèm nút xóa tìm kiếm nhanh theo chuẩn trang 33 trong `UI.pdf`.
   - Bảng người dùng: Thiết kế lại theo phong cách clean minimal table (header `#f8fafc`, bo góc 12px, phân cấp typography).
   - Hiển thị huy hiệu vai trò (role badges) theo mã màu chuyên biệt: `ADMIN` (indigo/blue), `PROGRAM_MANAGER` (cyan), `DEPARTMENT_HEAD` (purple), `QA_OFFICER` (amber), `LECTURER` (emerald), `STUDENT`/`VIEWER` (slate).
   - Cột Trạng thái kết hợp chỉ báo trạng thái trực quan (`● Hoạt động` xanh lá / `● Bị khóa` đỏ) kèm công tắc `nz-switch` điều khiển mở khóa/khóa qua các hộp thoại xác nhận tuân thủ trang 35 `UI.pdf`.
2. **Trang Thêm/Sửa người dùng (`DetailUsersComponent` & `FormUsersComponent`)**:
   - Phân chia 2 phần rõ rệt theo trang 34 `UI.pdf`:
     - `I. Thông tin cơ bản`: Tên đăng nhập, Mật khẩu ban đầu (kèm ghi chú 8-72 ký tự), Họ và tên, Email.
     - `II. Vai trò và phạm vi`: Bảng phân quyền với lựa chọn vai trò và tags phạm vi (Chương trình, Học phần, Lớp học phần).
   - Thêm banner thông tin: `Một người có thể giữ nhiều vai trò. Phạm vi giới hạn nơi vai trò đó có hiệu lực. Bản phân quyền theo vai trò đang dự kiến chờ Khoa xác nhận (Q08).`
   - Thanh dock thao tác dính đáy (sticky dock) với nút `Hủy` và nút `Tạo người dùng` / `Lưu`.
3. **Trang Chương trình đào tạo (`ListProgramsComponent`)**:
   - Header hệ thống với ô tìm kiếm chương trình tức thì và nút `+ Thêm chương trình đào tạo` (dành riêng cho `ADMIN`).
   - Thêm Alert Banner thông tin phiên bản từ trang 3 `UI.pdf`: `Chương trình đang áp dụng không sửa trực tiếp được. Sửa bản đang áp dụng sẽ tạo phiên bản nháp mới, bản cũ vẫn giữ để đọc lại báo cáo.`
   - Bảng chương trình: Huy hiệu mã CTĐT (`font-mono`, `#1d4ed8`), các pill bậc đào tạo và loại văn bằng.
   - Modal Thêm/Sửa CTĐT chuẩn hóa giao diện với chú thích `Không đổi được sau khi tạo` cho trường mã CTĐT (bảo vệ tính toàn vẹn ADR 0005).

### 3. Kết quả kiểm thử và nghiệm thu
- **Unit Test**: 50 test files passed (564/564 tests passed, 100%).
- **ESLint**: 0 errors, 0 warnings trên toàn bộ các thư mục sửa đổi.
- **Build Dev**: `npm run build:dev` biên dịch thành công 100%.

---

### Bổ sung cho Phiên #9: 4 câu hỏi vấn đáp bảo vệ đồ án liên quan đến Giao diện Quản trị và Tính đồng bộ UI.pdf

#### Câu hỏi 1: Bạn đã làm gì trong bước này? (What did you do?)
- **Góc nhìn Sinh viên IT:**
  - Tái cấu trúc và đồng bộ hóa giao diện trang Quản trị người dùng (`/mng/users`) và Quản trị chương trình đào tạo (`/mng/programs`) theo đúng bố cục trong `UI.pdf` (trang 3, 4, 33, 34, 35).
  - Triển khai bộ lọc client-side phản ứng nhanh (`displayUsers`, `displayPrograms`) sử dụng Angular Signals và `computed()` giúp người dùng tìm kiếm tức thì theo tên đăng nhập, họ tên, email hoặc mã chương trình mà không cần gửi query thừa xuống backend khi backend chưa hỗ trợ full-text search.
  - Đồng bộ hóa các thẻ huy hiệu màu (Role Badges), trạng thái tài khoản (Status Indicators với chấm màu và switch toggle), và cấu trúc form hai phần (`I. Thông tin cơ bản`, `II. Vai trò và phạm vi`).
  - Đảm bảo 100% kiểm thử tự động (50 files, 564 unit tests) và quy tắc kiểm tra mã nguồn (ESLint) đều vượt qua.
- **Góc nhìn Sinh viên IBS:**
  - Hoàn thiện trải nghiệm quản trị hệ thống đào tạo theo tư duy thiết kế lấy người dùng làm trung tâm (Human-Centered Design): Bổ sung các gợi ý nghiệp vụ quan trọng ngay trên giao diện (như cảnh báo không thể sửa trực tiếp chương trình đang áp dụng mà phải tạo phiên bản nháp, ghi chú phạm vi hiệu lực của từng vai trò).
  - Tối ưu hóa thị giác với hệ màu chuẩn nhận diện, giúp người quản trị dễ dàng phân biệt trạng thái tài khoản đang hoạt động (`Hoạt động`) hay đã bị vô hiệu hóa (`Bị khóa`) chỉ qua một cái nhìn nhanh.

#### Câu hỏi 2: Vì sao phần này có mặt và đóng vai trò gì trong đề tài đo lường chuẩn đầu ra? (Why in thesis?)
- **Góc nhìn Sinh viên IT:**
  - Đảm bảo tính nhất quán (UI/UX Consistency) giữa tài liệu đặc tả thiết kế hệ thống và mã nguồn thực tế triển khai. Sự sai lệch giữa tài liệu kiến trúc/đặc tả và giao diện người dùng thực tế sẽ dẫn đến việc đánh giá sai lệch trong các kỳ kiểm định phần mềm.
  - Giao diện người dùng và chương trình là hai điểm chạm quản trị cốt lõi (Core Management Touchpoints) trước khi bất kỳ dữ liệu lớp học, đề cương, chuẩn đầu ra (PLO/PI) hay điểm số nào có thể được đưa vào hệ thống đo lường.
- **Góc nhìn Sinh viên IBS:**
  - Trong quản lý giáo dục đại học theo định hướng OBE, hệ thống quản lý học tập và đánh giá CĐR cần sự tham gia của nhiều nhóm đối tượng (Quản trị viên, Quản lý CTĐT, Trưởng bộ môn, Giảng viên, Ban ĐBCL). Giao diện trực quan, rõ ràng, phân định đúng thẩm quyền giúp giảm thiểu sai sót thao tác của người dùng, đảm bảo dữ liệu đầu vào của quá trình đo lường CĐR luôn đạt chuẩn và minh bạch.

#### Câu hỏi 3: Các tham số, cấu hình, thư viện từ đâu mà có? (Where do params/libs come from?)
- **Góc nhìn Sinh viên IT:**
  - Bảng màu và khoảng cách bố cục tuân theo Tailwind CSS và bảng mã màu trong `UI.pdf`: Màu xanh chủ đạo `#2563eb`, xanh lá trạng thái `#15803d`, đỏ cảnh báo `#b91c1c`, nền thẻ `#ffffff` và viền `#e2e8f0`.
  - Bộ điều khiển giao diện sử dụng Ng-Zorro Ant Design (`NzTableModule`, `NzSwitchModule`, `NzModalModule`, `NzSelectModule`, `NzInputModule`) được cấu hình OnPush Change Detection và Angular 21 Signals (`signal`, `computed`).
  - Bảng vai trò 7 mức kế thừa từ hệ thống phân quyền RBAC được định nghĩa trong `SystemConstant.MNG_ROLE` và `SystemConstant.ROLE_TITLE`.
- **Góc nhìn Sinh viên IBS:**
  - Nội dung banner thông báo về phiên bản ("Chương trình đang áp dụng không sửa trực tiếp được. Sửa bản đang áp dụng sẽ tạo phiên bản nháp mới, bản cũ vẫn giữ để đọc lại báo cáo") được trích xuất trực tiếp từ quy trình quản lý chu kỳ kiểm định đào tạo thực tế tại Khoa CNTT - HCMUTE (tương ứng trang 3 của tài liệu đặc tả nghiệp vụ).

#### Câu hỏi 4: Nếu bỏ thành phần này đi thì hệ thống hoặc đề tài sẽ bị ảnh hưởng/phá vỡ ra sao? (What breaks if removed?)
- **Góc nhìn Sinh viên IT:**
  - Nếu không đồng bộ giao diện theo `UI.pdf`, trải nghiệm người dùng sẽ bị phân mảnh: các trang mang phong cách chắp vá, thiếu thanh tìm kiếm khiến việc quản lý hàng trăm người dùng và hàng chục chương trình đào tạo trở nên bất khả thi do phải cuộn hoặc phân trang thủ công.
  - Nếu thiếu các ràng buộc trạng thái và xác nhận modal được đồng bộ, quản trị viên có thể vô tình thao tác sai (ví dụ cố gắng tự khóa chính mình hoặc khóa quản trị viên duy nhất), gây lỗi hoặc khóa cứng quyền quản trị hệ thống.
- **Góc nhìn Sinh viên IBS:**
  - Khi hội đồng đánh giá và người sử dụng (giảng viên, cán bộ quản lý) tiếp cận hệ thống, một giao diện không đồng bộ với tài liệu hướng dẫn và tài liệu nghiệp vụ sẽ làm giảm độ tin cậy của phần mềm.
  - Người dùng không nắm được quy tắc phiên bản chương trình có thể hiểu lầm cách thức vận hành của hệ thống, dẫn đến việc cố can thiệp trực tiếp vào chương trình đã ban hành, làm sai lệch dữ liệu lịch sử đo lường chuẩn đầu ra của các khóa trước.

---

## Phiên #10: Cải tổ và nâng cấp thanh điều hướng phân trang (Table Pagination)

### 1. Bối cảnh và Yêu cầu
- Yêu cầu từ người dùng: "cái hiển thị page vẫn chưa đẹp lắm sửa lại đi" -> Nâng cấp component phân trang bảng dữ liệu (`app-table-paginate`) vốn sử dụng cấu trúc cũ (hai cột 50% thô sơ, input number và select thuần HTML thiếu thẩm mỹ) thành thanh phân trang hiện đại, sang trọng theo đúng chuẩn thiết kế hệ thống và UI.pdf.
- Mục tiêu:
  - Tích hợp `NzPaginationModule` và `NzSelectModule` từ Ng-Zorro Ant Design.
  - Hiển thị thông tin trực quan ở bên trái: `Hiển thị X - Y trên tổng Z bản ghi`.
  - Hiển thị bộ điều khiển số trang gọn gàng bên phải: Các nút số trang bo góc (`1`, `2`, `3`), nút active xanh `#2563eb`, nút chuyển trang `<` và `>`, dropdown chọn kích thước trang (`10 / trang`, `20 / trang`, `50 / trang`, `100 / trang`).
  - Đảm bảo 100% tương thích ngược với API `Paginate<T>` và `createListManagerNoFilter`.
  - Giữ vững 564/564 unit tests và 0 lỗi ESLint/build.

### 2. Các thay đổi kỹ thuật
- [`paginate.component.ts`](file:///D:/Code/Project/LMS-UI/src/app/shared/widget/paginate/paginate.component.ts):
  - Bổ sung `NzPaginationModule`, `NzSelectModule` vào `imports`.
  - Bổ sung 2 computed signals: `fromItemIndex` và `toItemIndex` tính toán chính xác dải bản ghi đang hiển thị.
  - Bổ sung `onPageIndexChange` và `onLimitSelect` kết nối trực tiếp với luồng phát sự kiện `pageChange`.
- [`paginate.component.html`](file:///D:/Code/Project/LMS-UI/src/app/shared/widget/paginate/paginate.component.html):
  - Bố cục flexbox `justify-between`: Khối thống kê bản ghi bên trái và khối điều khiển trang/kích thước trang bên phải.
- [`paginate.component.css`](file:///D:/Code/Project/LMS-UI/src/app/shared/widget/paginate/paginate.component.css):
  - Tạo kiểu tinh tế cho các nút số trang: Bo góc 6px, hiệu ứng hover viền xanh `#2563eb`, nút active đổ bóng nhẹ màu xanh thương hiệu.
  - Tùy biến dropdown chọn limit trang nhỏ gọn, thanh lịch.
- Cập nhật khung chứa phân trang ở chân bảng trong [`list-users.component.html`](file:///D:/Code/Project/LMS-UI/src/app/mng/users/list-users/list-users.component.html) và [`list-programs.component.html`](file:///D:/Code/Project/LMS-UI/src/app/mng/programs/list-programs/list-programs.component.html) với nền `bg-slate-50/50` và viền phân cách mỏng.

### 3. Kết quả nghiệm thu
- **Unit Test (Vitest)**: 50/50 test files passed (564/564 tests passed - 100%).
- **ESLint**: 0 errors, 0 warnings.
- **Biên dịch**: `npm run build:dev` 0 errors, 0 warnings.

---

### Bổ sung cho Phiên #10: 4 câu hỏi vấn đáp bảo vệ đồ án liên quan đến Component Phân trang (Pagination)

#### Câu hỏi 1: Bạn đã làm gì trong bước này? (What did you do?)
- **Góc nhìn Sinh viên IT:**
  - Tái cấu trúc hoàn toàn widget phân trang [`TablePaginateComponent`](file:///D:/Code/Project/LMS-UI/src/app/shared/widget/paginate/paginate.component.ts) từ việc dùng các thẻ điều khiển thô (thẻ select thuần và ô input number chèn giữa nút bấm) sang việc tích hợp `NzPaginationModule` của Ng-Zorro Ant Design kết hợp tùy biến CSS scoped.
  - Sử dụng Angular Signals `computed()` để tự động tính toán chỉ số bản ghi đầu (`fromItemIndex`) và chỉ số bản ghi cuối (`toItemIndex`) phản ứng tức thì theo `currentPage`, `limit` và `totalItem`.
  - Giữ nguyên toàn bộ signature tương thích ngược (`Paginate<T>`, `pageChange`, `setPage`, `changedNumOfItem`) giúp không làm gãy logic của `createListManagerNoFilter`.
- **Góc nhìn Sinh viên IBS:**
  - Nâng tầm trải nghiệm người dùng số (UX/UI): Chuyển đổi thanh điều hướng đáy bảng thành thanh công cụ chuẩn mực của các hệ thống quản trị hiện đại. Giúp người dùng nắm bắt ngay thông tin ngữ cảnh ("Hiển thị 1 - 10 trên 45 bản ghi") thay vì chỉ thấy các con số rời rạc, hỗ trợ thao tác chuyển trang hoặc đổi số lượng bản ghi chỉ với 1 cú click chuột.

#### Câu hỏi 2: Vì sao phần này có mặt và đóng vai trò gì trong đề tài đo lường chuẩn đầu ra? (Why in thesis?)
- **Góc nhìn Sinh viên IT:**
  - Phân trang là cơ chế cốt lõi để bảo vệ hiệu năng hệ thống khi dữ liệu quy mô lớn (danh sách hàng nghìn sinh viên, hàng trăm lớp học phần, điểm số).
  - Phân trang ở giao diện người dùng phải phản ánh chính xác phân trang ở backend Spring Boot (`Pageable` zero-indexed chuyển đổi sang UI one-indexed).
- **Góc nhìn Sinh viên IBS:**
  - Trong quản lý học tập, việc duyệt danh sách sinh viên hay danh mục đào tạo đòi hỏi tốc độ kiểm tra nhanh. Một thanh phân trang trực quan giúp người dùng kiểm soát được khối lượng công việc còn lại, tránh bị mất phương hướng khi làm việc với các bảng dữ liệu dài.

#### Câu hỏi 3: Các tham số, cấu hình, thư viện từ đâu mà có? (Where do params/libs come from?)
- **Góc nhìn Sinh viên IT:**
  - Tích hợp `NzPaginationModule` và `NzSelectModule` từ bộ thư viện Ng-Zorro Ant Design (thư viện UI Component chính của dự án).
  - Các tùy chọn kích thước trang `10 / trang`, `20 / trang`, `50 / trang`, `100 / trang` được căn chỉnh theo hợp đồng API (`API-CONTRACT.md §5.3.1`) giới hạn kích thước trang tối đa là 100 để chống nghẽn RAM máy chủ MongoDB.
- **Góc nhìn Sinh viên IBS:**
  - Quy ước hiển thị số lượng bản ghi ("Hiển thị X - Y trên Z bản ghi") tuân theo chuẩn trải nghiệm người dùng (Usability Heuristics - Visibility of system status) của Nielsen Norman Group.

#### Câu hỏi 4: Nếu bỏ thành phần này đi thì hệ thống hoặc đề tài sẽ bị ảnh hưởng/phá vỡ ra sao? (What breaks if removed?)
- **Góc nhìn Sinh viên IT:**
  - Nếu thiếu phân trang, toàn bộ dữ liệu phải tải một lần (Full Table Dump) sẽ làm nghẽn kết nối mạng và làm đơ giao diện trình duyệt khi số lượng sinh viên, điểm số lên đến hàng chục nghìn dòng.
  - Nếu phân trang hiển thị xấu, lệch bố cục hoặc nhảy dòng trên thiết bị khác nhau, người dùng sẽ gặp khó khăn khi thao tác chuyển trang và chọn số bản ghi.
- **Góc nhìn Sinh viên IBS:**
  - Người dùng không biết mình đang đứng ở trang nào, không biết bảng có tổng cộng bao nhiêu bản ghi để rà soát, dẫn đến việc bỏ sót sinh viên hoặc lớp học phần chưa được đánh giá chuẩn đầu ra.

---

## Phiên #11: Bổ sung khoảng đệm (Padding) và khung bo viền chống cắt cạnh bảng dữ liệu

### 1. Bối cảnh và Yêu cầu
- Yêu cầu từ người dùng: "thêm padding ở cái component ngoài trước khi vào cái table đi chứ table bị che mất viển ngoài do round border rồi".
- Vấn đề thực tế: Container thẻ ngoài `table-card` trước đó có `rounded-xl` và `overflow-hidden` nhưng không có khoảng đệm (0 padding), khiến bảng dữ liệu `nz-table` (vốn có các đường viền ngoài `table-border`) nằm sát mép biên và bị góc bo tròn của thẻ ngoài cắt khuất mất viền trên-trái, trên-phải và viền hai bên.
- Giải pháp:
  - Bổ sung khoảng đệm tiêu chuẩn `p-4 sm:p-6` cho container thẻ ngoài `table-card`.
  - Bọc bảng `nz-table` trong một container con `table-container-inner` có viền riêng `border border-slate-200` và bo góc nhẹ `rounded-lg overflow-hidden`, tạo khoảng thở và giữ nguyên vẹn toàn bộ đường viền bảng.
  - Tách bạch phần chân trang phân trang `table-footer-pagination` với khoảng cách `pt-4 mt-3 border-t border-slate-100`.

### 2. Các thay đổi kỹ thuật
- [`list-users.component.html`](file:///D:/Code/Project/LMS-UI/src/app/mng/users/list-users/list-users.component.html) & [`list-users.component.css`](file:///D:/Code/Project/LMS-UI/src/app/mng/users/list-users/list-users.component.css):
  - Thay đổi `table-card` thành `class="table-card bg-white rounded-xl border border-slate-200/80 shadow-sm p-4 sm:p-6"`.
  - Thêm `div.table-container-inner` bọc ngoài `nz-table`.
  - Thêm style `.table-container-inner { border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; background-color: #ffffff; }`.
- [`list-programs.component.html`](file:///D:/Code/Project/LMS-UI/src/app/mng/programs/list-programs/list-programs.component.html) & [`list-programs.component.css`](file:///D:/Code/Project/LMS-UI/src/app/mng/programs/list-programs/list-programs.component.css):
  - Áp dụng cấu trúc đệm và container bo viền tương tự.

### 3. Kết quả nghiệm thu
- **Unit Test (Vitest)**: 50/50 test files passed (564/564 unit tests - 100%).
- **ESLint**: 0 errors, 0 warnings.
- **Biên dịch**: `npm run build:dev` thành công 100%.

---

### Bổ sung cho Phiên #11: 4 câu hỏi vấn đáp bảo vệ đồ án liên quan đến Bố cục Giao diện & Khoảng đệm (Layout Padding & Visual Nesting)

#### Câu hỏi 1: Bạn đã làm gì trong bước này? (What did you do?)
- **Góc nhìn Sinh viên IT:**
  - Giải quyết triệt để lỗi xung đột CSS giữa thuộc tính `overflow: hidden` của thẻ bao ngoài (`rounded-xl`) với viền `1px solid` của bảng Ant Design con (`table-border`).
  - Bổ sung lớp đệm `p-4 sm:p-6` vào thẻ thẻ trắng ngoài (`table-card`), đồng thời bao bọc `nz-table` vào một `table-container-inner` riêng biệt có `rounded-lg` và `border border-slate-200`.
  - Đảm bảo toàn bộ 564 unit tests và kiểm tra ESLint/Build vẫn giữ vững 100% pass rate.
- **Góc nhìn Sinh viên IBS:**
  - Tối ưu hóa thị giác theo nguyên lý Gestalt (Proximity & Enclosure): Bảng dữ liệu không còn bị dính sát vào mép ngoài của thẻ, các đường viền phân định cột và tiêu đề được hiển thị đầy đủ, sắc nét, tạo cảm giác chuyên nghiệp và giảm mỏi mắt cho người quản trị khi xem danh sách dài.

#### Câu hỏi 2: Vì sao phần này có mặt và đóng vai trò gì trong đề tài đo lường chuẩn đầu ra? (Why in thesis?)
- **Góc nhìn Sinh viên IT:**
  - Đảm bảo tính hoàn thiện giao diện mức Pixel-Perfect: Trong quá trình đánh giá phần mềm hoặc bảo vệ sản phẩm, các lỗi hiển thị viền bị cắt xén (Clipping Artifacts) do cấu hình sai padding/overflow là lỗi cơ bản cần được xử lý dứt điểm.
- **Góc nhìn Sinh viên IBS:**
  - Thể hiện sự tôn trọng trải nghiệm người dùng cuối (User Experience): Trong môi trường giáo dục, một giao diện quản trị rõ ràng, các bảng biểu có khoảng thở giúp hạn chế việc người dùng click nhầm dòng hoặc bỏ sót nội dung ở các mép viền.

#### Câu hỏi 3: Các tham số, cấu hình, thư viện từ đâu mà có? (Where do params/libs come from?)
- **Góc nhìn Sinh viên IT:**
  - Khoảng đệm `p-4 sm:p-6` (16px trên mobile, 24px trên desktop) tuân thủ thang đo khoảng cách chuẩn (8pt Spacing Grid) của Tailwind CSS và Ant Design Design Token.
  - Màu viền `#e2e8f0` (`slate-200`) đồng bộ với bảng màu hệ thống.
- **Góc nhìn Sinh viên IBS:**
  - Tỷ lệ khoảng đệm trong-ngoài (Nested Padding: Card ngoài `24px`, bảng con `8px` bo góc) áp dụng quy tắc tỷ lệ lồng ghép trực quan (Visual Hierarchy) phổ biến trong thiết kế giao diện doanh nghiệp.

#### Câu hỏi 4: Nếu bỏ thành phần này đi thì hệ thống hoặc đề tài sẽ bị ảnh hưởng/phá vỡ ra sao? (What breaks if removed?)
- **Góc nhìn Sinh viên IT:**
  - Nếu không có padding, đường viền ngoài của bảng sẽ bị cắt mất tại 4 góc bo của thẻ bao ngoài, dẫn đến hiện tượng "gãy viền" hoặc mép bảng dính chặt vào cạnh màn hình trên các thiết bị có độ phân giải khác nhau.
- **Góc nhìn Sinh viên IBS:**
  - Sản phẩm trông như bản nháp chưa hoàn thiện, tạo ấn tượng thiếu chỉn chu trước hội đồng nghiệm thu và làm giảm mức độ hài lòng của người dùng khi sử dụng hệ thống.

---

## Phiên #12: Tối giản cột trạng thái người dùng chỉ với nút gạt ON / OFF

### 1. Bối cảnh và Yêu cầu
- Yêu cầu từ người dùng: "cột trạng thái tài khoản chỉ để nút on off thôi không ghi trạng thái là gì ở bên trái".
- Thay đổi thực hiện:
  - Loại bỏ hoàn toàn khối nhãn chữ và chấm màu bên trái (`.status-indicator` với chữ "Hoạt động" / "Bị khóa").
  - Cột trạng thái chỉ còn duy nhất công tắc `nz-switch` gọn gàng ở giữa ô, hiển thị nhãn `ON` (xanh lá `switcher-on-green`) khi đang kích hoạt và `OFF` (đỏ `switcher-off-red`) khi bị khóa.
  - Tích hợp nhãn trợ năng vô hình `.sr-only` để các công cụ đọc màn hình và bộ kiểm thử tự động (`list-users.component.spec.ts`) vẫn nhận diện được trạng thái tài khoản mà không làm xáo trộn hiển thị thị giác.

### 2. Các thay đổi kỹ thuật
- [`list-users.component.html`](file:///D:/Code/Project/LMS-UI/src/app/mng/users/list-users/list-users.component.html):
  - Cột trạng thái: Chỉ render `nz-switch` với `nzCheckedChildren="ON"` và `nzUnCheckedChildren="OFF"`.
  - Bổ sung `<span class="sr-only">{{ item.status === 'ACTIVE' ? 'Hoạt động' : 'Bị khóa' }}</span>`.
- [`list-users.component.css`](file:///D:/Code/Project/LMS-UI/src/app/mng/users/list-users/list-users.component.css):
  - Xóa bỏ các class CSS thừa không còn dùng (`.status-cell-wrapper`, `.status-indicator`, `.status-active`, `.status-locked`, `.status-dot`).
  - Định nghĩa class `.sr-only` chuẩn CSS cho trợ năng.

### 3. Kết quả nghiệm thu
- **Unit Test (Vitest)**: 50/50 test files passed (564/564 unit tests - 100%).
- **ESLint**: 0 errors, 0 warnings.
- **Biên dịch**: `npm run build:dev` thành công 100%.

---

### Bổ sung cho Phiên #12: 4 câu hỏi vấn đáp bảo vệ đồ án liên quan đến Thiết kế Điều khiển Trạng thái & Trợ năng (Accessible Status Control)

#### Câu hỏi 1: Bạn đã làm gì trong bước này? (What did you do?)
- **Góc nhìn Sinh viên IT:**
  - Tinh giản giao diện cột "Cho phép đăng nhập / Trạng thái" của bảng người dùng: Bỏ nhãn văn bản dư thừa bên trái, chỉ giữ lại điều khiển trực tiếp `nz-switch` với trạng thái `ON` (xanh lá) và `OFF` (đỏ).
  - Áp dụng kỹ thuật Web Accessibility (A11y) với class `.sr-only` chứa văn bản "Hoạt động" / "Bị khóa", đảm bảo các thiết bị hỗ trợ người khiếm thị đọc được trạng thái mà không ảnh hưởng đến thiết kế tối giản của giao diện.
  - Đảm bảo 100% kiểm thử tự động (564 unit tests) và ESLint vượt qua.
- **Góc nhìn Sinh viên IBS:**
  - Tối ưu hóa nguyên lý thiết kế tối giản (Minimalism / Less is More): Giảm bớt tải trọng thông tin dư thừa (Cognitive Load). Công tắc gạt ON/OFF vốn đã là một ẩn dụ tương tác quen thuộc trong thiết kế kỹ thuật số, việc hiển thị thêm chữ bên cạnh gây chật chội và rối mắt cho người quản trị.

#### Câu hỏi 2: Vì sao phần này có mặt và đóng vai trò gì trong đề tài đo lường chuẩn đầu ra? (Why in thesis?)
- **Góc nhìn Sinh viên IT:**
  - Cung cấp thao tác quản trị trực tiếp (Direct Manipulation): Thay vì phải mở form sửa chi tiết để bật/tắt tài khoản, quản trị viên có thể khóa hoặc mở khóa tài khoản ngay tại bảng danh sách, qua đó kích hoạt cơ chế vô hiệu hóa tức thì JWT của người dùng tương ứng (F01 US-02/AC-5).
- **Góc nhìn Sinh viên IBS:**
  - Trong quản trị trường đại học, khi có biến động nhân sự hoặc nghi vấn rò rỉ tài khoản giảng viên nhập điểm, quản trị viên cần thao tác vô hiệu hóa tài khoản khẩn cấp một cách nhanh nhất mà không bị nhầm lẫn giữa các nút bấm phức tạp.

#### Câu hỏi 3: Các tham số, cấu hình, thư viện từ đâu mà có? (Where do params/libs come from?)
- **Góc nhìn Sinh viên IT:**
  - Điều khiển sử dụng `NzSwitchModule` với `nzCheckedChildren="ON"`, `nzUnCheckedChildren="OFF"`, kết hợp class toàn cục `switcher-on-green` và `switcher-off-red` được định nghĩa trong `src/assets/css/nz-btn-custom.css`.
  - Class `.sr-only` sử dụng cấu trúc clipping tiêu chuẩn W3C Web Content Accessibility Guidelines (WCAG).
- **Góc nhìn Sinh viên IBS:**
  - Trạng thái nhị phân ON (Cho phép đăng nhập) và OFF (Khóa đăng nhập) ánh xạ trực tiếp sang enum trạng thái `UserStatus` (`ACTIVE` / `LOCKED`) của tầng dữ liệu backend.

#### Câu hỏi 4: Nếu bỏ thành phần này đi thì hệ thống hoặc đề tài sẽ bị ảnh hưởng/phá vỡ ra sao? (What breaks if removed?)
- **Góc nhìn Sinh viên IT:**
  - Nếu thiếu công tắc chuyển trạng thái nhanh, quản trị viên buộc phải thực hiện nhiều bước (bấm sửa -> tìm checkbox -> lưu), làm tăng độ trễ khi cần khóa tài khoản khẩn cấp.
  - Nếu loại bỏ chữ mà không có `.sr-only`, các công cụ kiểm thử tự động và người dùng sử dụng Screen Reader sẽ không thể xác định được tài khoản đang ở trạng thái nào.
- **Góc nhìn Sinh viên IBS:**
  - Quản trị viên thao tác chậm hơn, tăng nguy cơ rò rỉ dữ liệu điểm số và chuẩn đầu ra trong trường hợp tài khoản giảng viên bị xâm phạm mà không được khóa kịp thời.


---

## Phiên #13: Thực hiện Kế hoạch UI F03 - Học phần, Đề cương, CLO, Liên kết CLO-PI & Quản lý Học kỳ (F05a)

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-11-06
- **Người thực hiện (`git config user.name`):** `minhat5`
- **Phạm vi nghiệp vụ:** F03 (`US-09`, `US-10`, `US-11`, `US-12`) và phần quản lý Học kỳ thuộc F05a (`US-18`), tuân thủ kiến trúc phân quyền học thuật phân cấp tại **ADR 0010** và **ADR 0004**.

### 2. Các hạng mục đã hiện thực
1. **Tầng Core (Constants, Models & Services):**
   - Cập nhật `src/app/core/constants/url.constant.ts` bổ sung đầy đủ các hằng số API và Route cho `terms`, `courses`, `program_courses`, `departments/assign-course`, `syllabi`, `clos`, `clo-pi-links` và `clo-pi-matrix`.
   - Khởi tạo các interface dữ liệu tại `src/app/core/models/course/` (`term.model.ts`, `course.model.ts`, `syllabus.model.ts`, `clo.model.ts`).
   - Xây dựng 4 service tại `src/app/core/services/course/` (`TermService`, `CourseService`, `SyllabusService`, `CloService`) kèm 4 file kiểm thử đơn vị `*.service.spec.ts`.
2. **Phân hệ Kho Học phần & Học kỳ (`/mng/courses`):**
   - Tab **Kho Học phần cấp trường (`courses`):** Dành riêng cho `ADMIN` thêm/sửa/xóa học phần cấp trường (Master Catalog theo ADR 0010); các vai trò khác tra cứu và mở sang đề cương học phần.
   - Tab **Danh mục Học kỳ (`terms` - F05a US-18):** Dành cho `ADMIN` và `PROGRAM_MANAGER` quản lý học kỳ (`OPEN`, `SCORE_LOCKED`, `CLOSED`), tích hợp hộp thoại bắt buộc nhập lý do giải trình khi mở lại học kỳ đã khóa sổ điểm (`SCORE_LOCKED -> OPEN`, US-18/AC-3).
3. **Phân hệ Đề cương & Chuẩn đầu ra Học phần (`/mng/syllabi`):**
   - Màn hình danh sách đề cương theo học phần (`ListSyllabiComponent`), lọc theo `scope.courseIds` hoặc tra cứu toàn trường.
   - Hộp thoại Trưởng bộ môn (`DEPARTMENT_HEAD`) phân công hoặc thu hồi quyền biên soạn đề cương cho Giảng viên (`AssignCourseModalComponent` - ADR 0010).
   - Màn hình chi tiết đề cương & biên soạn CLO (`DetailSyllabusComponent`): Kiểm tra regex mã CLO (`^CLO[0-9]+$`), thang nhận thức Bloom 1-6 (`app-bloom-level-label`), giữ `measurement` mặc định `null` (Q12), phê duyệt `CONFIRMED` bởi Trưởng bộ môn và đóng băng 100% thao tác sửa/xóa CLO khi đề cương khác `DRAFT` (TD-27).
4. **Mở rộng Khung CTĐT (`/mng/curriculum/versions/:versionId`) & Chọn Học phần ở Form Người dùng (`/mng/users`):**
   - Bổ sung Tab **Kế hoạch Học phần trong CTĐT (`ProgramCoursesTableComponent`):** Gán học phần vào phiên bản CTĐT kèm custom validator chặn tự tham chiếu (`selfReferenceConflict`) và chặn trùng học phần giữa danh sách Tiên quyết và Học trước (`prereqPrevConflict` - US-09/AC-3).
   - Bổ sung Tab **Ma trận Liên kết CLO × PI & Thẩm định QA (`CloPiMatrixTableComponent`):** Chỉ liệt kê các học phần thuộc CTĐT (TD-28), cho phép `PROGRAM_MANAGER` thiết lập/xóa liên kết CLO-PI khi đề cương ở `DRAFT`, và cho phép `QA_OFFICER` thẩm định độc lập từng liên kết (`VERIFIED` / `NEEDS_CLARIFICATION` / `UNVERIFIED` - US-12/AC-3).
   - Nâng cấp `FormUsersComponent` (`src/app/mng/users/form-users/form-users.component.ts` & `.html`): Tích hợp `CourseService.getCourses(0, 100)` và đổi ô chọn `courseIds` từ `nzMode="tags"` (nhập tay ObjectId) sang `nzMode="multiple"` kèm `nzShowSearch` hiển thị danh sách học phần theo định dạng `code - name` tương tự ô chọn Chương trình đào tạo (`programIds`).
5. **Thu hồi quyền học thuật & phân công bộ môn của ADMIN trên phân hệ Đề cương (đồng bộ Backend commit `ade4c16` & `865bd77`):**
   - Thu hồi quyền tạo phiên bản đề cương DRAFT (`canCreateSyllabus = false` đối với `ADMIN`) trong `ListSyllabiComponent`.
   - Thu hồi quyền phân công giảng viên tại các endpoint bộ môn (`canAssignCourse = false` đối với `ADMIN`) trong `ListSyllabiComponent` (chỉ dành riêng cho `DEPARTMENT_HEAD` có môn trong scope).
   - Thu hồi quyền thêm/sửa/xóa CLO (`canEditClo = false` đối với `ADMIN`) và quyền phê duyệt `CONFIRMED` (`canApproveSyllabus = false` đối với `ADMIN`) trong `DetailSyllabusComponent`.
   - Admin chỉ có quyền tra cứu/xem chi tiết toàn trường (Read-only 100% trên `/mng/syllabi`), đảm bảo tính toàn vẹn phân cấp học thuật theo ADR 0010.

### 3. Kết quả kiểm chứng
- **ESLint (`src/`):** 0 errors, 0 warnings.
- **Unit Tests (`npm test -- --no-watch`):** 65/65 test files passed (635/635 tests passed).
- **Build (`npm run build:dev`):** Biên dịch thành công 0 errors.


---

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-11-10
- **Người thực hiện (`git config user.name`):** `minhat5`
- **Phạm vi nghiệp vụ:** Chuyển đổi trải nghiệm biên soạn/chỉnh sửa phiên bản Chương trình Đào tạo (`/mng/curriculum/versions/:versionId/edit`) từ giao diện rời rạc sang Quy trình Wizard 4 bước đồng bộ (`<nz-steps>`), hợp nhất quản lý Chuẩn đầu ra (US-05, US-06), Kế hoạch Học phần (US-09), Ma trận đóng góp I/R/M (US-11) và Dashboard Rà soát ĐBCL.

### 2. Các hạng mục đã hiện thực
1. **Kiến trúc Wizard 4 bước tại `FormCurriculumVersionComponent` (`src/app/mng/curriculum/form-curriculum-version/`):**
   - **Bước 1 (Step 0): Cấu trúc phiên bản & Chuẩn đầu ra (PLO/PI):**
     - Form cấu trúc phiên bản CTĐT (Mã/Tên, Khóa áp dụng, Tín chỉ tốt nghiệp, Thời gian đào tạo).
     - Form danh mục PLO và các chỉ số PI trực thuộc (thêm/sửa/xóa, kiểm tra regex mã `^PLO[1-9][0-9]*$` và `^PI[1-9][0-9]*(\.[1-9][0-9]*)+$`).
     - Tự động khóa trường mã đối với các bản ghi PLO/PI đã lưu vào CSDL để bảo vệ dữ liệu đo lường.
     - Nút "Lưu thay đổi" và "Lưu & Sang bước 2 (Gán học phần)".
   - **Bước 2 (Step 1): Kế hoạch Học phần trong CTĐT (US-09):**
     - Tích hợp trực tiếp `ProgramCoursesTableComponent` (`app-program-courses-table`) trong wizard.
     - Cho phép thêm học phần từ kho môn học, phân bổ học kỳ giảng dạy, nhóm kiến thức, và điều kiện tiên quyết / học trước.
     - Tự động tải lại danh sách học phần (`loadCourses()`) khi có thay đổi.
   - **Bước 3 (Step 2): Ma trận Đóng góp Học phần → PI (I/R/M - US-11):**
     - Lưới ma trận trực tiếp liên kết giữa các môn học trong CTĐT và các chỉ số PI.
     - Cơ chế xoay vòng mức đóng góp theo click: `[Trống] → I (Introduce) → R (Reinforce) → M (Master) → [Trống]`. Tự động gọi API `createContribution` / `deleteContribution` tức thì.
     - Thanh thống kê độ phủ PI (`coveredPiCount() / totalPiCount()`) kèm quy ước chú giải trực quan.
   - **Bước 4 (Step 3): Tổng quan & Hoàn tất (Review & Finalize):**
     - Dashboard 4 thẻ chỉ số tổng quan: Tổng số PLO, Tổng số PI, Tổng số học phần (kèm tổng tín chỉ), và Tỷ lệ bao phủ chuẩn đầu ra (%).
     - Cảnh báo Đảm bảo Chất lượng đào tạo (QA Warning) nếu phát hiện chỉ số PI nào chưa có học phần đóng góp (thiếu I/R/M), kèm nút chuyển nhanh về Bước 3 để gán môn.
     - Khối tóm tắt thông tin cho từng bước kèm nút "Sửa Bước 1/2/3" cho phép nhảy trực tiếp về bước tương ứng.
     - Nút "Hoàn tất & Quay về trang chi tiết" điều hướng an toàn về `/mng/curriculum/versions/:versionId`.
2. **Kiểm thử đơn vị (`form-curriculum-version.component.spec.ts`):**
   - Bổ sung 14 kịch bản kiểm thử bao quát toàn diện quy trình wizard:
     - Nạp song song toàn bộ dữ liệu (Version, PLO, PI, ProgramCourses, Contributions).
     - Khóa mã code cho bản ghi đã tồn tại.
     - Thêm PLO/PI mới kèm kiểm tra định dạng regex.
     - Chuyển bước tuần tự và nhảy bước tự do (`saveAndGoToStep1`, `goToStep`, `onStepIndexChange`).
     - Tương tác click xoay vòng trên ma trận I/R/M (Trống -> I -> R -> M -> Trống).
     - Tính toán chính xác các chỉ số thống kê độ phủ PI và tín chỉ.
     - Điều hướng an toàn khi hoàn tất hoặc hủy thao tác.

### 3. Kết quả kiểm chứng
- **ESLint (`src/app/mng/curriculum/form-curriculum-version/`):** 0 errors, 0 warnings.
- **Unit Tests (`npm test -- --watch=false`):** 81/81 test files passed (875/875 tests passed).
- **Build (`npm run build:dev`):** Biên dịch thành công 0 errors.

## Phiên #15: Bổ sung 5 màn hình còn thiếu so với canvas thiết kế (Tổng quan, Phân tích đa chiều, Nhật ký thao tác, Tài khoản của tôi, Lịch sử nhập điểm)

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-11-15
- **Người thực hiện (`git config user.name`):** `TinMH`
- **Sinh viên yêu cầu:** "build các màn hình trên canvas trong LMS-UI… hoàn thiện UI cho các chức năng đã làm"; chọn phạm vi "chỉ làm màn còn thiếu", giữ giao diện ng-zorro + Tailwind hiện có.
- **Công cụ / mô hình:** Claude Code, Claude Opus 5.5 (skill `ui-ux-pro-max`, `dataviz` cho bảng màu biểu đồ).
- **Nhánh:** `feat/ui-missing-screens` (chưa commit).

### 2. Các hạng mục đã hiện thực
1. **Phân tích đa chiều (F07/US-36)** - `src/app/mng/analytics/`: chọn 1 trong 7 chiều (`AnalyticsDimension`), bộ lọc chung + bộ lọc riêng từng chiều, biểu đồ thanh ngang (HTML/CSS, không thêm thư viện), bảng số liệu kèm mẫu số, xuất CSV. Ô `null` hiện “Chưa đủ dữ liệu” (gạch chéo), không vẽ như 0%. Bảng màu 8 ô lấy từ reference palette của skill dataviz.
2. **Nhật ký thao tác (F01, chỉ ADMIN)** - `src/app/mng/audit-logs/`: lọc theo hành động, collection, mã thực thể, người thực hiện, khoảng thời gian; phân trang; khung so sánh trước/sau.
3. **Tài khoản của tôi** - `src/app/mng/profile/` (route `/mng/profile` đã có hằng số nhưng chưa có trang): đọc `GET /auth/me`, hiện vai trò/phạm vi, đăng xuất; thêm liên kết trong menu tài khoản.
4. **Lịch sử và chi tiết lần nhập điểm (F05b)** - `src/app/mng/assessments/import-batches/`: danh sách lần nhập của một bài, chi tiết thống kê, lỗi theo dòng/cột (có lọc, phân trang), hủy lần nhập có xác nhận. Chỉ cho hủy `UPLOADED/VALIDATED/HAS_ERRORS`, khớp `ImportBatchServiceImpl.rollbackBatch`. Thêm nút "Lịch sử nhập điểm" ở chi tiết bài đánh giá.
5. **Tổng quan** - thay trang mẫu upload file/TinyMCE ở `src/app/mng/dashboard/` bằng số liệu thật từ API: số lớp trong phạm vi, các lần tính, kết quả PI/PLO của lần tính xong gần nhất (kèm mẫu số, nhãn Không chính thức/Đã cũ), lối tắt theo vai trò.
6. **Model/service/hằng số mới:** `analytics.model.ts`, `audit-log.model.ts`, `AnalyticsService`, `AuditLogService`, `AuthService.getProfile()`, `IMPORT_BATCH_STATUS_DISPLAY`, `analytics-display.constant.ts`; URL `ANALYTICS`, `ANALYTICS_EXPORT`, `AUDIT_LOGS` và route `ANALYTICS`, `AUDIT_LOGS`, `ASSESSMENT_IMPORT_BATCHES`; menu đăng ký vào `management-header`.

### 3. Lỗi/ảo giác AI phát hiện trong phiên
| Mô tả | Cách phát hiện | Nguyên nhân | Commit sửa |
|---|---|---|---|
| Import `vi` (locale Angular) trong spec che mất `vi` của Vitest | `ng test` báo TS2339 `vi.fn` | Trùng tên định danh | chưa commit (đổi thành `localeVi`) |
| Spec Nhật ký thiếu `NZ_I18N` nên `nz-date-picker` ném NG0701 | `ng test` báo Unhandled Error | Quên cấu hình locale như `core.providers.ts` | chưa commit |
| Spec Lịch sử nhập điểm mock `NzModalService` không có tác dụng | Test đỏ trong `NzModalService.open` | `NzModalModule` trong imports của component tự cung cấp service; phải dùng `overrideProvider` | chưa commit |
| Spec Nhật ký kiểm tra tham số lọc trước khi builder phát yêu cầu | Test đỏ (nhận `{}`) | Builder chạy qua signal, cần `detectChanges()` | chưa commit |
| Dùng `||` cho nhãn và gọi hàm trước khi khai báo | ESLint (`prefer-nullish-coalescing`, `no-use-before-define`) | Thói quen viết tắt | chưa commit (thêm `headerLabel()`, đưa hàm lên trên) |

### 4. Kết quả kiểm chứng
- **Lint (`npm run lint`):** All files pass linting.
- **Unit test (`ng test --no-watch`):** 89/89 test files, 810/810 tests passed (trước khi thêm 1 test `getProfile`; file `auth.service.spec.ts` chạy lại 9/9 passed).
- **Build (`npm run build:dev`):** thành công.
- **Chưa làm:** chưa chạy app với backend thật để xem giao diện; chưa có E2E cho 5 màn mới.

### 5. Sinh viên cần rà soát
- Chờ sinh viên rà soát: nhãn tiếng Việt của 7 chiều phân tích, danh sách collection trong bộ lọc nhật ký (`users, scores, import_batches, assessments, calculation_runs`), việc thay hẳn trang dashboard mẫu.

## Phiên #16: Chạy thử giao diện với backend, sửa lỗi phát hiện khi xem, chụp ảnh màn hình cho README

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-11-16
- **Người thực hiện (`git config user.name`):** `TinMH`
- **Sinh viên yêu cầu:** "chạy cho tôi xem giao diện", "chụp các màn lại để trong 1 folder để viết readme", "bỏ nhãn không chính thức", "chụp lại để hiển thị 1 trang màn hình".
- **Công cụ / mô hình:** Claude Code, Claude Opus 5.5; Playwright `playwright-core@1.63.0` cài trong thư mục tạm (không thêm vào repo).

### 2. Các hạng mục đã thực hiện
1. Chạy LMS-API (profile `demo`, cổng 8090) với MongoDB replica set tạm trong Docker (`loms-preview-mongo`, cổng 27018, database `loms_preview`) và `ng serve`. Không đụng MongoDB/dữ liệu cục bộ của sinh viên.
2. Tạo DỮ LIỆU THỬ NGHIỆM qua chính API (học kỳ, đề cương, 2 lớp, ghi danh `SV-xxxx`, bài đánh giá, nhập điểm, lần tính chính thức) bằng script ngoài repo.
3. Sửa 3 lỗi phát hiện khi xem giao diện thật (chưa commit):
   - `analytics-page.component.ts`: gọi danh sách học phần với `size=200` vượt `@Max(100)` của backend → toast lỗi 400 khi mở trang; đổi thành 100.
   - `list-audit-logs.component.html`: cột IP 70px làm địa chỉ IPv6 gãy dòng; nới 140px.
   - `import-batches.component.html`: nhãn "Điểm đã ghi" sai nghĩa (là số ô điểm hợp lệ đọc từ tệp, kể cả lần nhập đã hủy); đổi thành "Ô điểm hợp lệ trong tệp".
4. 23 ảnh 1440×900 trong `doc/screenshots/` và mục "Giao diện" trong `README.md`; cập nhật dòng trạng thái README.
5. Nhãn "Không chính thức": **không xóa khỏi code** (rule 02 bắt buộc nhãn cho kết quả chưa chính thức). Ảnh dùng lần tính `official: true` nên nhãn không xuất hiện đúng theo dữ liệu.

### 3. Lỗi/ảo giác AI phát hiện trong phiên
| Mô tả | Cách phát hiện | Nguyên nhân | Commit sửa |
|---|---|---|---|
| Analytics gọi `getCourses(0, 200)` vượt giới hạn 100 | Toast 400 khi mở trang trên app thật | Không đối chiếu `@Max` của `CourseController`; unit test giả lập service nên không bắt được | chưa commit |
| Nhãn "Điểm đã ghi" cho `stats.scoreCount` | Lần nhập đã hủy vẫn hiện 15 điểm | Đoán nghĩa trường thống kê | chưa commit |
| Cột IP quá hẹp | Xem ảnh chụp | Không thử với địa chỉ IPv6 | chưa commit |
| Gợi ý dùng công cụ `chromium-cli` | `npm view` cho thấy gói giữ chỗ cảnh báo tên bị AI bịa | Công cụ chỉ có trong môi trường khác; không cài | - |

### 4. Vấn đề backend ghi nhận (repo LMS-API, chưa sửa)
- `application.properties`: `INITIAL_ADMIN_USERNAME=${INITIAL_ADMIN_USERNAME:}` tự tham chiếu → không khởi động khi thiếu biến môi trường.
- `POST /calculation-runs` thiếu trường `official` → 400 (`Cannot map null into type boolean`) dù DTO có `@Builder.Default`.
- `DemoDataSeeder`: PLO2 chỉ có PI2.1 trọng số 0,5 → tổng trọng số PI của PLO2 ≠ 1,0, lần tính bị từ chối (đã sửa tạm trong database xem thử, không sửa mã).
- `import-batches` trả `uploadedBy` là ObjectId, UI đang hiện nguyên ID.

### 5. Kiểm chứng
- Lint + test các màn đã sửa: ESLint sạch; `analytics-page` và `list-audit-logs` spec 12/12 passed. Toàn bộ `ng test --no-watch`: 89/89 file, 811/811 test passed.
- Đã xem lại toàn bộ 23 ảnh.


## Phiên #17: Bắt buộc đổi mật khẩu lần đầu (UI)
## Phiên #19: Nhập tệp Excel `.xlsx` ở mọi màn nhập và tải tệp mẫu Excel (UI)

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-11-18
- **Người thực hiện (`git config user.name`):** `TinMH`
- **Sinh viên yêu cầu:** "ok làm theo hướng đó đi" (thứ tự: đổi mật khẩu lần đầu → trang profile → xlsx → OAuth2).
- **Công cụ / mô hình:** Claude Code, Claude Sonnet 5.5. Không thêm thư viện.
- **Nhánh:** `feat/force-password-change`.

### 2. Các hạng mục đã thực hiện
1. `core/models/auth/auth.model.ts`: thêm `mustChangePassword` vào `IAuthData`, `IUserProfile` và `IChangePasswordRequest`.
2. `core/services/auth/auth.service.ts`: `changePassword()` (POST, `INLINE_ERRORS`, lưu token mới), `mustChangePassword()`, lưu cờ trong `startSession`. `url.constant.ts`: `AUTH_CHANGE_PASSWORD`, `ROUTE.AUTH.CHANGE_PASSWORD`.
3. `core/guards/can-active.guard.ts`: đã đăng nhập mà còn cờ thì chuyển về `/auth/change-password`.
4. Trang mới `auth/change-password/` và route `change-password` trong `auth.routes.ts`. Form (3 ô, `mustMatch`, lỗi 422 hiển thị tại chỗ) nằm ở component dùng chung `shared/component-shared/change-password-form` để trang Tài khoản của tôi dùng lại ở bước sau (Phiên #18). Route này cố ý không dùng `canActiveGuard` để tránh vòng lặp chuyển hướng.
5. `doc/API-CONTRACT.md`: thêm §5.2.4.
6. Test: sửa stub của `can-active.guard.spec.ts` (thêm `mustChangePassword`), thêm ca mới ở guard và `auth.service.spec.ts`, spec mới `change-password.component.spec.ts` (5 ca) và `change-password-form.component.spec.ts` (6 ca).

### 3. Kiểm chứng đã làm
`ng test --no-watch` (chạy lại đúng trạng thái commit): 101 file, 1040 test đạt. `eslint` trên `src/app/auth` và `src/app/core`: 0 lỗi (sau khi sửa 1 lỗi `prefer-nullish-coalescing` do AI viết `||`). `ng build` thành công, giữ nguyên 2 cảnh báo ngân sách có sẵn (bundle initial 2.05 MB; `list-faculties.component.css`). **Chưa chạy thử trên trình duyệt với backend thật** (chưa có MongoDB).
- **Sinh viên yêu cầu:** "tách nhánh rồi commit, sau đó làm xlsx"; phạm vi và cách xử lý UI do sinh viên chọn qua câu hỏi (mọi chỗ nhập; API trả danh sách cột cho màn điểm; thêm bản mẫu `.xlsx`).
- **Công cụ / mô hình:** Claude Code, Claude Sonnet 5.5. **Không thêm package npm** (đọc `.xlsx` do API làm, xem ADR 0015 ở repo LMS-API).
- **Nhánh:** `feat/xlsx-import` (tách từ `main`).

### 2. Các hạng mục đã thực hiện
1. `core/services/common/import-file.util.ts` (mới): `IMPORT_FILE_ACCEPT`, `importFileNameError` (nhận `.csv`/`.xlsx`, `.xls` có hướng dẫn riêng), `templateFileNameFor`, `templateRequestParams` (CSV không gửi tham số nên URL cũ giữ nguyên), `saveBlobAs`.
2. 10 phương thức tải mẫu ở 8 service nhận `format: 'csv' | 'xlsx' = 'csv'`; thêm `ScoreImportService.previewFile` và URL `IMPORT_BATCH_PREVIEW`.
3. Widget dùng chung `csv-import-modal` (người dùng, khoa, lớp, ghi danh hàng loạt): nhận `.xlsx`, hai nút mẫu CSV/Excel; `downloadTemplateFn` nay nhận `format` nên các nơi gọi phải truyền xuống service (đã sửa 3 nơi).
4. Các màn nhập riêng: học phần (`course-import-modal`), khung học phần (`program-courses-table`, `list-curriculum-versions` ×2), đề cương (`list-syllabi`), danh sách lớp (`roster-import`, `sections.util`), điểm (`score-import`: với `.xlsx` gọi API lấy tên cột rồi tự ánh xạ, `sourceSystem` đặt `EXCEL`).
5. `doc/API-CONTRACT.md` §6.4-6.5: định dạng nhập, `?format=`, endpoint `preview`.

### 3. Kiểm chứng đã làm
`ng test --no-watch`: 101 file, 1049 test đạt (có 1 spec mới cho widget, 1 cho `import-file.util`). `eslint src/app`: 0 lỗi (sau khi sửa 3 lỗi do AI viết trong spec). `ng build` thành công, giữ nguyên 2 cảnh báo ngân sách có sẵn. Sửa có chủ đích các test cũ vốn khẳng định "`.xlsx` bị từ chối" (`roster-import`, `sections.util`, `course-import-modal`, `score-import`): nay `.xlsx` được nhận, test được đổi sang `.pdf` và thêm ca `.xlsx`/`.xls`. **Chưa chạy thử trên trình duyệt với backend thật**, nên chưa thấy tệp `.xlsx` thật đi hết luồng.

### 4. Lỗi/ảo giác AI đã phát hiện
| Mô tả | Cách phát hiện | Nguyên nhân | Commit sửa |
|---|---|---|---|
| `a.join(' ') \|\| b` bị ESLint chặn | `eslint` | Quen kiểu `\|\|`, quên rule nullish của dự án | chưa commit |

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** một commit `feat(auth): require password change on first login` trên nhánh `feat/force-password-change` (xem `git log`; chưa mở PR).
| Spy `setAttribute` của spec widget bị chồng qua mỗi `beforeEach`, mảng kết quả có hơn 1900 phần tử | `ng test` | Quên `vi.restoreAllMocks()` giữa các test; đổi sang đọc thuộc tính trong spy `click` | sửa trước khi commit `feat(import)` |
| Mock kiểu khai báo thiếu `previewFile` khiến toàn bộ lần build test lỗi TS2353 | `ng test` | Thêm hàm vào đối tượng mock mà quên cập nhật kiểu | sửa trước khi commit `feat(import)` |

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** một commit `feat(import): accept .xlsx files in every import screen` trên nhánh `feat/xlsx-import`, PR vào `main` (xem `git log`).


## Phiên #20: CI job `security` đỏ do advisory picomatch chưa có bản vá (UI)

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-11-18
- **Người thực hiện (`git config user.name`):** `TinMH`
- **Sinh viên yêu cầu:** "CI bên UI sao đỏ toàn bộ vậy?", rồi "ok làm đi, tách nhánh từ main"; cách xử lý do sinh viên chọn (tách 2 bước audit).
- **Công cụ / mô hình:** Claude Code, Claude Sonnet 5.5. Không đổi `package.json`/`package-lock.json`.
- **Nhánh:** `chore/fix-npm-audit` (từ `main`).

### 2. Chẩn đoán
- Cả 3 PR UI chỉ đỏ job `security` (`npm audit --audit-level=high`: 43 lỗ hổng, 20 high); `docker`/`deploy-staging` "bỏ qua" vì `needs: security`. `main` xanh ở lần chạy cuối (2026-11-17) nên advisory mới công bố sau đó.
- Gốc là `picomatch` <=4.0.7 (GHSA-fc5q-39xc-vjpf, ReDoS). Bản mới nhất trên npm cũng là 4.0.7 nên **chưa có bản vá**; các cảnh báo high còn lại (`vite`, `vitest`, `@angular/build`, `@parcel/watcher`, `fdir`, `tinyglobby`...) chỉ kéo theo từ nó. `npm audit fix` (không `--force`) không sửa được gì; `--force` chỉ gợi ý hạ `@angular/cli` về 16 và `angular-eslint` về 18, đã loại.
- Phụ thuộc chạy thật (`--omit=dev`): 0 lỗ hổng. Mọi gói bị ảnh hưởng là công cụ dev/build.

### 3. Thay đổi
`.github/workflows/ci.yml`: bước audit cũ tách thành (a) `npm audit --omit=dev --audit-level=high` và (b) `npm audit --audit-level=critical` cho toàn bộ phụ thuộc, kèm chú thích lý do và điều kiện gộp lại khi picomatch có bản vá.
**Đây là nới một cổng kiểm soát (rule 5)** có chủ đích và có sự đồng ý của sinh viên: công cụ dev không còn bị chặn ở mức high cho tới khi có bản vá; mã chạy thật vẫn bị chặn từ high.

### 4. Kiểm chứng đã làm
Chạy cục bộ: `npm audit --omit=dev --audit-level=high` exit 0; `npm audit --audit-level=critical` exit 0; `npm audit --audit-level=high` (cổng cũ) exit 1 như dự kiến. Chưa xem được lần chạy CI thật trên GitHub trước khi mở PR.

### 5. Việc phải theo dõi
Khi picomatch ra bản >4.0.7: chạy `npm update picomatch` (hoặc `npm audit fix`), rồi gộp lại hai bước audit thành `npm audit --audit-level=high`.

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** một commit `ci: split dependency audit` trên nhánh `chore/fix-npm-audit` (xem `git log`).


## Phiên #21: Nút "Đăng nhập bằng Google" (UI, ADR 0016 ở repo API)

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-11-18
- **Người thực hiện (`git config user.name`):** `TinMH`
- **Sinh viên yêu cầu:** "làm tiếp OAuth2"; chính sách tài khoản, cờ đổi mật khẩu và luồng do sinh viên chọn qua câu hỏi (xem ADR 0016).
- **Công cụ / mô hình:** Claude Code, Claude Sonnet 5.5. **Không thêm package npm** (dùng `@abacritt/angularx-social-login` đã có).
- **Nhánh:** `feat/google-login` (từ `main`).

### 2. Các hạng mục đã thực hiện
1. `AuthService.loginWithGoogle(idToken)` → `POST /api/v1/auth/google`, lưu phiên giống `login()` (kể cả cờ `mustChangePassword`); `url.constant`, `auth.model`.
2. Trang đăng nhập: thay thẻ `<a>` Google không hoạt động bằng `asl-google-signin-button`; lắng nghe `SocialAuthService.authState`, đổi `idToken` lấy phiên rồi vào trang quản lý (giữ `returnUrl`); lỗi 401 hiện ngay trong thẻ đăng nhập; sau mỗi lần xử lý gọi `signOut()` của thư viện để `authState` (phát lại cho người đăng ký sau) không tự gửi lại token cũ.
3. Client ID nạp lúc chạy như URL API: `runtime-config.ts` (`googleClientId`, chỉ nhận dạng `<số>-<chuỗi>.apps.googleusercontent.com`), `environment(.prod).ts`, `deploy/docker-entrypoint.d/40-runtime-config.sh` (biến `GOOGLE_CLIENT_ID`, kiểm tra định dạng để không chèn được mã vào `config.js`), `doc/deploy/staging.md`. Rỗng = ẩn nút và không nạp script Google. **Không dùng lại `keyGoogle`** (đang là muối băm của localStorage và là client ID cũ không rõ chủ).
4. `core.providers.ts`: chỉ đăng ký `GoogleLoginProvider` khi có client ID.
5. `doc/API-CONTRACT.md` §5.2.6.

### 3. Kiểm chứng đã làm
`ng test --no-watch`: 103 file, 1084 test đạt. `eslint src/app src/environments`: 0 lỗi (sau khi sửa lỗi thụt lề và kiểu `any` do AI viết). `ng build` thành công. Chạy thử script entrypoint với client ID hợp lệ, rỗng và chuỗi chèn mã (`"};alert(1);//`): đúng như dự kiến (ghi đúng, ghi rỗng, từ chối exit 1). **Chưa chạy với Google thật**: chưa có OAuth client ID nên chưa thấy nút hiện và chưa đổi được ID token thật; chưa chạy với backend thật.

### 4. Lỗi/ảo giác AI đã phát hiện
| Mô tả | Cách phát hiện | Nguyên nhân | Commit sửa |
|---|---|---|---|
| Truyền `width="320"` (chuỗi) cho `asl-google-signin-button` | `ng test` báo TS2322 | Không đối chiếu kiểu input của thư viện (là `number`) | sửa trước khi commit |
| Một test `LoginComponent` tự dựng TestBed bị NullInjector vì thiếu `SocialAuthService` | `ng test` | Thêm dependency vào component mà quên stub ở test không dùng `setup()` chung | sửa trước khi commit |

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** một commit `feat(auth): add Google sign-in button` trên nhánh `feat/google-login`, PR vào `main` (xem `git log`).


## Phiên #22: Sửa 4 lỗi UI do quét bằng trình duyệt thật tìm ra

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-11-18
- **Người thực hiện (`git config user.name`):** `TinMH`
- **Sinh viên yêu cầu:** "sửa 4 lỗi UI vừa quét ra, tạo PR".
- **Công cụ / mô hình:** Claude Code, Claude Sonnet 5.5. Không thêm package. Lỗi được tìm bằng `D:\TLCN\tools\ui-check` (Playwright + Chrome, API thật + MongoDB Docker; công cụ nằm ngoài repo).
- **Nhánh:** `fix/ui-scan-bugs` (từ `main`).

### 2. Các lỗi và cách sửa
1. **`(null TC)` ở ô chọn học phần của màn Đề cương:** API trả `credits: null` nhưng mẫu kiểm tra `!== undefined`. Chuyển nhãn sang `courseLabel()` (xử lý cả `null`/thiếu, giữ "0 TC"); sửa kiểu `ICourse.credits` thành `number | null` cho đúng thực tế.
2. **`NG01052 formGroup expects a FormGroup` ở `/auth/reset-password` (không có `?id=`) và `/auth/register` (khi đã đăng nhập):** form chỉ được tạo ở một nhánh của `ngOnInit` nhưng mẫu vẽ `[formGroup]="form"` vô điều kiện. Bọc phần form bằng `@if (form)` như trang đăng nhập.
3. **Tràn ngang ở cỡ 390px:** `/mng/curriculum` (ô chọn CTĐT rộng cố định `w-72` trong hàng không xuống dòng; thêm `flex-wrap` và `max-w-full`), `/mng/courses` (nhóm nút không xuống dòng; thêm `flex-wrap`), `/mng/calculations` (3 bảng thiếu `nzScroll`, thêm `{ x: '720px' }` theo quy tắc rulebook).
4. Test mới: `register.component.spec.ts` (3), `reset-password.component.spec.ts` (2), 2 ca `courseLabel` ở spec Đề cương. Đã kiểm tra các ca form **fail khi quay lại mẫu cũ** (stash 2 mẫu HTML) nên là test hồi quy thật.

### 3. Kiểm chứng đã làm
`ng test --no-watch`: 105 file, 1091 test đạt. `eslint src/app src/environments`: 0 lỗi. `ng build` thành công. **Quét lại bằng trình duyệt thật** (API thật, 23 màn × 2 cỡ): 0 vấn đề (trước đó 9); `scrollWidth` của 3 màn hẹp bằng đúng 390. Không có test tự động cho tràn ngang (jsdom không dựng được bố cục), nên phần này dựa vào lần quét trình duyệt.

### 4. Bổ sung cho Phiên #21
Bước gitleaks của PR Google báo ví dụ `idToken` cắt ngắn ở `doc/API-CONTRACT.md`; ngoại lệ hẹp trong `.gitleaks.toml` do sinh viên tự commit (`fb2f823`) theo mẫu ngoại lệ `accessToken` có sẵn. Đây là nới một cổng kiểm soát (rule 5), có chủ đích; nguyên nhân phát sinh là AI viết ví dụ token mà không kiểm tra luật gitleaks của repo.

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** một commit `fix(ui): ...` trên nhánh `fix/ui-scan-bugs`, PR vào `main` (xem `git log`).


## Phiên #23: Đồng bộ giao diện và tài liệu import Khoa & Người dùng (bỏ cột trạng thái)

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-11-24
- **Người thực hiện (`git config user.name`):** `minhat5`
- **Nhánh:** `main` (chưa commit/push)
- **Phạm vi nghiệp vụ:** Đồng bộ `LMS-UI` theo cập nhật `LMS-API` bỏ cột `isActive` khi import Khoa và bỏ cột `status` khi import Người dùng (mặc định trạng thái hoạt động).

### 2. Các hạng mục đã thực hiện
1. **Rà soát toàn bộ repo (`LMS-UI`):**
   - Kiểm tra cả 2 luồng import đều dùng `CsvImportModalComponent` gọi trực tiếp API backend (`/api/v1/faculties/import-template`, `/api/v1/faculties/import`, `/api/v1/users/import-template`, `/api/v1/users/import`) hỗ trợ cả `.csv` và `.xlsx`, không hardcode cột mẫu hay validate cột phía client.
2. **Cập nhật UI & hướng dẫn nhập tệp:**
   - `src/app/mng/faculties/list-faculties/list-faculties.component.html`: bỏ `isActive (true/false)` khỏi `guideText`; cập nhật nhãn thành `Import Khoa (CSV/Excel)`, tiêu đề `Import Khoa từ tệp CSV / Excel` và ghi chú danh sách cột `code, name, description`, mặc định trạng thái `Hoạt động`.
   - `src/app/mng/users/list-users/list-users.component.html`: bỏ `status (mặc định ACTIVE)` khỏi `guideText`; cập nhật nhãn thành `Import Người dùng (CSV/Excel)`, tiêu đề `Import Người dùng từ tệp CSV / Excel` và ghi chú danh sách cột `username, email, password, fullName, roles, facultyCode`, mặc định trạng thái `Hoạt động` và bắt buộc đổi mật khẩu ở lần đăng nhập đầu.
3. **Cập nhật tài liệu (`doc/API-CONTRACT.md`):**
   - Bổ sung §5.3.6 (import Người dùng: `username,email,password,fullName,roles,facultyCode`, mặc định `status = ACTIVE` & `mustChangePassword = true`) và §5.6 (import Khoa: `code,name,description`, mặc định `isActive = true`), nêu rõ backend bỏ qua cột trạng thái cũ nếu tệp cũ vẫn còn.
4. **Cập nhật & bổ sung unit tests:**
   - `src/app/core/services/faculty/faculty.service.spec.ts`: cập nhật header mẫu CSV bỏ `isActive`, bổ sung kiểm tra `downloadImportTemplate('xlsx')` gửi `?format=xlsx`.
   - `src/app/core/services/user/user.service.spec.ts`: cập nhật header mẫu CSV bỏ `status`.
   - `src/app/mng/faculties/list-faculties/list-faculties.component.spec.ts` & `src/app/mng/users/list-users/list-users.component.spec.ts`: bổ sung kiểm tra `guideText` của `CsvImportModalComponent` và ủy quyền tải file mẫu `csv`/`xlsx`.

### 3. Kết quả kiểm chứng
- **`npm run check` (`ng lint` + `ng build --configuration development`):** All files pass linting; build thành công 0 errors.
- **Unit tests (`ng test --no-watch` trên 5 file liên quan):** 5/5 test files passed, 60/60 tests passed (`user.service.spec.ts` 7/7, `faculty.service.spec.ts` 19/19, `csv-import-modal.component.spec.ts` 8/8, `list-users.component.spec.ts` 12/12, `list-faculties.component.spec.ts` 14/14).


## Phiên #24: Gom nhóm môn học theo học kỳ trên trang Home (Phiên bản CTĐT)

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-11-25
- **Người thực hiện (`git config user.name`):** `minhat5`
- **Sinh viên yêu cầu:** Sửa giao diện trang home ở phiên bản chương trình đào tạo chỗ các môn học cho hiển thị gom nhóm theo học kỳ, vẫn giữ lọc theo từng học kỳ.
- **Công cụ / mô hình:** Antigravity (Gemini 4 Neon). Không thêm package.
- **Nhánh:** `main` (chưa commit/push)

### 2. Các hạng mục đã thực hiện
1. **`src/app/main/home/homepage/homepage.component.ts`:**
   - Thêm interface `ISemesterCourseGroup` biểu diễn từng nhóm học kỳ (`semesterKey`, `semesterNumber`, `semesterLabel`, `courseCount`, `totalCredits`, `courses`).
   - Thêm `computed` signals `availableSemesterOptions` (gộp `1..8` với các học kỳ dương thực tế từ dữ liệu CTĐT), `hasActiveCourseFilters`, và `groupedCoursesBySemester` (gom nhóm từ `filteredCourses()` theo học kỳ tăng dần, đưa các môn chưa xếp kỳ xuống cuối với nhãn `Chưa xếp kỳ`).
   - Bổ sung `resetCourseFilters()`, `normalizeSemester()`, `sortSemesterKeys()` và đồng nhất logic chuẩn hóa học kỳ với `semesterSummaries`.
2. **`src/app/main/home/homepage/homepage.component.html`:**
   - Cập nhật Tab 2 (`COURSES`) trong chế độ `VERSIONS`: hiển thị từng nhóm học kỳ dạng thẻ riêng (header hiển thị học kỳ, số học phần, tổng tín chỉ, nút toggle `Chỉ xem kỳ này` / `Xem tất cả học kỳ` và lưới các thẻ môn học bên trong).
   - Giữ nguyên đầy đủ bộ lọc theo từng học kỳ (dropdown `filterSemesterSelect`, dải pill chọn nhanh học kỳ), lọc khối kiến thức, tìm kiếm mã/tên môn, nút `Đặt lại` / `Xóa bộ lọc`, skeleton loading theo khối học kỳ và trạng thái rỗng.
3. **`src/app/main/home/homepage/homepage.component.spec.ts`:**
   - Cập nhật test Tab 2 hiện có và bổ sung 4 ca test mới: gom nhóm nhiều môn theo thứ tự học kỳ tăng dần + `Chưa xếp kỳ`, lọc riêng một học kỳ rồi toggle lại toàn bộ, trạng thái rỗng khi lọc + xóa bộ lọc, và trạng thái phiên bản chưa có học phần.

### 3. Kết quả kiểm chứng
- **ESLint (`npx eslint` trên 3 file đã sửa):** 0 errors.
- **Unit tests (`node node_modules/@angular/cli/bin/ng test --watch=false --include src/app/main/home/homepage/homepage.component.spec.ts`):** 1 test file passed, 13/13 tests passed.
- **Build (`npm run build:dev`):** `ng build --configuration development` thành công, 0 errors.

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** commit trên nhánh `refactor/shared-ui-components` (PR về `main`)


## Phiên #25: Bỏ 3 nút điều hướng phân hệ trên header chính (`MainHeaderComponent`)

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-11-25
- **Người thực hiện (`git config user.name`):** `minhat5`
- **Sinh viên yêu cầu:** Bỏ 3 nút Chương trình đào tạo, Phiên bản CTĐT, Đề cương học phần trên header vì ở dưới trang chủ đã có thanh chuyển chức năng.
- **Công cụ / mô hình:** Antigravity (Gemini 4 Neon). Không thêm package.
- **Nhánh:** `main` (chưa commit/push)

### 2. Các hạng mục đã thực hiện
1. **`src/app/layout/main/main-header/main-header.component.html`:**
   - Xóa 3 nút `header-btn-programs`, `header-btn-versions`, `header-btn-syllabi` ở thanh điều hướng PC và 3 mục tương ứng (cùng `nz-menu-divider` đi kèm) trong dropdown mobile `#menuUser`.
   - Giữ lại logo HCM-UTE trỏ về `/`, nút `Hướng dẫn`, nút `Đăng nhập` / menu người dùng và nút đổi ngôn ngữ `vi`/`en`.
2. **`src/app/layout/main/main-header/main-header.component.ts` & `main-header.component.css`:**
   - Xóa type `PublicHeaderView`, signal `currentView`, method `syncActiveView()`, injection `ActivatedRoute` và subscription `queryParamMap` không còn sử dụng.
   - Xóa các class CSS `.nz-btn-blue`, `.nz-btn-purple`, `.nz-btn-green`, `.youth-nav-active` không còn dùng trong header.
3. **`src/app/layout/main/main-header/main-header.component.spec.ts`:**
   - Tạo unit test mới kiểm tra không còn render 3 nút điều hướng trên header, vẫn giữ nút `Hướng dẫn`, nút `Đăng nhập` khi chưa đăng nhập và hiển thị tên người dùng khi đã đăng nhập.

### 3. Kết quả kiểm chứng
- **ESLint (`node node_modules/eslint/bin/eslint.js` trên 3 file `main-header.component.ts/.html/.spec.ts`):** 0 errors.
- **Unit tests (`node node_modules/@angular/cli/bin/ng test --watch=false --include src/app/layout/main/main-header/main-header.component.spec.ts`):** 1 test file passed, 2/2 tests passed.
- **Build (`npm run build:dev`):** `ng build --configuration development` thành công, 0 errors.

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** commit trên nhánh `refactor/shared-ui-components` (PR về `main`)


## Phiên #26: Đồng bộ `SectionResponse.lecturers` và phân quyền tra cứu giảng viên (`F05a / US-19`)

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-11-25
- **Người thực hiện (`git config user.name`):** `minhat5`
- **Sinh viên yêu cầu:** Cập nhật `LMS-UI` theo thay đổi `SectionResponse` bổ sung `lecturers[]` của `LMS-API`, hiển thị trực tiếp từ `section.lecturers`, chỉ gọi `GET /api/v1/sections/lecturers` cho `ADMIN`/`PROGRAM_MANAGER`, không gọi `/api/v1/users` ở màn hình lớp học phần, kiểm tra phân quyền nút và cập nhật `API-CONTRACT.md` + unit tests.
- **Công cụ / mô hình:** Antigravity (Gemini 4 Neon). Không thêm package.
- **Nhánh:** `main` (chưa commit/push)

### 2. Các hạng mục đã thực hiện
1. **`src/app/core/models/course/section.model.ts` & `src/app/mng/sections/sections.util.ts`:**
   - Chuẩn hóa `ISectionLecturerSummary` (`{ id: string; username: string; fullName: string }`) và bỏ trường thừa `lecturerNames` khỏi `ISection`.
   - Cập nhật `sectionLecturersText(section, currentUserId, currentUserName)` để đọc trực tiếp từ `section.lecturers` (`fullName` → fallback `username`), không nhận map từ `/api/v1/users` hay `/api/v1/sections/lecturers`, vẫn giữ fallback `lecturerIds` + `currentUserName` nếu `lecturers` trống.
2. **`src/app/mng/sections/list-sections/list-sections.component.ts` & `src/app/mng/sections/detail-section/detail-section.component.ts`:**
   - Gỡ bỏ `UserService` (`userSvc.filter`, `userSvc.getById`) và map tra cứu tên giảng viên.
   - Chỉ gọi `sectionSvc.getLecturers()` (`GET /api/v1/sections/lecturers`) khi có vai trò `ADMIN` hoặc `PROGRAM_MANAGER` (`canCreate()` / `canManage()`), tuyệt đối không gọi khi là `LECTURER` hoặc `QA` (hết lỗi `403 Forbidden`).
   - Giữ nguyên ẩn/hiện nút theo vai trò: `LECTURER` xem được lớp phụ trách và import danh sách lớp, không thấy `Thêm lớp` / `Import Lớp học phần` / `Đổi giảng viên` / `Đổi trạng thái lớp`; `ADMIN` và `PROGRAM_MANAGER` dùng được đầy đủ tạo/sửa/import lớp.
3. **`src/app/mng/sections/section-modal/section-modal.component.html` & `doc/API-CONTRACT.md`:**
   - Cập nhật thông báo fallback trong `SectionModalComponent` khi không tải được danh sách giảng viên.
   - Cập nhật `doc/API-CONTRACT.md` (§6.2 bỏ `/departments/lecturers`, §6.4 bổ sung `GET /sections/lecturers`, `GET /sections/import-template`, `POST /sections/import` và `SectionResponse.lecturers[]`).
4. **Unit tests (`sections.util.spec.ts`, `list-sections.component.spec.ts`, `detail-section.component.spec.ts`, `section.service.spec.ts`):**
   - Cập nhật và bổ sung các ca test cho `ADMIN`, `PROGRAM_MANAGER`, `LECTURER` (không gọi `getLecturers()`, fallback `username` / `currentUserName`), `QA`, và giảng viên đã `LOCKED` vẫn hiển thị tên từ `section.lecturers`.

### 3. Kết quả kiểm chứng
- **ESLint (`node node_modules/eslint/bin/eslint.js` trên 9 file đã sửa):** 0 errors sau khi sửa.
- **Unit tests (`node node_modules/@angular/cli/bin/ng test --watch=false --include src/app/mng/sections --include src/app/core/services/course/section.service.spec.ts`):** 7/7 test files passed, 87/87 tests passed (`sections.util.spec.ts` 18, `section.service.spec.ts` 11, `roster-import.component.spec.ts` 11, `assessment-alignment.component.spec.ts` 3, `section-modal.component.spec.ts` 11, `list-sections.component.spec.ts` 13, `detail-section.component.spec.ts` 20).
- **Build (`npm run build:dev`):** `ng build --configuration development` thành công, 0 errors.

### 4. Lỗi/ảo giác AI đã phát hiện trong phiên
| Mô tả | Cách phát hiện | Nguyên nhân | Commit sửa |
|---|---|---|---|
| Gán `let labels: string[] = []` rồi gán đè ở cả hai nhánh `if/else` trong `sections.util.ts` | ESLint báo `no-useless-assignment` | Không dùng biểu thức điều kiện trực tiếp | sửa trước khi commit |
| Gọi `await TestBed.resetTestingModule()` trong `detail-section.component.spec.ts` | ESLint báo `@typescript-eslint/await-thenable` | Nhầm `resetTestingModule()` trả về `Promise` (thực tế trả về `TestBed`) | tách thành test case độc lập trước khi commit |

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** commit trên nhánh `refactor/shared-ui-components` (PR về `main`)


## Phiên #27: Bổ sung phân hệ Quản lý Sinh viên (`ADMIN`) & Đồng bộ nghiệp vụ Ghi danh lớp học phần

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-11-25
- **Người thực hiện (`git config user.name`):** `minhat5`
- **Sinh viên yêu cầu:** Cập nhật `LMS-UI` để đồng bộ với API quản lý sinh viên mới (`/api/v1/students`, chỉ `ADMIN`) và thay đổi nghiệp vụ ghi danh trên `LMS-API` (không tự tạo sinh viên mới khi ghi danh, chỉ cho phép ghi danh sinh viên đang ở trạng thái `ACTIVE`).
- **Công cụ / mô hình:** Antigravity (Gemini 4 Neon). Không thêm package.
- **Nhánh:** `main` (chưa commit/push)

### 2. Các hạng mục đã thực hiện
1. **Model, Hằng số & Service Sinh viên:**
   - Tạo `src/app/core/models/student/student.model.ts` (`StudentStatus`, `StudentResponse`, `StudentFilter`, `StudentStatusUpdateRequest`, `StudentBatchStatusUpdateRequest`, `StudentBatchStatusUpdateResponse`).
   - Cập nhật `src/app/core/constants/url.constant.ts` (nhóm API `/api/v1/students/*` và route `/mng/students`).
   - Cập nhật `src/app/core/constants/academic-display.constant.ts` (`STUDENT_STATUS_DISPLAY` và `STUDENT_STATUS_OPTIONS` với 4 trạng thái `ACTIVE`, `SUSPENDED`, `GRADUATED`, `DROPPED_OUT`).
   - Tạo `src/app/core/services/student/student.service.ts` và `src/app/core/services/student/student.service.spec.ts` (7 unit tests).
2. **Trang Quản lý Sinh viên (`/mng/students`, chỉ `ADMIN`):**
   - Tạo `src/app/mng/students/students.menu.ts`, `src/app/mng/students/students.routes.ts`, và `src/app/mng/students/list-students/list-students.component.{ts,html,css,spec.ts}` (9 unit tests).
   - Cập nhật `src/app/mng/mng.routes.ts` (`canActiveGuard` yêu cầu vai trò `ADMIN`) và `src/app/layout/mng/management-header/management-header.component.{ts,spec.ts}` (mục menu "Sinh viên" chỉ hiển thị với `ADMIN`).
   - Giao diện gồm thanh tìm kiếm & bộ lọc (`search`, `cohort`, `status`), phân trang chuẩn `PageResponse`, checkbox chọn từng dòng/tất cả trong trang, thanh thao tác hàng loạt (tối đa 500 sinh viên/lần, có xác nhận & toast `updatedCount/requestedCount`), dropdown đổi trạng thái nhanh từng dòng, và 2 modal Import tách biệt ("Import sinh viên mới" mặc định `ACTIVE` và "Import đổi trạng thái" gồm 2 cột `studentCode,status`).
3. **Cập nhật màn hình Import & Quản lý Ghi danh lớp học phần:**
   - `src/app/mng/sections/roster-import/roster-import.component.{html,spec.ts}`: bổ sung lưu ý điều kiện `ADMIN` import trước và trạng thái `ACTIVE`, bỏ hiển thị `newStudents` ở màn kết quả `200`, kiểm thử hiển thị đầy đủ `fieldErrors` (`422`) khi `studentCode` chưa tồn tại hoặc không phải `ACTIVE`.
   - `src/app/mng/sections/list-sections/list-sections.component.{ts,spec.ts}` & `src/app/shared/widget/csv-import-modal/csv-import-modal.component.{html,spec.ts}`: cập nhật hướng dẫn import ghi danh nhiều lớp và đảm bảo hiển thị đầy đủ bảng `errors[]` (`row`, `key`, `message`).
   - `src/app/mng/sections/detail-section/detail-section.component.{ts,spec.ts}`: hiển thị nguyên văn `error.message` (cả banner alert và toast lỗi) khi thao tác **Ghi danh lại** nhận `422` (`BUSINESS_RULE_VIOLATION`).
4. **Tài liệu:**
   - Cập nhật `doc/API-CONTRACT.md` (§6.4 và §6.4a cho nhóm API `/api/v1/students` và nghiệp vụ ghi danh mới).

### 3. Kết quả kiểm chứng
- **ESLint (`npm run lint`):** `All files pass linting.` (0 lỗi).
- **Unit tests liên quan (`ng test --no-watch` trên 10 file spec bị ảnh hưởng):** 10/10 file passed, 112/112 tests passed (`student.service.spec.ts` 7, `list-students.component.spec.ts` 9, `management-header.component.spec.ts` 6, `roster-import.component.spec.ts` 13, `list-sections.component.spec.ts` 14, `detail-section.component.spec.ts` 21, `csv-import-modal.component.spec.ts` 10, `section-modal.component.spec.ts` 11, `sections.util.spec.ts` 18, `assessment-alignment.component.spec.ts` 3).
- **Toàn bộ test suite (`npm run test:ci` trước khi sửa mock `NzModalService` ở `list-students.component.spec.ts`):** 108/110 file passed (1131/1150 tests); 2 file fail gồm `list-students.component.spec.ts` (2 tests, đã sửa và pass 9/9 ở lượt chạy lại) và `login.component.spec.ts` (17/18 tests fail do `src/environments/environment.ts` có sẵn `googleClientId` cục bộ ngoài phạm vi phiên này).
- **Production Build (`npm run build`):** Biên dịch thành công tại `dist/` (0 lỗi; không phát sinh cảnh báo budget mới).

### 4. Lỗi/ảo giác AI đã phát hiện trong phiên
| Mô tả | Cách phát hiện | Nguyên nhân | Commit sửa |
|---|---|---|---|
| Ghi đè provider `{ provide: NzModalService, useValue: { confirm } }` trong `list-students.component.spec.ts` làm `<nz-modal>` của `CsvImportModalComponent` báo lỗi `Cannot read properties of undefined (reading 'push')` | Chạy `npm run test:ci` | `NzModalComponent` nội bộ gọi `NzModalService.open()` yêu cầu thực thể `NzModalService` đầy đủ; đã sửa bằng `vi.spyOn(fixture.debugElement.injector.get(NzModalService), 'confirm')` giống `list-users.component.spec.ts` | sửa trước khi commit |

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** commit trên nhánh `refactor/shared-ui-components` (PR về `main`)


## Phiên #28: Đồng bộ ràng buộc bắt buộc `studentCode`, `fullName`, `cohort` khi Import & quản lý Sinh viên (`ADMIN`)

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-11-25
- **Người thực hiện (`git config user.name`):** `minhat5`
- **Sinh viên yêu cầu:** Cập nhật `StudentResponse` (`fullName: string`, `cohort: string`), hướng dẫn và cột bắt buộc trên modal "Import sinh viên mới" (cả 3 cột `studentCode`, `fullName`, `cohort` đều bắt buộc, không có `status`, mặc định `ACTIVE`), đồng bộ kiểm thử lỗi `422` thiếu cột / `errors[]` trống `fullName` hoặc `cohort`, chạy lint/test và ghi nhật ký AI.
- **Công cụ / mô hình:** Antigravity (Gemini 4 Neon). Không thêm package.
- **Nhánh:** `main` (chưa commit/push)

### 2. Các hạng mục đã thực hiện
1. **`src/app/core/models/student/student.model.ts`:**
   - Đổi kiểu `fullName: string` và `cohort: string` trong `StudentResponse` (không còn nullable).
2. **`src/app/mng/students/list-students/list-students.component.html`:**
   - Cập nhật `guideText` và `[requiredColumns]="['studentCode', 'fullName', 'cohort']"` cho modal "Import sinh viên mới", nêu rõ cả 3 cột bắt buộc, không có cột `status`, mặc định trạng thái `ACTIVE`.
   - Giữ fallback `{{ item.fullName || '-' }}` và `{{ item.cohort || '-' }}` trong bảng để an toàn khi hiển thị.
3. **Unit tests & Tài liệu:**
   - `src/app/mng/students/list-students/list-students.component.spec.ts`: cập nhật dữ liệu mẫu `stu4` sang chuỗi rỗng `''` khớp kiểu mới và cập nhật assertion kiểm tra nội dung hướng dẫn modal Import sinh viên mới.
   - `src/app/shared/widget/csv-import-modal/csv-import-modal.component.spec.ts`: bổ sung 2 test kiểm tra hiển thị nguyên văn lỗi `422 BUSINESS_RULE_VIOLATION` khi thiếu cột bắt buộc (`fullName`, `cohort`) và lỗi từng dòng trong `errors[]` khi trống `fullName` hoặc `cohort`.
   - `doc/API-CONTRACT.md` (§6.4a): cập nhật ghi chú 3 cột bắt buộc `studentCode,fullName,cohort`, mã lỗi `422` khi thiếu cột và `errors[]` khi trống trường.

### 3. Kết quả kiểm chứng
- **ESLint (`npm run lint`):** `All files pass linting.` (0 lỗi).
- **Unit tests (`ng test --no-watch` trên 3 file spec liên quan):** 3/3 file passed, 28/28 tests passed (`student.service.spec.ts` 7, `csv-import-modal.component.spec.ts` 12, `list-students.component.spec.ts` 9).
- **Production Build (`npm run build`):** Biên dịch thành công tại `dist/` (0 lỗi; không phát sinh cảnh báo budget mới).

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** commit trên nhánh `refactor/shared-ui-components` (PR về `main`)


## Phiên #29: Sửa lỗi lọc học phần theo Khoa của `PROGRAM_MANAGER` khi quay lại từ chi tiết đề cương (`ListSyllabiComponent`)

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-11-25
- **Người thực hiện (`git config user.name`):** `minhat5`
- **Sinh viên yêu cầu:** Khắc phục lỗi khi PM xem chi tiết đề cương rồi bấm quay lại `/mng/syllabi?courseId=...` thì combobox lọc học phần hiển thị/gọi toàn bộ môn học của trường thay vì chỉ các môn thuộc Khoa PM phụ trách.
- **Công cụ / mô hình:** Antigravity (Gemini 4 Neon). Không thêm package.
- **Nhánh:** `main` (chưa commit/push)

### 2. Các hạng mục đã thực hiện
1. **`src/app/mng/syllabi/list-syllabi/list-syllabi.component.ts`:**
   - Gỡ bỏ `if (queryCourseId) { this.showAllCourses.set(true); }` trong `ngOnInit()` và không tự bật `showAllCourses` khi gõ tìm kiếm trong `onSearchCourse()`.
   - Bổ sung `activeFacultyFilter()`, `isOutsideFaculty()` và `fetchCoursesPage()` để truyền `facultyId` vào `CourseService.getCourses(...)` khi PM đang ở chế độ lọc theo Khoa (cả khi khởi tạo, tìm kiếm, chuyển chế độ `toggleShowAllCourses()` và cuộn tải thêm `onCourseScrollToBottom()`).
   - Khi có `?courseId=...` trong `loadInitialCatalog()`: giữ nguyên chế độ lọc theo Khoa nếu học phần thuộc Khoa của PM; chỉ tự chuyển sang `showAllCourses = true` và nạp toàn trường nếu học phần đó thuộc Khoa khác.
   - Bỏ fallback trả về `allCourses()` trong `filteredCourses()` khi `scopedCourses()` rỗng ở chế độ lọc theo Khoa của PM.
2. **`src/app/mng/syllabi/list-syllabi/list-syllabi.component.spec.ts`:**
   - Bổ sung test xác nhận PM quay lại từ chi tiết đề cương với `?courseId` thuộc Khoa phụ trách vẫn gọi `getCourses(0, 100, undefined, 'fac-cntt')`, giữ `showAllCourses = false` và chỉ hiện môn của Khoa; đồng thời test ca deep link `?courseId` ngoài Khoa và `toggleShowAllCourses()`.

### 3. Kết quả kiểm chứng
- **ESLint (`npm run lint`):** `All files pass linting.` (0 lỗi).
- **Unit tests (`ng test --no-watch --include src/app/mng/syllabi`):** 2/2 file passed, 22/22 tests passed (`list-syllabi.component.spec.ts` 17, `detail-syllabus.component.spec.ts` 5).
- **Build (`npm run build:dev`):** Biên dịch thành công tại `dist/` (0 lỗi).

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** commit trên nhánh `refactor/shared-ui-components` (PR về `main`)


## Phiên #30: Hiển thị tổng % trọng số CLO toàn lớp khi tạo/soạn và xem độ phủ bài kiểm tra

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-11-25
- **Người thực hiện (`git config user.name`):** `minhat5`
- **Sinh viên yêu cầu:** Sửa lại giao diện khi tạo/soạn bài kiểm tra, lúc cần xem bài kiểm tra đó chiếm bao nhiêu CLO phải hiển thị thêm CLO đó trong toàn bộ lớp học đã chiếm tổng bao nhiêu % để giảng viên dễ dàng ước lượng tránh bị lố 100%.
- **Công cụ / mô hình:** Antigravity (Gemini 4 Neon). Không thêm package.
- **Nhánh:** `main` (chưa commit/push)

### 2. Các hạng mục đã thực hiện
1. **`src/app/mng/assessments/assessments.util.ts`:**
   - Bổ sung `CLO_WEIGHT_EPSILON`, `IOtherAssessmentCloWeight`, `ISectionCloWeightSummary`, `roundWeight()`, `formatWeightPercent()`, `stackedBarWidths()` và `buildSectionCloWeightMap()` tổng hợp trọng số CLO trên toàn bộ các bài đánh giá của lớp (tách phần các bài khác, bài hiện tại, tổng dự kiến, phần còn lại hoặc phần vượt 100%, dùng `CLO_WEIGHT_EPSILON = 1e-6` tránh sai số dấu phẩy động).
2. **`src/app/mng/assessments/detail-assessment/detail-assessment.component.{ts,html}`:**
   - Với bài bản lớp (`scope === 'SECTION'`), gọi `AssessmentService.getSectionAssessments(sectionId)` để hiển thị dải tổng quan phân bổ toàn bộ CLO của lớp, banner cảnh báo vượt quá 100% (`role="alert"`), cột "Các bài khác trong lớp" và "Tổng toàn lớp (dự kiến)" kèm thanh tiến trình chồng và nhãn trạng thái (`Đủ 100%` / `Còn X%` / `Vượt X%`).
   - Hỗ trợ cập nhật tức thì khi nhập/đổi trọng số, nút lưu trọng số nhanh, link sang màn hình Đối chiếu toàn lớp, và xử lý trạng thái tải/lỗi hiển thị `"-"` (không hiển thị thành `0%`).
3. **`src/app/mng/assessments/assessment-item-modal/assessment-item-modal.component.{ts,html}`:**
   - Bổ sung input `sectionCloTotals`, hàm `cloOptionLabel()` và `cloTotalHint()` để hiển thị ngay trong modal thêm/sửa câu hỏi xem CLO đang chọn đã chiếm tổng bao nhiêu % trong lớp (cảnh báo khi đủ hoặc vượt 100%).
4. **`src/app/mng/assessments/review-assessment/review-assessment.component.{ts,html}`:**
   - Ở màn hình Xem độ phủ ma trận bài đánh giá, hiển thị thêm trọng số bài này, các bài khác và tổng toàn lớp cho từng CLO cùng trạng thái `Đủ 100%` / `Còn X%` / `Vượt X%` (hoặc `"-"` khi lỗi tải).
5. **Unit tests (`assessments.util.spec.ts`, `detail-assessment.component.spec.ts`, `assessment-item-modal.component.spec.ts`, `review-assessment.component.spec.ts`):**
   - Bổ sung kiểm thử cho làm tròn dấu phẩy động `0.1 + 0.2 + 0.7 = 1.0`, vượt 100%, dưới 100%, phạm vi khung đề cương (`SYLLABUS_TEMPLATE`), trạng thái lỗi tải dữ liệu hiển thị `"-"`, và chuẩn hóa input `NaN`/âm.

### 3. Kết quả kiểm chứng
- **ESLint (`npm run lint`):** `All files pass linting.` (0 lỗi).
- **Unit tests phân hệ assessments (`npx ng test --no-watch --include="src/app/mng/assessments/**/*.spec.ts"`):** 9/9 test files passed, 78/78 tests passed (`assessments.util.spec.ts` 21, `detail-assessment.component.spec.ts` 12, `assessment-item-modal.component.spec.ts` 10, `review-assessment.component.spec.ts` 5, `score-import.component.spec.ts` 12, `assessment-create-modal.component.spec.ts` 7, `import-batches.component.spec.ts` 5, `assessment-scores.component.spec.ts` 3, `list-assessments.component.spec.ts` 3).
- **Toàn bộ unit tests (`npx ng test --no-watch`):** 109/110 file passed (1148/1165 tests pass); 1 file fail sẵn có ngoài phạm vi phiên này là `src/app/auth/login/login.component.spec.ts` (17/18 tests fail do `src/environments/environment.ts` có sẵn `googleClientId` cục bộ).
- **Build (`npm run build:dev`):** `ng build --configuration development` thành công tại `dist/` (0 lỗi).

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** commit trên nhánh `refactor/shared-ui-components` (PR về `main`)


## Phiên #31: Đồng bộ phân trang server-side (`PageResponse`) và chuẩn hóa dropdown infinite-scroll + tìm kiếm phía server

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-11-26
- **Người thực hiện (`git config user.name`):** `minhat5`
- **Sinh viên yêu cầu:** Đồng bộ `LMS-UI` theo 6 endpoint phân trang mới từ `LMS-API` (`page >= 0`, `1 <= size <= 100`), xây dựng helper tái sử dụng cho `nz-select` tải từng trang nhỏ + cuộn tải thêm + tìm kiếm server-side + ghim option đang chọn, chuyển 6 màn hình bảng dữ liệu sang phân trang server-side (kèm sửa lỗi `@for` ở `assessment-scores` / `detail-section` và chuyển xuất điểm sang API server), kiểm tra toàn repo và chạy lint/test/build đạt 100%.
- **Công cụ / mô hình:** Antigravity (Gemini 4 Neon). Không thêm package.
- **Nhánh:** `main` (chưa commit/push)

### 2. Các hạng mục đã thực hiện
1. **Constants, Models & 7 Core Services:**
   - `src/app/core/constants/url.constant.ts`: bổ sung `ASSESSMENT_SCORES_EXPORT`, `SECTION_ASSESSMENT_SCORES`, `SECTION_ASSESSMENT_SCORES_EXPORT`.
   - `src/app/core/models/course/section.model.ts`: mở rộng `IEnrollmentList` thêm 5 trường phân trang (`page`, `size`, `totalElements`, `totalPages`, `last`), giữ nguyên `enrolled` và `withdrawn` toàn lớp.
   - `src/app/core/models/measurement/analytics.model.ts`: bổ sung `page?`, `size?`, `search?` trong `IAnalyticsQuery` và `page?`, `size?`, `totalElements?`, `totalPages?`, `last?` trong `IAnalyticsMatrix`.
   - Cập nhật 7 services trả về `IPagedResults<T>` / hỗ trợ tham số phân trang & export mới: `section.service.ts` (`getSections`), `assessment.service.ts` (`getScores`, `getSectionAssessmentScores`, `exportScores`, `exportSectionAssessmentScores`), `enrollment.service.ts` (`getEnrollments` kèm `status`, `search`, `page`, `size`), `analytics.service.ts` (`exportCsv` loại bỏ `page`/`size`), `course.service.ts` (`getProgramCourses`), `plo-pi.service.ts` (`getProgramCourses`), `term.service.ts` (`getTerms` kèm `search`, `status`, `page`, `size`).
2. **Helper `nz-select` phân trang (`src/app/core/builder/paginated-select.builder.ts` & `.spec.ts`):**
   - Tạo `createPaginatedSelect<T>()` với trang mặc định `size = 20`, lazy/initial load, `(nzScrollToBottom)` cuộn tải `page + 1` (khử trùng theo `id`, chặn gọi trùng), `(nzOnSearch)` debounce 300ms + `switchMap`, `reload()` khi bộ lọc cha đổi, và `syncSelected()`/`pinItems()` (bọc `untracked()` tránh vòng lặp `effect()`) giữ nhãn hiển thị của option đang chọn qua `fetchById`.
3. **Chuẩn hóa toàn bộ Dropdown & Dashboard:**
   - Áp dụng `createPaginatedSelect` (`size = 20`, infinite scroll, server search, selected pinning) cho `assessment-alignment`, `calculations-page`, `reports-page`, `analytics-page`, `list-sections`, `section-modal` (inject `TermService`/`CourseService` `{ optional: true }`), `list-syllabi` (gồm cả học kỳ, CTĐT và đặt `coursePageSize = 20`), `detail-syllabus` (`getTermById`), `clo-pi-matrix-table` (`CourseService` `{ optional: true }`), và cập nhật `dashboard` gọi `getSections(undefined, undefined, undefined, 0, 1)` lấy `totalElements`.
4. **Nâng cấp 6 màn hình bảng dữ liệu sang server-side pagination:**
   - `list-sections`: bảng `[nzFrontPagination]="false"`, `page`/`size`/`totalElements`, `codeSearch` debounce 300ms gửi lên server, bộ lọc Học kỳ & Học phần infinite scroll, hydrate tên thiếu qua `getTermById`/`getCourseById`/`getSyllabusById`.
   - `assessment-scores`: phân trang theo **nhóm sinh viên** (`totalStudents = res.totalElements`), sửa lỗi `@for` trên `matrixTable.data` và `flatTable.data`, tìm kiếm server-side debounce 300ms, bỏ CSV build phía client chuyển sang `assessmentSvc.exportScores(id, 'csv'|'xlsx', search)`.
   - `detail-section`: phân trang `res.enrollments` (`[nzFrontPagination]="false"`, `rosterTable.data`), giữ mẫu số toàn lớp (`enrolled`, `withdrawn`) độc lập với bộ lọc (`hasNoRoster` dựa trên `enrolled + withdrawn === 0`), thêm lọc `status` và tìm `search` (MSSV / họ tên, debounce 300ms).
   - `analytics-page`: bổ sung `studentSearch` (debounce 300ms) và `<nz-pagination>` theo trục `columns[]`/`matrix[][]` riêng cho `dimension === 'STUDENT'`, `exportCsv()` bỏ `page`/`size` để xuất toàn bộ sinh viên.
   - `program-courses-table`, `detail-curriculum-version`, `homepage`: `program-courses-table` phân trang server-side với `semester`/`type`/`category`/`search`; `detail-curriculum-version` đọc `totalElements` từ `ploPiSvc.getProgramCourses(vId, 0, 20)`; `homepage` dùng RxJS `expand` + `reduce` (`size = 100`) tải đủ các trang trước khi gom nhóm theo học kỳ.
   - `list-courses` (tab Học kỳ): phân trang server-side kèm ô `termSearch` (debounce 300ms) và lọc `termStatusFilter` (`OPEN`/`SCORE_LOCKED`/`CLOSED`).
5. **Unit tests:**
   - Thêm mới `paginated-select.builder.spec.ts` (6 tests) và cập nhật toàn bộ 7 service specs + 14 component specs bị ảnh hưởng.

### 3. Kết quả kiểm chứng
- **Quét toàn repo (`Select-String` trên `src/`):** 0 chỗ còn đọc `getSections`, `getTerms`, `getScores`, `getProgramCourses` trực tiếp dạng mảng `T[]`; 0 dropdown dùng `size = 100`.
- **ESLint (`npm run lint`):** `All files pass linting.` (0 lỗi).
- **Unit tests (`npx ng test --no-watch --exclude=src/app/auth/login/login.component.spec.ts`):** 110/110 file passed, 1156/1156 tests passed (ngoại trừ `src/app/auth/login/login.component.spec.ts` được exclude vì lỗi `googleClientId` có sẵn trong `src/environments/environment.ts` cục bộ).
- **Production Build (`npm run build`):** Biên dịch thành công tại `dist/` (0 lỗi; giữ nguyên 2 cảnh báo budget sẵn có của initial bundle 2.06 MB / 2.00 MB và `list-faculties.component.css` 4.20 kB / 4.00 kB).

### 4. Lỗi/ảo giác AI đã phát hiện trong phiên
| Mô tả | Cách phát hiện | Nguyên nhân | Commit sửa |
|---|---|---|---|
| Gọi `syncSelected(id)` bên trong `effect()` của `AssessmentAlignmentComponent` gây vòng lặp vô tận khi `loadInitial()` cập nhật `items()`/`pinned()` | Chạy `assessment-alignment.component.spec.ts` bị treo | `syncSelected()` đọc `pinned()` và `items()` rồi gọi `pinned.set(...)` khiến `effect()` tự đăng ký phụ thuộc và chạy lại liên tục | đã bọc `untracked()` ở cả `AssessmentAlignmentComponent` và trong `syncSelected()` của `paginated-select.builder.ts` |
| `AssessmentScoresComponent` và `CloPiMatrixTableComponent` dùng `inject(..., { optional: true })` với service `providedIn: 'root'` nhưng Angular vẫn tạo real service trong unit test | Chạy unit test báo lỗi `NG0201 No provider for ToastConfig` / gọi real `HttpClient` | `optional: true` chỉ bỏ qua khi service không có `providedIn: 'root'`; với root service cần mock provider trong spec hoặc fallback an toàn | đã bổ sung mock `ToastrService` / `CourseService` trong spec và fallback `courseOptions` |

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** commit trên nhánh `refactor/shared-ui-components` (PR về `main`)


## Phiên #32: Bỏ thanh tab "Học kỳ" ở màn hình Lớp học phần (`ListSectionsComponent`)

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-11-26
- **Người thực hiện (`git config user.name`):** `minhat5`
- **Sinh viên yêu cầu:** Bỏ tab Học kỳ ở màn hình Lớp học phần.
- **Công cụ / mô hình:** Antigravity (Gemini 4 Neon). Không thêm package.
- **Nhánh:** `main` (chưa commit/push)

### 2. Các hạng mục đã thực hiện
1. **`src/app/mng/sections/list-sections/list-sections.component.html`:**
   - Xóa thanh tab `<nav class="mt-4 flex gap-1 border-b border-slate-300" aria-label="Lớp học">` chứa 2 liên kết `Lớp học phần` và `Học kỳ` (vẫn giữ nguyên bộ lọc học kỳ `termFilter` trên thanh lọc).
2. **`src/app/mng/sections/list-sections/list-sections.component.ts`:**
   - Xóa import `ACADEMIC_TERMS_TAB_QUERY` và thuộc tính `termsTabQuery` không còn sử dụng.
3. **`src/app/mng/sections/list-sections/list-sections.component.spec.ts`:**
   - Bổ sung assertion xác nhận không còn render `<nav aria-label="Lớp học">`.

### 3. Kết quả kiểm chứng
- **ESLint (`npx eslint` trên 3 file `list-sections.component.*`):** 0 lỗi.
- **Unit tests (`npx ng test --no-watch --include=src/app/mng/sections/list-sections/list-sections.component.spec.ts`):** 1/1 file passed, 13/13 tests passed.
- **Build (`npm run build:dev`):** `ng build --configuration development` thành công tại `dist/` (0 lỗi).

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** commit trên nhánh `refactor/shared-ui-components` (PR về `main`)


## Phiên #33: Nhãn ngữ cảnh 2 dòng và lọc liên hoàn cho bộ chọn Lần tính (`runId`) ở Báo cáo QA & Phân tích đa chiều

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-11-26
- **Người thực hiện (`git config user.name`):** `minhat5`
- **Sinh viên yêu cầu:** Thay thế cách hiển thị thời gian khó phân biệt ở bộ lọc kết quả tính toán (`runId`) bằng nhãn ngữ cảnh 2 dòng (Cách 1) và lọc liên hoàn theo ngữ cảnh đã chọn (Cách 2) trên hai màn hình Báo cáo QA & Phân tích đa chiều.
- **Công cụ / mô hình:** Antigravity (Gemini 4 Neon). Không thêm package.
- **Nhánh:** `main` (chưa commit/push)

### 2. Các hạng mục đã thực hiện
1. **`src/app/core/services/measurement/calculation-run-display.util.ts` & `calculation-run-display.util.spec.ts`:**
   - Tạo bộ hàm thuần túy (`formatRunTimestamp`, `formatCalculationRunOption`, `filterCalculationRuns`, `buildCalculationRunOptions`) để dựng nhãn dòng chính (`[Phạm vi] · [Lớp/Khóa/Học kỳ/CTĐT]`, fallback `N lớp` nếu chưa tra cứu được, không lộ ObjectId thô), dòng phụ (nhãn `Chính thức`/`Thử nghiệm`, cờ `Cần tính lại`, số lượng `KQ SV` / `tổng hợp`, thời gian `DD/MM/YYYY HH:mm`), lọc liên hoàn theo CTĐT/học kỳ/lớp/học phần/khóa/loại báo cáo, và sắp xếp ưu tiên.
2. **`src/app/mng/analytics/analytics-page.component.ts` & `analytics-page.component.html`:**
   - Tích hợp `runLookups`, `runOptions`, `runsReload$` (gọi lại `getCalculationRuns(pvId, 0, 20)` khi đổi Phiên bản CTĐT), tự bỏ chọn `runId` khi bộ lọc mới loại bỏ lượt tính đang chọn, và nâng cấp `#f-run` dùng `nzCustomContent` (`nzOptionHeightPx="56"`).
3. **`src/app/mng/reports/reports-page.component.ts` & `reports-page.component.html`:**
   - Bổ sung bộ lọc Phiên bản CTĐT (`canFilterProgramVersion` cho `ADMIN`/`QA`/`PROGRAM_MANAGER`, ẩn hoàn toàn với `LECTURER`), `termSelect` để tra cứu mã học kỳ, `runsReload$`, `runOptions` (ưu tiên phạm vi phù hợp `selectedType()`), tự xóa `selectedRunId` khi không còn khớp, và nâng cấp `#rep-run` dùng `nzCustomContent`.
4. **`src/app/mng/analytics/analytics-page.component.spec.ts` & `src/app/mng/reports/reports-page.component.spec.ts`:**
   - Bổ sung unit test cho nhãn ngữ cảnh, lọc liên hoàn, kiểm tra phân quyền `LECTURER`, và điều kiện `generate()`.

### 3. Kết quả kiểm chứng
- **ESLint (`npm run lint`):** `All files pass linting.` (0 lỗi).
- **Unit tests (`npx ng test --no-watch --include=src/app/core/services/measurement/calculation-run-display.util.spec.ts --include=src/app/mng/analytics/analytics-page.component.spec.ts --include=src/app/mng/reports/reports-page.component.spec.ts`):** 3/3 files passed, 23/23 tests passed.
- **Build (`npm run build:dev`):** `ng build --configuration development` thành công tại `dist/` (0 lỗi).

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** commit trên nhánh `refactor/shared-ui-components` (PR về `main`)


## Phiên #34: Bổ sung xuất Excel (`.xlsx`) cho Báo cáo QA và Phân tích đa chiều

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-11-26
- **Người thực hiện (`git config user.name`):** `minhat5`
- **Sinh viên yêu cầu:** Bổ sung chức năng xuất kết quả ra Excel (`.xlsx`) trên UI cho màn hình Báo cáo QA (`POST /api/v1/reports/{id}/export?format=csv|xlsx`) và Phân tích đa chiều (`GET /api/v1/reports/analytics/export?format=csv|xlsx`).
- **Công cụ / mô hình:** Antigravity (Gemini 4 Neon). Không thêm package.
- **Nhánh:** `main` (chưa commit/push)

### 2. Các hạng mục đã thực hiện
1. **`src/app/core/models/measurement/measurement.model.ts`:**
   - Thêm kiểu `ReportExportFormat = 'csv' | 'xlsx'`.
2. **`src/app/core/services/measurement/report.service.ts`:**
   - Thêm `exportReport(id, format = 'csv')` gửi `POST /api/v1/reports/{id}/export?format=...` dạng `blob`, giữ `exportReportCsv(id)` và bổ sung `exportReportExcel(id)`.
3. **`src/app/core/services/measurement/analytics.service.ts`:**
   - Thêm `exportMatrix(query, format = 'csv')` gửi `GET /api/v1/reports/analytics/export?format=...` (bỏ `page`/`size` để chiều `STUDENT` xuất toàn bộ cột), giữ `exportCsv(query)` và bổ sung `exportExcel(query)`.
4. **`src/app/mng/reports/reports-page.component.ts` & `.html`:**
   - Thêm nút **Xuất Excel** ở từng dòng bảng danh sách báo cáo và ở phần header (`nzExtra`) của thẻ chi tiết báo cáo đang xem; hiển thị trạng thái loading theo từng định dạng (`exportingKey`).
5. **`src/app/mng/analytics/analytics-page.component.ts` & `.html`:**
   - Thêm nút **Xuất Excel** cạnh **Xuất CSV** trên header trang, xử lý tải tệp theo `Content-Disposition` hoặc tên mặc định `.xlsx`/`.csv`, và cập nhật ghi chú xuất cho chiều `STUDENT`.
6. **Unit tests:**
   - Cập nhật `report.service.spec.ts`, `analytics.service.spec.ts`, `reports-page.component.spec.ts`, `analytics-page.component.spec.ts`.

### 3. Kết quả kiểm chứng
- **ESLint (`npm run lint`):** `All files pass linting.` (0 lỗi).
- **Unit tests (`npx ng test --no-watch --include=src/app/core/services/measurement/report.service.spec.ts --include=src/app/core/services/measurement/analytics.service.spec.ts --include=src/app/mng/reports/reports-page.component.spec.ts --include=src/app/mng/analytics/analytics-page.component.spec.ts`):** 4/4 files passed, 29/29 tests passed.
- **Build (`npm run build:dev`):** `ng build --configuration development` thành công tại `dist/` (0 lỗi).

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** commit trên nhánh `refactor/shared-ui-components` (PR về `main`)


## Phiên #35: Đồng bộ 10 DTO giàu ngữ cảnh từ `LMS-API` và loại bỏ N+1 / danh mục `size=100` / chuỗi gọi phụ trên UI

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-11-26
- **Người thực hiện (`git config user.name`):** `minhat5`
- **Sinh viên yêu cầu:** Cập nhật đồng bộ 10 TypeScript models/interfaces theo hợp đồng DTO mới của `LMS-API` và refactor 12 màn hình thuộc 3 nhóm (Nhóm 1: xóa N+1 theo dòng bảng; Nhóm 2: xóa tải danh mục `size=100` và bổ sung ngữ cảnh đo lường; Nhóm 3: cắt dây chuyền request ở màn hình chi tiết), kèm cập nhật unit test và chạy kiểm chứng đầy đủ.
- **Công cụ / mô hình:** Antigravity (Gemini 4 Neon). Không thêm package.
- **Nhánh:** `main` (chưa commit/push)

### 2. Các hạng mục đã thực hiện
1. **Cập nhật 10 TypeScript Models & Tiện ích dùng chung:**
   - `section.model.ts` (`ISection`), `program-version.model.ts` (`IProgramVersion` + `formatProgramVersionLabel`), `syllabus.model.ts` (`ISyllabus`), `audit-log.model.ts` (`IAuditLog`), `user.model.ts` (`IUser`) & `users.util.ts`, `course.model.ts` (`IProgramCourse`), `clo.model.ts` (`ICloPiLink`), `measurement.model.ts` (`CalculationRunResponse`, `AggregateResultResponse`, `StudentResultResponse`).
   - `calculation-run-display.util.ts`: ưu tiên đọc trường phẳng trên `CalculationRunResponse` khi dựng nhãn lượt tính, bổ sung `formatMeasurementResultContext` định dạng ngữ cảnh theo 4 cấp độ (`ASSESSMENT_CLO`, `CLO`, `PI`, `PLO`).
2. **Nhóm 1 - Xóa N+1 theo dòng bảng:**
   - `list-sections.component.ts/.html`: đọc trực tiếp `courseCode`, `courseName`, `termCode`, `syllabusVersion`, `syllabusStatus`; xóa `hydrateReferences()` và các lời gọi `getTermById`, `getCourseById`, `getSyllabusById`, cũng như lazy-load `termSelect`/`courseSelect`.
   - `list-curriculum-versions.component.ts/.html`: đọc trực tiếp `ploCount`, `piCount`; xóa `loadPloPiCounts()` (`2 × N` request `getPlos`/`getPis`).
   - `list-syllabi.component.ts/.html`: đọc trực tiếp `effectiveFromTermCode`, `effectiveToTermCode`; xóa `hydrateTermsFromSyllabi()`, bỏ eager `termSelect`/`pvSelect`, dùng `formatProgramVersionLabel(pv)` cho dropdown phiên bản CTĐT trong modal import.
3. **Nhóm 2 - Xóa tải danh mục `size=100` & hiển thị ngữ cảnh đo lường:**
   - `list-audit-logs.component.ts/.html`: đọc `username`/`actorFullName` trực tiếp (fallback `userId` hoặc `'Hệ thống'`), xóa `userSvc.filter(0, 100)`, chuyển bộ lọc người thực hiện sang lazy `createPaginatedSelect`.
   - `list-users.component.ts/.html`: đọc `facultyCode`/`facultyName` trực tiếp từ `IUser`, xóa `facultySvc.getFaculties(0, 100)`.
   - `program-courses-table.component.ts/.html`: đọc `prerequisiteCodes[]` và `previousCourseCodes[]` trực tiếp, xóa `courseSvc.getCourses(0, 100)`.
   - `calculations-page.component.ts/.html`: thêm cột **Ngữ cảnh** trên cả 3 bảng (lượt tính, kết quả tổng hợp, kết quả sinh viên), bỏ eager `loadInitial()` cho 3 dropdown, tái sử dụng `aggregate-results` trang 0 để dựng `subjectOptions` và lazy-load tab *Kết quả theo sinh viên* khi chuyển tab, dùng `formatProgramVersionLabel(pv)`.
   - `reports-page.component.ts/.html` & `analytics-page.component.ts/.html`: bỏ eager `loadInitial()` cho 4 dropdown lọc, dùng `formatProgramVersionLabel(pv)` và nhãn trực tiếp từ `CalculationRunResponse`.
4. **Nhóm 3 - Cắt dây chuyền request ở màn hình chi tiết:**
   - `detail-syllabus.component.ts/.html`: dùng `courseCode`, `courseName`, `effectiveFromTermCode`, `effectiveToTermCode`, `piCode` trực tiếp từ DTO (bỏ `getTerms`, `getTermById`, `getCourseById`, `getPis`).
   - `detail-section.component.ts/.html`: dùng `courseCode`, `courseName`, `termCode`, `syllabusVersion`, `syllabusStatus` từ `getSection` (bỏ `getTermById`, `getCourseById`, `getSyllabusById`).
   - `detail-curriculum-version.component.ts/.html`: dùng `programCode`, `programName`, `ploCount`, `piCount`, `facultyId`/`facultyCode`/`facultyName` từ `getProgramVersionById` (bỏ `getProgramById`).
   - `list-assessments.component.ts/.html`: dùng `courseCode`, `courseName`, `termCode`, `syllabusVersion` từ `getSection` (bỏ `getCourseById`).
5. **Unit tests:**
   - Cập nhật 11 file spec hiện có và tạo mới `src/app/mng/calculations/calculations-page.component.spec.ts` để xác minh không còn các lời gọi thừa.

### 3. Kết quả kiểm chứng
- **ESLint (`npm run lint`):** `All files pass linting.` (0 lỗi).
- **Unit tests (`npx ng test --no-watch --exclude=src/app/auth/login/login.component.spec.ts`):** 113/113 files passed, 1173/1173 tests passed (ngoại trừ `login.component.spec.ts` được exclude do cấu hình `googleClientId` cục bộ sẵn có trong `src/environments/environment.ts`).
- **Production Build (`npm run build`):** `ng build --configuration production` thành công tại `dist/` (0 lỗi; giữ nguyên 2 cảnh báo budget sẵn có của initial bundle 2.06 MB / 2.00 MB và `list-faculties.component.css` 4.20 kB / 4.00 kB).

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** commit trên nhánh `refactor/shared-ui-components` (PR về `main`)

---

## Phiên #36: Lọc liên hoàn Học phần & Lớp học phần theo Phiên bản CTĐT ở Phân tích đa chiều và Báo cáo

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-11-26
- **Người thực hiện (`git config user.name`):** `minhat5`
- **Sinh viên yêu cầu:** Ở **Phân tích đa chiều** và **Báo cáo**, khi đã lọc theo **Phiên bản CTĐT** thì chỉ hiển thị các học phần và lớp học phần thuộc phiên bản đó thay vì tải toàn bộ danh mục hệ thống.
- **Công cụ / mô hình:** Antigravity (Gemini). Không thêm package.
- **Nhánh:** `main` (chưa commit/push)

### 2. Các hạng mục đã thực hiện
1. **Mở rộng `SectionService.getSections` (`src/app/core/services/course/section.service.ts`):**
   - Bổ sung tham số tùy chọn cuối cùng `programVersionId?: string` (giữ tương thích ngược với mọi lời gọi hiện có), tự trim và chỉ đính kèm query param `?programVersionId=` khi khác rỗng.
2. **Tiện ích dùng chung (`src/app/core/services/course/program-course-select.util.ts`):**
   - `mapProgramCoursesToCoursePage`: chuyển `IPagedResults<IProgramCourse>` (từ `GET /api/v1/program-versions/{pvId}/courses`) sang `IPagedResults<ICourse>`.
   - `formatCourseOptionLabel`, `formatSectionOptionLabel`: hiển thị nhãn rõ ngữ cảnh (`mã · tên`, `mã lớp · mã môn · học kỳ`).
   - `invalidatePaginatedSelect`: tự `reload(true)` nếu dropdown đã khởi tạo hoặc `reset()` nếu chưa từng mở (giữ nguyên cơ chế lazy-load).
3. **Phân tích đa chiều (`src/app/mng/analytics/analytics-page.component.ts/.html`):**
   - Khi có `programVersionId()` (và tài khoản có quyền phạm vi CTĐT), `courseSelect` gọi `courseSvc.getProgramCourses(...)` thay vì `courseSvc.getCourses(...)`; `sectionSelect` truyền thêm `programVersionId` (cùng `termId`, `courseId`) sang `sectionSvc.getSections(...)`.
   - `onProgramVersionChange` xóa chọn `courseId`/`sectionIds` cũ và làm mới `courseSelect`/`sectionSelect` qua `invalidatePaginatedSelect`; `onCourseChange`, `onTermIdsChange` và `resetFilters` dùng chung `invalidatePaginatedSelect`.
   - Bảo đảm RBAC: `LECTURER` không bao giờ gọi `getProgramCourses` hoặc gửi `programVersionId` tới `/sections`.
4. **Báo cáo QA & Truy vết ngược (`src/app/mng/reports/reports-page.component.ts/.html`):**
   - Bổ sung bộ lọc **Học phần (`#rep-course`, `selectedCourseId`, `courseSelect`)** với dòng lọc liên hoàn `Phiên bản CTĐT -> Học phần -> Lớp học phần -> Lượt tính`.
   - Khi chọn `programVersionId`, `courseSelect` gọi `getProgramCourses` và `sectionSelect` truyền `programVersionId` (+ `selectedCourseId`) sang `sectionSvc.getSections`.
   - `onProgramVersionChange` và `onCourseChange` dọn lựa chọn con, làm mới dropdown liên hoàn và tự đối chiếu lại `selectedRunId` (bao gồm lọc `runOptions` theo `courseId`).
5. **Unit tests:**
   - Cập nhật `src/app/core/services/course/section.service.spec.ts`, `src/app/mng/analytics/analytics-page.component.spec.ts` và `src/app/mng/reports/reports-page.component.spec.ts` kiểm tra lọc liên hoàn, lazy-load khi chưa mở dropdown, fallback khi bỏ chọn phiên bản và giới hạn quyền `LECTURER`.

### 3. Kết quả kiểm chứng
- **ESLint (`npm run lint`):** `All files pass linting.` (0 lỗi).
- **Targeted unit tests (`npx ng test --no-watch --include=src/app/core/services/course/section.service.spec.ts --include=src/app/mng/analytics/analytics-page.component.spec.ts --include=src/app/mng/reports/reports-page.component.spec.ts`):** 3/3 files passed, 36/36 tests passed.
- **Production Build (`npm run build`):** `ng build --configuration production` thành công tại `dist/` (0 lỗi; giữ nguyên 2 cảnh báo budget sẵn có của initial bundle 2.06 MB / 2.00 MB và `list-faculties.component.css` 4.20 kB / 4.00 kB).

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** commit trên nhánh `refactor/shared-ui-components` (PR về `main`)

---

## Phiên #37: Gỡ quyền quản lý CTĐT khỏi ADMIN (chỉ đọc) và giữ quyền ghi cho PROGRAM_MANAGER

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-11-26
- **Người thực hiện (`git config user.name`):** `minhat5`
- **Sinh viên yêu cầu:** Đồng bộ UI theo thay đổi phân quyền Backend mới: bỏ quyền quản lý/chỉnh sửa CTĐT khỏi `ADMIN` (chỉ giữ quyền xem) và chỉ cho `PROGRAM_MANAGER` thực hiện thao tác thêm/sửa CTĐT cũng như import khung học phần.
- **Công cụ / mô hình:** Antigravity (Gemini). Không thêm package.
- **Nhánh:** `main` (chưa commit/push)

### 2. Các hạng mục đã thực hiện
1. **Danh mục CTĐT (`src/app/mng/programs/list-programs/list-programs.component.ts/.html`):**
   - Cập nhật `canManage = computed(() => this.isProgramManager())`: gỡ `ADMIN` khỏi quyền thêm/sửa CTĐT (`ADMIN` vẫn vào trang ở chế độ chỉ đọc và bấm *Xem phiên bản*).
   - Chỉ gọi `loadFaculties()` trong `ngOnInit()` khi `canManage()` là `true`; bổ sung guard `if (!this.canManage()) return;` ở đầu `openCreateModal()`, `openEditModal()` và `submitProgram()`.
   - Bỏ `@if (canManage())` quanh `<th nzAlign="right" nzWidth="160px">Thao tác</th>` để tiêu đề cột khớp với cột hành động (*Xem phiên bản*) khi `ADMIN` chỉ đọc, đồng thời giữ ẩn các nút *Thêm chương trình đào tạo*, *Sửa*, và *Thêm chương trình đầu tiên*. Cập nhật mô tả gợi ý trong modal tạo/sửa theo phạm vi Khoa của PM.
2. **Chi tiết Phiên bản CTĐT (`src/app/mng/curriculum/detail-curriculum-version/detail-curriculum-version.component.ts`):**
   - Rút gọn `canImportProgramCourses` thành `this.version()?.status === 'ACTIVE' && this.canManage()`, bỏ nhánh đặc cách cho `ADMIN` import khung học phần (`program-courses`).
3. **Service JSDoc (`src/app/core/services/program/program.service.ts`):**
   - Cập nhật JSDoc mô tả đúng quyền `POST`/`PUT` thuộc `PROGRAM_MANAGER` theo phạm vi Khoa, `ADMIN` chỉ đọc.
4. **Unit tests:**
   - Cập nhật `src/app/mng/programs/list-programs/list-programs.component.spec.ts` kiểm tra `ADMIN` chỉ đọc (`canManage() === false`, không gọi `getFaculties`, ẩn nút Thêm/Sửa, chặn `openCreateModal`/`openEditModal`), `PROGRAM_MANAGER` vẫn Thêm/Sửa theo `facultyId`, và vai trò khác (`QA`/`LECTURER`) không có quyền ghi.
   - Cập nhật `src/app/mng/curriculum/detail-curriculum-version/detail-curriculum-version.component.spec.ts` xác nhận `ADMIN` có `canManage() === false` và `canImportProgramCourses() === false` ngay cả khi phiên bản đang `ACTIVE`.

### 3. Kết quả kiểm chứng
- **ESLint (`npm run lint`):** `All files pass linting.` (0 lỗi).
- **Targeted unit tests (`npx ng test --no-watch --include=src/app/mng/programs/list-programs/list-programs.component.spec.ts --include=src/app/mng/curriculum/detail-curriculum-version/detail-curriculum-version.component.spec.ts --include=src/app/mng/curriculum/list-curriculum-versions/list-curriculum-versions.component.spec.ts --include=src/app/layout/mng/management-header/management-header.component.spec.ts`):** 4/4 files passed, 28/28 tests passed.
- **Production Build (`npm run build`):** `ng build --configuration production` thành công tại `dist/` (0 lỗi; giữ nguyên 2 cảnh báo budget sẵn có của initial bundle 2.06 MB / 2.00 MB và `list-faculties.component.css` 4.20 kB / 4.00 kB).

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** commit trên nhánh `refactor/shared-ui-components` (PR về `main`)

---

## Phiên #38: Hiển thị giảng viên bằng họ tên ở Phân tích đa chiều (`COURSE_LECTURER`)

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-11-26
- **Người thực hiện (`git config user.name`):** `minhat5`
- **Sinh viên yêu cầu:** Ở **Phân tích đa chiều** (`/mng/analytics`), giảng viên ở chiều `COURSE_LECTURER` hiển thị bằng **họ tên (`fullName` / `name`)** thay vì `username`.
- **Công cụ / mô hình:** Antigravity (Gemini). Không thêm package.
- **Nhánh:** `main` (chưa commit/push)

### 2. Các hạng mục đã thực hiện
1. **Logic định danh và tra cứu họ tên (`src/app/mng/analytics/analytics-page.component.ts`):**
   - Bổ sung `lecturerAxisOf` (nhận diện trục chứa giảng viên dựa trên tiêu đề chuẩn đầu ra `PLO`/`PI`/`CLO` của trục còn lại) và `lecturerHeaderLabel` (ưu tiên `name` khác `code`, sau đó tra `fullName` từ `lecturerNameLookup` theo `id`/`username`, cuối cùng mới fallback `name`/`code`/`id`).
   - Đổi `IChartGroup` thêm `id` để `@for` track theo `id` (tránh trùng key nếu 2 giảng viên trùng họ tên).
   - Bổ sung `canLoadLecturers = isAdmin || isProgramManager` (loại trừ `QA`/`LECTURER` tránh lỗi 403 trên `GET /api/v1/sections/lecturers`), nạp lazy `lecturers` khi mở dropdown bộ lọc hoặc khi ma trận `COURSE_LECTURER` trả về tiêu đề thiếu `name`/`name === code`.
   - Bổ sung `selectedLecturerIds` gửi vào `query.lecturerIds` cho `ADMIN`/`PROGRAM_MANAGER` (giữ ô nhập text cho `QA`).
2. **Giao diện (`src/app/mng/analytics/analytics-page.component.html`):**
   - Dùng `columnHeaderLabel`, `rowHeaderLabel` và `rowSubtitle` để hiển thị họ tên giảng viên ở chú giải, nhãn nhóm biểu đồ và tiêu đề hàng/cột bảng số liệu (không hiển thị lặp lại hay lộ `username` bên dưới dòng tên giảng viên).
   - Nâng cấp bộ lọc `#f-lecturer` thành dropdown chọn nhiều giảng viên hiển thị theo `fullName` cho `ADMIN`/`PROGRAM_MANAGER` (`QA` giữ input fallback).
   - Điều chỉnh độ rộng nhãn biểu đồ (`w-36`/`pl-40`) và dòng đếm số lượng (`X giảng viên · Y chuẩn`) cho chiều `COURSE_LECTURER`.
3. **Unit tests (`src/app/mng/analytics/analytics-page.component.spec.ts`):**
   - Kiểm tra `COURSE_LECTURER` hiển thị họ tên thay vì `username` cho cả trường hợp giảng viên ở `columns` và ở `rows`, fallback gọi `getLecturers()` khi thiếu `name` cho `ADMIN`/`PM`, tuyệt đối không gọi `getLecturers()` với `QA`, và tải/gửi/reset bộ lọc `selectedLecturerIds`.

### 3. Kết quả kiểm chứng
- **ESLint (`npm run lint`):** `All files pass linting.` (0 lỗi).
- **Targeted unit tests (`npx ng test --no-watch --include=src/app/mng/analytics/analytics-page.component.spec.ts`):** 1/1 file passed, 21/21 tests passed.
- **Production Build (`npm run build`):** `ng build --configuration production` thành công tại `dist/` (0 lỗi; giữ nguyên 2 cảnh báo budget sẵn có của initial bundle 2.06 MB / 2.00 MB và `list-faculties.component.css` 4.20 kB / 4.00 kB).

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** commit trên nhánh `refactor/shared-ui-components` (PR về `main`)


---

## Phiên #39: Đồng bộ phân quyền phạm vi truy cập (Scope-based Authorization) cho F06, F07 và Phân tích đa chiều

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-11-29
- **Người thực hiện (`git config user.name`):** `minhat5`
- **Sinh viên yêu cầu:** Rà soát và đồng bộ toàn bộ mã nguồn Angular (`LMS-UI`) theo luật phân quyền phạm vi truy cập (fail-closed HTTP 403) của Backend (`LMS-API`) cho 3 phân hệ **Tính toán đo lường (F06)**, **Báo cáo & Truy vết (F07)** và **Phân tích đa chiều 7 chiều (Analytics)**, đảm bảo xử lý đúng người dùng kiêm nhiệm nhiều vai trò theo phép hợp quyền (`isGlobal = ADMIN || QA`, `isPm = PROGRAM_MANAGER`, `isLecturerOnly = LECTURER && !ADMIN && !QA && !PROGRAM_MANAGER`).
- **Công cụ / mô hình:** Antigravity (Gemini). Không thêm package.
- **Nhánh:** `feat/scope-auth-and-score-overwrite`

### 2. Các hạng mục đã thực hiện
1. **Helper phân quyền hợp nhất (`src/app/core/services/auth/auth.service.ts`):**
   - Bổ sung `isGlobalAnalyticsReader()`, `isProgramManagerScoped()`, `isLecturerOnly()`, `canAccessProgramScope()` và `getScopedFacultyId()` dùng chung cho toàn bộ các component đo lường, báo cáo, phân tích và tổng quan.
2. **Làm sạch payload & query params ở lớp HTTP Service (`calculation.service.ts`, `report.service.ts`, `analytics.service.ts`, `program-course-select.util.ts`):**
   - Loại bỏ chuỗi rỗng, khoảng trắng, `null`, và mảng rỗng trước khi gửi `POST /api/v1/calculation-runs`, `POST /api/v1/reports` và các truy vấn `GET` (tránh `400`/`403` do `programVersionId: ""` hoặc `null`).
   - Bổ sung helper dùng chung `filterLecturerSections` và `mapSectionsToCoursePage` trong `program-course-select.util.ts`.
3. **Phân hệ Tính toán đo lường F06 (`src/app/mng/calculations/calculations-page.component.ts/.html`, `calculations.routes.ts`):**
   - Hỗ trợ route `/mng/calculations/:id` và xử lý lỗi `403 Forbidden` khi truy cập deep-link bằng trạng thái lỗi thân thiện kèm nút quay lại danh sách, không treo spinner.
   - `LECTURER` (only): cố định `scope = SECTION`, ẩn hoàn toàn lựa chọn `COHORT`/`PROGRAM` và trường `programVersionId` (không gửi `programVersionId` trong request body), lọc lớp theo `lecturerIds` chứa `currentUser.id` và bắt buộc chọn ít nhất 1 lớp; ẩn bộ lọc `programVersionId` ở lịch sử lượt tính; mặc định cấp độ `CLO` và chỉ hiển thị `CLO`/`ASSESSMENT_CLO` (ẩn `PI`/`PLO`); bổ sung lọc `sectionId` ở bảng chi tiết theo lớp giảng viên dạy; ẩn nút truy vết cho kết quả `PI`/`PLO`.
   - `PROGRAM_MANAGER`: lọc dropdown `programVersionId` theo Khoa (`facultyId`) ở cả form chạy tính và bộ lọc danh sách; thêm validator `Validators.required` cho `programVersionId` khi chọn `scope = COHORT` hoặc `PROGRAM`.
4. **Phân hệ Báo cáo & Truy vết F07 (`src/app/mng/reports/reports-page.component.ts/.html`, `reports.routes.ts`, `trace-modal/trace-modal.component.ts/.html`):**
   - Hỗ trợ route `/mng/reports/:id` và xử lý `403 Forbidden` bằng trạng thái lỗi thân thiện.
   - `LECTURER` (only): chỉ hiển thị `SECTION_CLO` và `DATA_COMPLETENESS` (ẩn `COURSE_PI`/`PROGRAM_PLO` ở cả form sinh báo cáo và bộ lọc danh sách); ẩn bộ lọc `programVersionId`; bắt buộc `sectionId` cho cả `SECTION_CLO` và `DATA_COMPLETENESS`; lọc `runId` chỉ giữ lượt `SECTION`, `sectionId`/`courseId` chỉ theo lớp giảng viên dạy; ẩn nút truy vết cấp `PI`/`PLO`.
   - Khi đã chọn lượt tính (`onRunChange`), lọc cả combobox **Học phần** (`courseSelect` qua helper `extractCoursesFromSections`) và **Lớp học phần** (`sectionSelect`) chỉ hiển thị học phần/lớp nằm trong lượt tính đó, đồng thời đưa ô **Lượt tính toán hoàn tất** lên trước **Học phần** và **Lớp học phần**.
   - `PROGRAM_MANAGER`: lọc `pvSelect`, `listPvSelect`, `courseSelect` theo phạm vi Khoa của PM.
   - `TraceModalComponent`: xử lý HTTP `403` tường minh với tiêu đề `"Không có quyền truy vết"` và thông báo rõ ràng.
5. **Phân hệ Phân tích đa chiều 7 chiều (`src/app/mng/analytics/analytics-page.component.ts/.html`):**
   - `LECTURER` (only): hiển thị 6 chiều khả dụng (ẩn hoàn toàn `COHORT`); chiều `CURRICULUM_CLASSIFICATION` mặc định và chỉ giữ `BLOOM_LEVEL` (ẩn `PLO_CATEGORY`/`COURSE_TYPE`), bắt buộc chọn `courseId` trước khi truy vấn; các chiều `TIME_TERM`, `ASSESSMENT_COMPONENT`, `COURSE_SECTIONS`, `STUDENT` ẩn `programVersionId`, chỉ giữ cấp `CLO`/`ASSESSMENT_CLO`, bắt buộc chọn `courseId` hoặc `sectionIds`; chiều `COURSE_LECTURER` khóa bộ lọc vào chính `currentUser.id`; chiều `STUDENT` nạp danh sách sinh viên từ `EnrollmentService.getEnrollments` thuộc các lớp giảng viên dạy.
   - `PROGRAM_MANAGER`: lọc `programVersionId`, `courseId`, `lecturers` theo Khoa của PM; chặn gọi API phân tích/xuất file khi chưa chọn `programVersionId` hoặc `courseId` kèm hướng dẫn.
   - `ADMIN` & `QA`: giữ nguyên đầy đủ 7 chiều, toàn bộ bộ lọc và xuất CSV/Excel.
6. **Tổng quan (`src/app/mng/dashboard/dashboard.component.ts/.html`):**
   - Với `LECTURER` (only), chỉ truy vấn kết quả tổng hợp cấp `CLO` thay vì gọi `PI`/`PLO` gây `403`.
7. **Unit tests:**
   - Cập nhật và bổ sung kiểm thử trong `auth.service.spec.ts`, `calculation.service.spec.ts`, `report.service.spec.ts`, `analytics.service.spec.ts`, `calculations-page.component.spec.ts`, `reports-page.component.spec.ts`, `analytics-page.component.spec.ts`, `dashboard.component.spec.ts` và thêm mới `trace-modal.component.spec.ts`.

### 3. Kết quả kiểm chứng
- **ESLint (`npm run lint`):** `All files pass linting.` (0 lỗi, 0 warning mới).
- **Targeted unit tests (`npx ng test --no-watch` cho 9 file spec đã sửa/thêm ở đợt 1):** 9/9 file passed, 79/79 tests passed; sau khi bổ sung lọc Học phần/Lớp theo lượt tính trong Báo cáo: chạy `reports-page.component.spec.ts` & `analytics-page.component.spec.ts` -> **2/2 file passed, 32/32 tests passed**.
- **Full unit test (`npx ng test --no-watch` trước khi sửa 1 assertion ở `trace-modal.component.spec.ts`):** 113/115 file passed (1196 tests); chỉ `login.component.spec.ts` lỗi do thay đổi cục bộ có sẵn từ trước ở `src/environments/environment.ts` (`googleClientId` khác rỗng).
- **Production Build (`npm run build`):** `ng build --configuration production` thành công tại `dist/` (0 lỗi; giữ nguyên 2 cảnh báo budget sẵn có của initial bundle 2.06 MB / 2.00 MB và `list-faculties.component.css` 4.20 kB / 4.00 kB).

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** commit trên nhánh `feat/scope-auth-and-score-overwrite` (xem `git log`)

---

## Phiên #40: Gỡ bỏ hoàn toàn loại báo cáo `DATA_COMPLETENESS` khỏi `LMS-UI`

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-11-29
- **Người thực hiện (`git config user.name`):** `minhat5`
- **Sinh viên yêu cầu:** Đồng bộ theo Backend (`LMS-API`) đã gỡ bỏ hoàn toàn loại báo cáo `DATA_COMPLETENESS`: xóa `DATA_COMPLETENESS` khỏi model, constant, form sinh báo cáo, bộ lọc danh sách, trang chi tiết báo cáo và kiểm thử, chỉ giữ 3 loại `SECTION_CLO`, `COURSE_PI`, `PROGRAM_PLO` (`LECTURER` thuần túy chỉ còn duy nhất `SECTION_CLO`).
- **Công cụ / mô hình:** Antigravity (Gemini). Không thêm package.
- **Nhánh:** `feat/scope-auth-and-score-overwrite`

### 2. Các hạng mục đã thực hiện
1. **Models & Constants:**
   - `src/app/core/models/measurement/measurement.model.ts`: Xóa `'DATA_COMPLETENESS'` khỏi `ReportType` (chỉ giữ `'SECTION_CLO' | 'COURSE_PI' | 'PROGRAM_PLO'`) và xóa các trường chỉ dùng riêng cho `DATA_COMPLETENESS` (`totalRecords`, `computedRecords`, `insufficientRecords`, `missingEntries`) khỏi `ReportResponse['summary']`.
   - `src/app/core/constants/analytics-display.constant.ts`: Xóa `DATA_COMPLETENESS` khỏi `REPORT_TYPE_LABEL`.
2. **Màn hình Báo cáo (`src/app/mng/reports/reports-page.component.ts/.html`):**
   - Form sinh báo cáo: `availableReportTypes` chỉ còn `['SECTION_CLO']` với `LECTURER` thuần túy (cố định chọn sẵn `SECTION_CLO`, `[disabled]="isLecturerOnly"`, bắt buộc `sectionId`) và `['SECTION_CLO', 'COURSE_PI', 'PROGRAM_PLO']` với `ADMIN`/`QA`/`PROGRAM_MANAGER`.
   - Bộ lọc danh sách báo cáo: ẩn thanh lọc (`#rep-list-type`, `#rep-list-pv`) với `LECTURER` thuần túy; chỉ hiển thị 3 loại còn lại với các vai trò khác.
   - Trang chi tiết báo cáo: xóa toàn bộ nhánh `@if (rep.type === 'DATA_COMPLETENESS')`, bảng `missingEntries`, và các helper/modal truy vết gắn với bảng đó khỏi `ReportsPageComponent` (`TraceModalComponent` vẫn giữ nguyên cho `CalculationsPageComponent`); giữ nguyên khối cảnh báo `limitations` và bảng `#itemsTable` kèm cột **Độ đầy đủ** (`dataCompleteness`).
3. **Unit tests (`src/app/mng/reports/reports-page.component.spec.ts`):**
   - Cập nhật test cho `ADMIN`/`QA`/`PM` (3 loại báo cáo + bảng `items` hiển thị `insufficientData`, `passRate`, `passRateOfEnrolled`, `dataCompleteness`, `limitations`) và `LECTURER` thuần túy (chỉ còn duy nhất `SECTION_CLO`, ẩn bộ lọc danh sách, chặn chuyển loại sang `COURSE_PI`/`PROGRAM_PLO`, bắt buộc `sectionId`).

### 3. Kết quả kiểm chứng
- **Quét repo (`src/`, `e2e/`, `doc/`):** 0 tham chiếu còn sót tới `DATA_COMPLETENESS`, `missingEntries`, `totalRecords`, `computedRecords`, `insufficientRecords` trong mã nguồn/giao diện/tài liệu.
- **ESLint (`npm run lint`):** `All files pass linting.` (0 lỗi, 0 warning mới).
- **Targeted unit tests (`reports-page.component.spec.ts`, `report.service.spec.ts`, `calculations-page.component.spec.ts`, `trace-modal.component.spec.ts`, `analytics-page.component.spec.ts`):** **5/5 file passed, 48/48 tests passed**.
- **Production Build (`npm run build`):** `ng build --configuration production` thành công tại `dist/` (0 lỗi; giữ nguyên 2 cảnh báo budget sẵn có: initial bundle `2.06 MB / 2.00 MB` và `list-faculties.component.css` `4.20 kB / 4.00 kB`).

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** commit trên nhánh `feat/scope-auth-and-score-overwrite` (xem `git log`)

---

## Phiên #41: Lọc Học phần, Học kỳ, Lớp học phần, CTĐT và Sinh viên theo Lần tính ở Phân tích đa chiều

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-11-29
- **Người thực hiện (`git config user.name`):** `minhat5`
- **Sinh viên yêu cầu:** Cập nhật trang **Phân tích đa chiều** (`/mng/analytics`) để khi chọn **Lần tính** thì các dropdown **Phiên bản CTĐT**, **Học phần**, **Học kỳ**, **Lớp học phần** và danh sách **Sinh viên** (giảng viên) tự động lọc theo lần tính đã chọn.
- **Công cụ / mô hình:** Antigravity (Gemini). Không thêm package.
- **Nhánh:** `feat/scope-auth-and-score-overwrite`

### 2. Các hạng mục đã thực hiện
1. **Helper dùng chung (`src/app/core/services/course/program-course-select.util.ts`):**
   - Bổ sung `extractTermsFromSections(sections, search)` để rút trích danh sách học kỳ duy nhất từ các lớp học phần nằm trong lượt tính.
2. **Phân tích đa chiều (`src/app/mng/analytics/analytics-page.component.ts/.html`):**
   - Thêm `selectedRun` (`computed`) và `onRunIdChange(runId)`: tự đối soát và loại bỏ giá trị `sectionIds`, `courseId`, `termIds`, `programVersionId` không còn thuộc lần tính mới chọn, đồng thời làm mới lazy-load của `pvSelect`, `courseSelect`, `termSelect`, `sectionSelect` và xóa cache sinh viên giảng viên.
   - Lọc `pvSelect`, `courseSelect`, `termSelect`, `sectionSelect` và `onLecturerStudentDropdownOpen` theo `scopeRef.sectionIds`, `scopeRef.courseIds`, `scopeRef.termId` và `programVersionId` của `selectedRun()` (giữ nguyên toàn bộ ràng buộc vai trò `ADMIN`/`QA`, `PROGRAM_MANAGER`, `LECTURER` thuần túy).
   - Đưa ô **Lần tính** (`#f-run`) lên trước **Học phần** / **Học kỳ** / **Lớp học phần**, gắn `(ngModelChange)="onRunIdChange($event)"` và cập nhật placeholder/gợi ý khóa học theo lần tính đang chọn.
3. **Unit tests (`src/app/mng/analytics/analytics-page.component.spec.ts`):**
   - Bổ sung 2 test kiểm chứng `onRunIdChange` lọc `courseSelect`, `termSelect`, `sectionSelect` cho `LECTURER` (và khôi phục khi bỏ chọn) và lọc `pvSelect`/`courseSelect`/`sectionSelect` cho lượt tính `PROGRAM` có `programVersionId`.

### 3. Kết quả kiểm chứng
- **ESLint (`npm run lint`):** `All files pass linting.` (0 lỗi, 0 warning mới).
- **Targeted unit tests (`analytics-page.component.spec.ts`, `reports-page.component.spec.ts`):** **2/2 file passed, 35/35 tests passed**.
- **Production Build (`npm run build`):** `ng build --configuration production` thành công tại `dist/` (0 lỗi; giữ nguyên 2 cảnh báo budget sẵn có: initial bundle `2.06 MB / 2.00 MB` và `list-faculties.component.css` 4.20 kB / 4.00 kB).

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** commit trên nhánh `feat/scope-auth-and-score-overwrite` (xem `git log`)

---

## Phiên #42: Cập nhật luồng nhập / ghi đè điểm (`OVERWRITE`), khóa trạng thái và cảnh báo dữ liệu cũ (`isStale`)

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-11-29
- **Người thực hiện (`git config user.name`):** `minhat5`
- **Sinh viên yêu cầu:** Cập nhật giao diện nhập/sửa điểm trong `LMS-UI` khớp 100% với Backend `LMS-API` (giữ bảng điểm chỉ đọc; sửa điểm qua re-import `OVERWRITE` bắt buộc nhập lý do ≤ 500 ký tự; bỏ `UPDATE_BLANK_ONLY`; kiểm tra khóa theo `CourseSection.status`, `Term.status`, `Assessment.status`, `Syllabus.status`, quyền `LECTURER` phụ trách lớp và **không** chặn theo `Term.startDate`/`Term.endDate`; cập nhật lịch sử lô nhập & cảnh báo `isStale`/`staleReason`).
- **Công cụ / mô hình:** Antigravity (Gemini). Không thêm package.
- **Nhánh:** `feat/scope-auth-and-score-overwrite`

### 2. Các hạng mục đã thực hiện
1. **Model, Constant & Service (`score-import.model.ts`, `assessment-display.constant.ts`, `score-import.service.ts`):**
   - Bổ sung `reason?: string | null` vào `IImportBatch`; thêm `REIMPORT_POLICY_DISPLAY` (`Nhập mới`, `Ghi đè / sửa điểm`, `Chỉ điền ô trống (cũ)` để hiển thị lịch sử cũ).
   - Mở rộng `ScoreImportService.createBatch(..., reason?: string)` chỉ append `reason` vào `FormData` khi chuỗi sau `trim()` không rỗng.
2. **Màn hình nhập / ghi đè điểm (`src/app/mng/assessments/score-import/score-import.component.ts/.html`):**
   - Gỡ bỏ hoàn toàn tùy chọn `UPDATE_BLANK_ONLY` khỏi dropdown chính sách; giữ 2 tùy chọn `REJECT_ON_CONFLICT` và `OVERWRITE`.
   - Khi chọn `OVERWRITE`: hiển thị cảnh báo vàng về nhật ký kiểm toán (`SCORE_UPDATE`) & đánh dấu dữ liệu đo lường cũ, cùng ô `textarea#overwriteReason` bắt buộc khác rỗng và ≤ 500 ký tự kèm bộ đếm ký tự trực tiếp; khóa nút Tải lên & Phân tích khi không hợp lệ.
   - Bổ sung `importBlockReason` (inject `AuthService`, `SectionService`, `TermService`) kiểm tra: chỉ `LECTURER` phụ trách lớp (`section.lecturerIds.includes(userId)`), `Assessment.status` thuộc `LOCKED`/`SCORE_ENTERED`, `Section.status !== 'LOCKED'` (vẫn cho phép `OPEN` và `CLOSED`), `Term.status` không phải `SCORE_LOCKED` hay `CLOSED` (tuyệt đối không xét `startDate`/`endDate`), `Syllabus.status !== 'ARCHIVED'`.
   - Sau `confirmBatch()` thành công ở chế độ `OVERWRITE`, hiển thị thông báo nhắc nhật ký kiểm toán và việc đánh dấu dữ liệu cũ để chạy lại đo lường; đồng thời ưu tiên hiển thị trực tiếp `serverMessage` từ Backend cho các lỗi `400`, `403`, `409`, `422`.
3. **Lịch sử nhập điểm, Bảng điểm & Chi tiết bài đánh giá (`import-batches`, `assessment-scores`, `detail-assessment`):**
   - `ImportBatchesComponent`: thêm cột `Chính sách & Lý do` với `<app-display-chip>` và `reason`; hiển thị chi tiết `Chính sách nhập` + `Lý do ghi đè`; ẩn nút `Nhập điểm mới` và không cho hủy lô nếu không phải `LECTURER`.
   - `AssessmentScoresComponent`: giữ nguyên chế độ chỉ đọc (không sửa điểm inline), bổ sung banner `#readonly-score-guide` hướng dẫn tải CSV mẫu và re-import với `OVERWRITE`; chỉ hiện nút `Import điểm` với `LECTURER`.
   - `DetailAssessmentComponent`: ẩn nút `Import điểm` và `Mở khóa ma trận` khi `!canWrite()`.
4. **Cảnh báo `isStale` & `staleReason` (`calculations-page.component`, `reports-page.component`):**
   - `CalculationsPageComponent`: đổi badge bảng lịch sử thành `Dữ liệu đã cũ` kèm tooltip `r.staleReason` và gắn `<app-stale-warning [isStale]="run.stale" [reason]="run.staleReason" />` trong khung chi tiết lượt tính.
   - `ReportsPageComponent`: gắn badge `Dữ liệu đã cũ` trên bảng báo cáo và `<app-stale-warning [isStale]="rep.summary.isStale" />` trong khung chi tiết báo cáo.
5. **Unit tests:**
   - Cập nhật và bổ sung kiểm thử cho `score-import.service.spec.ts`, `score-import.component.spec.ts`, `import-batches.component.spec.ts`, `assessment-scores.component.spec.ts`, `detail-assessment.component.spec.ts`, `calculations-page.component.spec.ts`, `reports-page.component.spec.ts`.

### 3. Kết quả kiểm chứng
- **ESLint (`npm run lint`):** `All files pass linting.` (0 lỗi, 0 warning mới).
- **Targeted unit tests (`ng test --watch=false` trên 7 tệp spec liên quan):** **7/7 file passed, 75/75 tests passed**.
- **Production Build (`npm run build`):** `ng build --configuration production` thành công tại `dist/` (0 lỗi; giữ nguyên 2 cảnh báo budget sẵn có: initial bundle `2.06 MB / 2.00 MB` và `list-faculties.component.css` `4.20 kB / 4.00 kB`).

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** commit trên nhánh `feat/scope-auth-and-score-overwrite` (xem `git log`)


---

## Phiên #43: Đồng bộ Import chương đề cương (CSV/XLSX) và loại bỏ các trường thứ tự hiển thị (`displayOrder`, `ploDisplayOrder`, `orderIndex`)

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-12-01
- **Người thực hiện (`git config user.name`):** `minhat5`
- **Sinh viên yêu cầu:** Đồng bộ toàn bộ `LMS-UI` theo nhánh backend `feat/chapter-import-and-remove-order-fields`: thay tạo tay từng chương (`POST /syllabi/{id}/chapters`) bằng tải tệp mẫu & import CSV/XLSX (`GET .../chapters/import-template`, `POST .../chapters/import`), cập nhật phân quyền hiển thị chương (`ADMIN` hoặc `PROGRAM_MANAGER` trong scope khi đề cương chưa `ARCHIVED`), và gỡ bỏ hoàn toàn `displayOrder` (`Plo`, `Pi`), `ploDisplayOrder` (hướng dẫn import CTĐT), `orderIndex` (`SyllabusChapter`, `AssessmentItem`) kèm cập nhật unit/E2E test và `doc/API-CONTRACT.md`.
- **Công cụ / mô hình:** Antigravity (Gemini 4 Neon High). Không thêm package.
- **Nhánh:** `feat/chapter-import-and-remove-order-fields`

### 2. Các hạng mục đã thực hiện
1. **URL Constant, Models & Service:**
   - `src/app/core/constants/url.constant.ts`: thêm `SYLLABUS_CHAPTERS_IMPORT_TEMPLATE` và `SYLLABUS_CHAPTERS_IMPORT`.
   - `src/app/core/models/course/syllabus.model.ts`: bỏ `orderIndex` khỏi `ISyllabusChapter` và `ISyllabusChapterRequest` (`cloIds?`), bổ sung `ISyllabusChapterImportResponse`.
   - `src/app/core/services/course/syllabus.service.ts`: xóa `createChapter()`, thêm `downloadChaptersImportTemplate(syllabusId, format)` và `importChapters(syllabusId, file)`, giữ `getChapters`, `updateChapter`, `deleteChapter`.
   - `src/app/core/models/program/plo-pi.model.ts`: bỏ `displayOrder` khỏi `IPlo`, `IPloRequest`, `IPi`, `IPiRequest`.
   - `src/app/core/models/assessment/assessment.model.ts`: bỏ `orderIndex` khỏi `IAssessmentItem`.
2. **Import chương đề cương & Chi tiết đề cương:**
   - Tạo `src/app/mng/syllabi/chapter-import-modal/chapter-import-modal.component.ts/.html/.spec.ts`: hỗ trợ tải tệp mẫu `.csv` / `.xlsx` (4 cột `code,title,description,cloCodes`), kiểm tra tệp sớm (chặn `.xls`, tệp rỗng, > 10MB), xem trước dữ liệu bằng `app-import-file-preview`, hiển thị kết quả `totalRows`/`importedCount`/`updatedCount`, danh sách `warnings` và chi tiết lỗi từ API (`message`, `fieldErrors`).
   - Cập nhật `src/app/mng/syllabi/detail-syllabus/detail-syllabus.component.ts/.html`: thay nút/modal "Thêm chương" bằng **"Import chương (CSV / Excel)"**, cập nhật `canManageChapters` cho `ADMIN` và `PROGRAM_MANAGER` (trong scope) khi chưa `ARCHIVED` (giữ `canLockSyllabus` chỉ cho `PROGRAM_MANAGER`), sắp xếp chương theo `code ASC`, bỏ cột/trường `orderIndex` (hiển thị cột `STT`), giữ chức năng sửa (`PUT`) và xóa (`DELETE`).
3. **Loại bỏ `displayOrder` & `orderIndex` tại CTĐT, Trang chủ & Bài đánh giá:**
   - `src/app/mng/curriculum/detail-curriculum-version/detail-curriculum-version.component.ts` & `src/app/main/home/homepage/homepage.component.ts`: chuyển sắp xếp PLO và PI sang `code ASC` (`localeCompare` với `numeric: true`).
   - `src/app/mng/assessments/assessments.util.ts`, `assessment-item-modal.component.ts`, `detail-assessment.component.ts`: xóa hàm `renumber()` và trường `orderIndex`, giữ nguyên thứ tự mảng `items[]`.
4. **Tài liệu & Kiểm thử:**
   - Cập nhật `doc/API-CONTRACT.md` (§6.1, §6.2, §6.3, §6.5).
   - Cập nhật test & helper: `syllabus.service.spec.ts`, `chapter-import-modal.component.spec.ts`, `detail-syllabus.component.spec.ts`, `plo-pi.service.spec.ts`, `detail-curriculum-version.component.spec.ts`, `clo-pi-matrix-table.component.spec.ts`, `homepage.component.spec.ts`, `assessments.util.spec.ts`, `assessment-item-modal.component.spec.ts`, `detail-assessment.component.spec.ts`, `assessment-import-modal.component.spec.ts`, `src/app/testing/e2e/test-helpers.ts`.

### 3. Kết quả kiểm chứng
- **Grep audit (`displayOrder|ploDisplayOrder|orderIndex`, `createChapter`):** 0 kết quả còn sót trong mã nguồn `src/` và `e2e/` (ngoại trừ các test khẳng định payload không chứa `orderIndex`, ghi chú lịch sử trong `doc/API-CONTRACT.md`, và tài liệu kế hoạch cũ trong `doc/plan/`).
- **ESLint (`npm run lint`):** `All files pass linting.` (0 lỗi).
- **Full Unit Tests (`npx ng test --watch=false`):** **116/117 file passed, 1242/1243 tests passed** (toàn bộ test liên quan và toàn bộ `src/app/testing/e2e/tier*.spec.ts` đều pass; 1 ca fail không liên quan ở `src/app/auth/login/login.component.spec.ts` do tệp `src/environments/environment.ts` cục bộ đang có sẵn `googleClientId` khác rỗng).
- **Production Build (`npm run build`):** `ng build --configuration production` thành công tại `dist/` (0 lỗi; giữ nguyên 2 cảnh báo budget sẵn có: initial bundle `2.06 MB / 2.00 MB` và `list-faculties.component.css` `4.20 kB / 4.00 kB`).
- **Playwright E2E (`npm run e2e`):** chưa chạy được trên môi trường cục bộ vì `playwright` chưa có trong `PATH` (`node_modules/.bin/playwright.cmd` không tồn tại).

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** commit trên nhánh `feat/chapter-import-and-remove-order-fields` (xem `git log`)


---

## Phiên #44: Khắc phục lỗi CI `npm audit --audit-level=critical` (`cross-spawn`)

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-12-01
- **Người thực hiện (`git config user.name`):** `minhat5`
- **Sinh viên yêu cầu:** Xử lý cảnh báo bảo mật mức `critical` (`cross-spawn 7.0.0 - 7.0.6`, GHSA-ghv9-86vm-4v8m) khiến bước `npm audit --audit-level=critical` trong CI bị fail.
- **Công cụ / mô hình:** Antigravity (Gemini 4 Neon High). Không thêm package mới, không dùng `--force`.
- **Nhánh:** `feat/chapter-import-and-remove-order-fields`

### 2. Các hạng mục đã thực hiện
- Chạy `npm audit fix` (không `--force`) để cập nhật các phụ thuộc bắc cầu trong `package-lock.json` (giữ nguyên `package.json`), nâng `cross-spawn` từ `7.0.6` lên `7.1.2` và xử lý đồng thời các cảnh báo bắc cầu của `@hono/node-server`, `hono` và một phần `glob`.

### 3. Kết quả kiểm chứng
- **`npm audit --omit=dev --audit-level=high`:** `found 0 vulnerabilities` (mã thoát 0).
- **`npm audit --audit-level=critical`:** mã thoát 0 (0 lỗ hổng `critical`/`high`; chỉ còn 13 cảnh báo mức `moderate` ở phụ thuộc bắc cầu của công cụ dev `glob`/`minimatch` không kích hoạt cờ lỗi CI).
- **ESLint (`npm run lint`):** `All files pass linting.` (0 lỗi).
- **Production Build (`npm run build`):** thành công tại `dist/` (0 lỗi; giữ nguyên 2 cảnh báo budget sẵn có: initial bundle `2.06 MB / 2.00 MB` và `list-faculties.component.css` `4.20 kB / 4.00 kB`).

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** commit trên nhánh `feat/chapter-import-and-remove-order-fields` (xem `git log`)


---

## Phiên #45: Bổ sung bước Import Chương (kèm xem trước) trong luồng Import Đề cương 3 bước

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-12-01
- **Người thực hiện (`git config user.name`):** `minhat5`
- **Sinh viên yêu cầu:** Bổ sung bước import chương (có xem trước trước khi xác nhận) ngay trong quy trình import đề cương tại màn hình Danh sách Đề cương.
- **Công cụ / mô hình:** Antigravity (Gemini 4 Neon High). Không thêm package.
- **Nhánh:** `feat/remove-chapter-edit-delete` (gộp PR cùng Phiên #46)

### 2. Các hạng mục đã thực hiện
1. **Nâng cấp modal Import Đề cương thành 3 bước (`src/app/mng/syllabi/list-syllabi/list-syllabi.component.ts/.html`):**
   - Bước 1 (`Chọn tệp Đề cương`) → Bước 2 (`Xem trước & Xác nhận Đề cương`) → Bước 3 (`Import Chương (Xem trước)`).
   - Sau khi `confirmImportStep()` tạo/cập nhật đề cương thành công, modal tự chuyển sang Bước 3 (giữ nguyên modal mở, lưu `createdSyllabusId`, `createdSyllabusVersion` và danh sách mã CLO của đề cương).
   - Tại Bước 3: hỗ trợ tải tệp mẫu chương `.csv` / `.xlsx`, chọn tệp `.csv`/`.xlsx` (chặn `.xls`, tệp rỗng, > 10MB), xem trước nội dung bảng bằng `<app-import-file-preview>` (bắt buộc cột `code`, `title`), cảnh báo sớm nếu trong phần xem trước có mã CLO chưa thấy trong đề cương vừa import (`unknownPreviewCloCodes`), rồi mới bấm **Xác nhận Import chương** (hoặc **Bỏ qua / Hoàn tất**, **Xem chi tiết đề cương**).
   - Hiển thị kết quả sau import (`totalRows`, `importedCount`, `updatedCount`, `warnings`, danh sách chương đã lưu) và thông báo lỗi chi tiết từ API (`message`, `fieldErrors`).
2. **Đồng bộ nhãn nút (`src/app/mng/syllabi/chapter-import-modal/chapter-import-modal.component.html`):**
   - Đổi nhãn nút xác nhận thành `Xác nhận Import chương`.
3. **Unit tests (`src/app/mng/syllabi/list-syllabi/list-syllabi.component.spec.ts`):**
   - Cập nhật test chuyển bước `1 -> 2 -> 3` và bổ sung test cho Bước 3 (tải mẫu CSV/XLSX, kiểm tra tệp âm tính, phát hiện CLO lạ trong preview, xác nhận import chương thành công, và hiển thị lỗi 422 + `fieldErrors`).

### 3. Kết quả kiểm chứng
- **ESLint (`npm run lint`):** `All files pass linting.` (0 lỗi).
- **Targeted unit tests (`list-syllabi.component.spec.ts`, `chapter-import-modal.component.spec.ts`, `detail-syllabus.component.spec.ts`, `syllabus.service.spec.ts`):** **4/4 file passed, 44/44 tests passed**.
- **Production Build (`npm run build`):** thành công tại `dist/` (0 lỗi; giữ nguyên 2 cảnh báo budget sẵn có: initial bundle `2.06 MB / 2.00 MB` và `list-faculties.component.css` `4.20 kB / 4.00 kB`).

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** commit trên nhánh `feat/remove-chapter-edit-delete` (xem `git log`)


---

## Phiên #46: Gỡ bỏ API sửa (`PUT`) & xóa (`DELETE`) chương đề cương và giao diện liên quan

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-12-01
- **Người thực hiện (`git config user.name`):** `minhat5`
- **Sinh viên yêu cầu:** Đồng bộ `LMS-UI` với backend sau khi gỡ 2 API `PUT /api/v1/syllabi/{syllabusId}/chapters/{chapterId}` và `DELETE /api/v1/syllabi/{syllabusId}/chapters/{chapterId}` (chỉ còn 3 API: `GET .../chapters`, `GET .../chapters/import-template`, `POST .../chapters/import`); đồng thời điều chỉnh tỷ lệ cột bảng chương để cột Tên chương rộng hơn và thu gọn cột CLO được gán.
- **Công cụ / mô hình:** Antigravity (Gemini 4 Neon High). Không thêm package.
- **Nhánh:** `feat/remove-chapter-edit-delete`

### 2. Các hạng mục đã thực hiện
1. **Constants, Model & Service:**
   - `src/app/core/constants/url.constant.ts`: gỡ `SYLLABUS_CHAPTER_DETAIL`.
   - `src/app/core/models/course/syllabus.model.ts`: gỡ `ISyllabusChapterRequest`.
   - `src/app/core/services/course/syllabus.service.ts`: gỡ `updateChapter()` và `deleteChapter()`, giữ nguyên `getChapters()`, `downloadChaptersImportTemplate()` và `importChapters()`.
2. **Giao diện Chi tiết Đề cương (`src/app/mng/syllabi/detail-syllabus/detail-syllabus.component.ts/.html`):**
   - Gỡ bỏ cột `Thao tác` (nút `Sửa`, `Xóa`), modal chỉnh sửa chương, hộp thoại xác nhận xóa chương cùng các state (`isChapterModalVisible`, `editingChapterId`, `chapterCode`, `chapterTitle`, `chapterDescription`, `chapterCloIds`, `chapterFormError`, `isSavingChapter`), hàm (`openEditChapterModal`, `closeChapterModal`, `saveChapter`, `confirmDeleteChapter`) và import không còn dùng (`FormsModule`, `NzSelectModule`).
   - Giữ nguyên bảng danh sách chương (`STT`, `Mã chương`, `Tên chương`, `CLO được gán`), chức năng tải tệp mẫu & import CSV/XLSX và bổ sung ghi chú ngắn rằng import lại cùng mã chương sẽ tự cập nhật nội dung chương đó; đồng thời mở rộng cột `Tên chương` (co giãn tự do kèm mô tả) và thu gọn cột `CLO được gán` (`200px` ở `detail-syllabus`, `w-40` ở kết quả bước 3 `list-syllabi`).
3. **Tài liệu & Unit tests:**
   - Cập nhật `doc/API-CONTRACT.md` (§6.2): chỉ còn 3 API chương (`GET`, `GET .../import-template`, `POST .../import`) và ghi chú đã gỡ `POST`/`PUT`/`DELETE` chương lẻ.
   - Cập nhật `src/app/core/services/course/syllabus.service.spec.ts` và `src/app/mng/syllabi/detail-syllabus/detail-syllabus.component.spec.ts`.

### 3. Kết quả kiểm chứng
- **Grep audit (`updateChapter|deleteChapter|SYLLABUS_CHAPTER_DETAIL|ISyllabusChapterRequest|openEditChapterModal|confirmDeleteChapter|isChapterModalVisible|closeChapterModal|saveChapter`):** 0 kết quả còn sót trong `src/`, `e2e/`, `doc/`.
- **ESLint (`npm run lint`):** `All files pass linting.` (0 lỗi).
- **Targeted unit tests (`syllabus.service.spec.ts`, `detail-syllabus.component.spec.ts`, `chapter-import-modal.component.spec.ts`, `list-syllabi.component.spec.ts`):** **4/4 file passed, 42/42 tests passed**.
- **Full unit tests (`npx ng test --watch=false`):** **116/117 file passed, 1242/1243 tests passed** (toàn bộ test nghiệp vụ & `src/app/testing/e2e/tier*.spec.ts` đều pass; 1 ca fail không liên quan ở `src/app/auth/login/login.component.spec.ts` do `src/environments/environment.ts` cục bộ có sẵn `googleClientId` khác rỗng).
- **Production Build (`npm run build`):** thành công tại `dist/` (0 lỗi; giữ nguyên 2 cảnh báo budget sẵn có: initial bundle `2.06 MB / 2.00 MB` và `list-faculties.component.css` `4.20 kB / 4.00 kB`).
- **Kiểm chứng bổ sung sau chỉnh độ rộng cột bảng chương (`npm run lint` & `detail-syllabus.component.spec.ts` + `list-syllabi.component.spec.ts`):** `All files pass linting.`, **2/2 file passed (26/26 tests passed)**.

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** commit trên nhánh `feat/remove-chapter-edit-delete` (xem `git log`)


---

## Phiên #47: Hiển thị `studentName` trong danh sách ghi danh lớp học phần (`EnrollmentResponse`)

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-12-03
- **Người thực hiện (`git config user.name`):** `minhat5`
- **Sinh viên yêu cầu:** Đồng bộ `LMS-UI` với `LMS-API` sau khi bổ sung `studentName: string | null` vào `EnrollmentResponse` (`GET /api/v1/sections/{sectionId}/enrollments` và `PUT /api/v1/enrollments/{id}/status`).
- **Công cụ / mô hình:** Antigravity (Gemini 4 Neon High). Không thêm package.
- **Nhánh:** `feat/academic-year-terms` (PR về `main`)

### 2. Các hạng mục đã thực hiện
1. **Model & Tài liệu hợp đồng API:**
   - `src/app/core/models/course/section.model.ts`: bổ sung `studentName?: string | null;` vào `IEnrollment` (nhất quán với `IAssessmentScoreItem.studentName`).
   - `doc/API-CONTRACT.md` (§6.4): cập nhật mô tả `GET /sections/{id}/enrollments` (`search` tìm theo `studentCode` và `fullName`), `PUT /enrollments/{id}/status` trả `EnrollmentResponse` và bổ sung `studentName` (`string | null`) vào mô tả `EnrollmentListResponse`.
2. **Giao diện Danh sách ghi danh lớp & Bộ lọc sinh viên của giảng viên:**
   - `src/app/mng/sections/detail-section/detail-section.component.html`: thêm cột **Họ và tên** ngay sau cột **Mã số sinh viên (MSSV)**, fallback hiển thị `-` khi `studentName` là `null` hoặc chuỗi trống; giữ nguyên ô tìm kiếm `Tìm theo MSSV hoặc họ tên…` và cập nhật dòng chú thích dưới bảng.
   - `src/app/mng/sections/detail-section/detail-section.component.ts`: cập nhật `changeEnrollment()` lấy `studentName` từ phản hồi `PUT /enrollments/{id}/status` (fallback sang dữ liệu dòng hiện tại hoặc chỉ `studentCode` khi `null`) để hiển thị trong thông báo toast sau khi rút/ghi danh lại.
   - `src/app/mng/analytics/analytics-page.component.ts/.html`: bổ sung `studentName?: string | null` vào `ILecturerStudentOption` và hiển thị `studentCode - studentName` trong dropdown chọn sinh viên của giảng viên khi có `studentName`.
3. **Unit tests:**
   - `src/app/core/services/course/enrollment.service.spec.ts`: kiểm tra `getEnrollments` và `updateStatus` nhận `studentName` (cả có giá trị và `null`).
   - `src/app/mng/sections/detail-section/detail-section.component.spec.ts`: kiểm tra cột `Họ và tên` ngay sau MSSV, fallback `-` khi `null`/`   `, placeholder tìm kiếm và toast rút/ghi danh lại kèm `studentName` hoặc chỉ MSSV khi `null`.
   - `src/app/mng/analytics/analytics-page.component.spec.ts`: kiểm tra `lecturerStudentOptions` giữ `studentName` và `null`.

### 3. Kết quả kiểm chứng
- **ESLint (`npm run lint`):** `All files pass linting.` (0 lỗi).
- **Targeted unit tests (`enrollment.service.spec.ts`, `detail-section.component.spec.ts`, `analytics-page.component.spec.ts`):** **3/3 file passed, 51/51 tests passed**.
- **Production Build (`npm run build`):** thành công tại `dist/` (0 lỗi; giữ nguyên 2 cảnh báo budget sẵn có: initial bundle `2.06 MB / 2.00 MB` và `list-faculties.component.css` `4.20 kB / 4.00 kB`).

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** commit trên nhánh `refactor/shared-ui-components` (PR về `main`)

---

## Phiên #48: Lập kế hoạch đồng bộ giao diện (`LMS-UI`) theo phân quyền 4 vai trò và luồng Import mới từ Backend

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-12-04
- **Người thực hiện (`git config user.name`):** `minhat5`
- **Sinh viên yêu cầu:** Viết file kế hoạch Markdown chi tiết cho `LMS-UI` để đồng bộ với các thay đổi vừa hoàn tất bên `LMS-API` (chốt nút "Import liên kết CLO-PI" đặt trong Chi tiết Phiên bản CTĐT).
- **Công cụ / mô hình:** Antigravity, Gemini 4 Neon / Claude Sonnet.
- **Nhánh:** `feat/academic-year-terms` (PR về `main`)

### 2. Các hạng mục đã thực hiện
1. Rà soát toàn bộ service, model, constant, route, menu, component và spec trong `LMS-UI` liên quan tới `PROGRAM_MANAGER`, `QA`, `/program-managers`, `program-versions/import`, `syllabi/import` và `clo-pi-links`.
2. Tạo tài liệu kế hoạch `doc/plan/ke-hoach-cap-nhat-phan-quyen-va-import-ui.md` gồm 7 mục: mục tiêu, bảng ánh xạ hiển thị theo 16 nhóm chức năng (`ADMIN`, `DEAN`, `VICE_DEAN`, `LECTURER`), chi tiết Phần A (vai trò, `/managers`, `assignedLecturerIds`, Sinh viên, Audit Logs, Assessment/ImportBatch), Phần B (Import CTĐT `.xlsx` 2 sheet & `.csv` Phương án A), Phần C (bỏ `programVersionId` khi import Đề cương + `CloPiLinksImportModalComponent` đặt trong Tab Ma trận CLO-PI của Chi tiết Phiên bản CTĐT), lộ trình 5 đợt & lệnh kiểm chứng.

### 3. Kết quả kiểm chứng
- Đọc lại toàn bộ `doc/plan/ke-hoach-cap-nhat-phan-quyen-va-import-ui.md` và phần cuối `logsAI/ai-usage-log.md` để kiểm tra tính đầy đủ, nhất quán với mã nguồn `LMS-UI` hiện tại và encoding UTF-8.

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** commit trên nhánh `refactor/shared-ui-components` (PR về `main`)


---

## Phiên #49: Thực thi đồng bộ giao diện (`LMS-UI`) theo phân quyền 4 vai trò và luồng Import mới (Phiên bản CTĐT 2 sheet, Đề cương độc lập & CLO-PI liên khoa)

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-12-04
- **Người thực hiện (`git config user.name`):** `minhat5`
- **Sinh viên yêu cầu:** Code lại giao diện `LMS-UI` theo kế hoạch `doc/plan/ke-hoach-cap-nhat-phan-quyen-va-import-ui.md`.
- **Công cụ / mô hình:** Antigravity. Không cài thêm thư viện ngoài.
- **Nhánh:** `feat/rbac-4-roles-and-import-ui`

### 2. Các hạng mục đã thực hiện
1. **Phần A - Phân quyền 4 vai trò (`ADMIN`, `DEAN`, `VICE_DEAN`, `LECTURER`):**
   - Cập nhật `Role`, `ROLE`, `MNG_ROLE`, `ROLE_TITLE` (`DEAN` / `VICE_DEAN`), badge header (`QT`, `TK`, `PK`, `GV`), quick links dashboard, `AuthService` (`isAdmin`, `isFacultyManager`, `isFacultyManagerScoped`, bỏ `isProgramManager`/`isProgramManagerScoped`), `mng.routes.ts` và tất cả menu `*.menu.ts`.
   - Cập nhật endpoint quản lý nhân sự Khoa sang `/api/v1/faculties/{id}/managers` & `/transfer-manager`, bổ sung chế độ xem chỉ đọc cho `DEAN`/`VICE_DEAN` cùng Khoa và giữ gọi `GET /api/v1/users` chỉ cho `ADMIN`.
   - Bổ sung `assignedLecturerIds` và modal phân công giảng viên biên soạn đề cương tại `ListCoursesComponent` (`PUT /api/v1/courses/{id}/syllabus-lecturers`).
   - Cập nhật `Students` (lọc `facultyId` cho `ADMIN`, chế độ chỉ đọc cho `LECTURER`), `Audit Logs` (thêm `facultyId`, chặn gọi `/api/v1/users` đối với `DEAN`/`VICE_DEAN`), và đồng bộ phân quyền các màn `Programs`, `Curriculum`, `Sections`, `Assessments` (`canLockUnlock`/`canImportScores` chỉ bật cho `ADMIN` và `LECTURER` phụ trách lớp), `Analytics`, `Calculations`, `Reports`.
2. **Phần B - Import Phiên bản CTĐT (`.xlsx` 2 sheet & `.csv`):**
   - Cập nhật UI tải mẫu `.xlsx` (2 sheet `PLOs` & `PIs`) và `.csv` (Phương án A), kèm nhận diện danh sách sheet trong `import-preview.util.ts` và `ImportFilePreviewComponent`.
3. **Phần C - Đề cương độc lập & Import liên kết `CLO-PI` liên khoa:**
   - Bỏ `programVersionId` khỏi `SyllabusService` (`previewImportSyllabusCsv` / `importSyllabusCsv`) và modal Import Đề cương; thêm bộ lọc `programVersionId` trên `DetailSyllabusComponent`.
   - Tạo `CloPiLinksImportModalComponent` (kèm unit test `clo-pi-links-import-modal.component.spec.ts`) và tích hợp nút **"Import liên kết CLO-PI"** duy nhất tại `CloPiMatrixTableComponent` trong `DetailCurriculumVersionComponent`.
4. **Hợp đồng API & Kiểm thử:**
   - Cập nhật `doc/API-CONTRACT.md` và toàn bộ bộ unit tests + harness E2E nội bộ (`src/**/*.spec.ts`, `src/app/testing/e2e/test-helpers.ts`) sang mô hình 4 vai trò và API mới.

### 3. Kết quả kiểm chứng
- **Quét ký hiệu cũ trong `src/` (`.ts`, `.html`):** **0** kết quả khớp cho `PROGRAM_MANAGER`, `isProgramManager`, `isPmScoped`, `isAdminOrQa`, `ROLE.QA`, `program-managers`, `transfer-program-manager`, `CLO_PI_LINK_DETAIL`, v.v.
- **ESLint (`npm run lint`):** `All files pass linting.` (exit code `0`, `0` lỗi).
- **Development Build (`npm run build:dev`):** thành công (exit code `0`).
- **Production Build (`npm run build`):** thành công tại `dist/` (exit code `0`; 2 cảnh báo budget sẵn có: initial bundle `2.06 MB / 2.00 MB`, `list-faculties.component.css` `4.20 kB / 4.00 kB`).
- **Unit & Integration Tests (`npm run test:ci`):** **118/118 test files passed, 1260/1260 tests passed** (100%, 0 failed, 0 skipped); coverage: Statements `91.17%` (`1839/2017`), Branches `82.99%` (`1196/1441`), Functions `91.92%` (`478/520`), Lines `90.99%` (`1648/1811`).
- *(Lưu ý: `package.json` có script `check:tailwind` trỏ tới `scripts/check-tailwind.mjs`, nhưng file này không tồn tại trong repo.)*

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** commit trên nhánh `refactor/shared-ui-components` (PR về `main`)


---

## Phiên #50: Rà soát, chuẩn hóa và tách các UI Component / Utility dùng chung toàn hệ thống (7 giai đoạn)

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-12-07
- **Người thực hiện (`git config user.name`):** `minhat5`
- **Sinh viên yêu cầu:** Kiểm tra toàn bộ giao diện tìm các phần UI/logic lặp lại để tách thành component/utility dùng chung, đồng bộ lại các widget sẵn có, và dọn dẹp 6 thư mục legacy (giữ nguyên `management-footer` và `main-sidebar`).
- **Công cụ / mô hình:** Antigravity. Không cài thêm thư viện ngoài.
- **Nhánh:** `refactor/shared-ui-components`

### 2. Các hạng mục đã thực hiện
1. **Giai đoạn 0-2 - Chuẩn hóa tiện ích core, builder và primitive layout/selector:**
   - Rút gọn và dùng chung các hàm tiện ích import/tải tệp (`fileNameFromDisposition`, `saveBlobAs` trong `src/app/core/services/common/import-file.util.ts`), ánh xạ lỗi đọc dữ liệu (`buildReadError` trong `src/app/core/services/common/api-error.util.ts`), và `clampRatioPercent` (`src/app/core/services/measurement/calculation-run-display.util.ts`).
   - Mở rộng `createListManagerFilter` / `createListManagerNoFilter` xuất thêm `loadError = signal<IUserError | null>(null)` giữ nguyên `hasError`.
   - Chuẩn hóa bộ chọn phân trang (`PaginatedSelectComponent`), `PageHeaderComponent`, `SearchInputComponent`, `StatCardComponent`, `EmptyStateComponent`, và bổ sung `retryTestId` cho `ErrorStateComponent`.
2. **Giai đoạn 3-4 - Tách component nghiệp vụ dùng chung:**
   - **Đo lường & Báo cáo:** Tạo `CalculationRunSelectComponent`, `AggregateResultsTableComponent` (`fromAggregateResultResponse`, `fromReportSummaryRow`), `AttainmentMeterListComponent`, `ExportButtonsComponent`; di chuyển `TraceModalComponent` về `src/app/shared/component-shared/trace-modal/`. Áp dụng tại `analytics-page`, `calculations-page`, `reports-page`, `dashboard`.
   - **Đánh giá (Assessments):** Rút trích `chapterOptionLabel`, tạo `ChapterCoverageBannerComponent`, `AssessmentItemsTableComponent`, `CloWeightStatusChipComponent`, `AssessmentMetadataFieldsComponent` và áp dụng cho `detail-assessment`, `review-assessment`, `assessment-create-modal`, `assessment-import-modal`.
   - **CTĐT & Trang chủ:** Bổ sung map hiển thị dùng chung trong `src/app/core/constants/academic-display.constant.ts`; tạo `CloPiMatrixGridComponent` (`homepage`, `clo-pi-matrix-table`) và `HomeFacultyProgramFilterComponent` (`home-version-selector`, `home-syllabus-selector`).
3. **Giai đoạn 5 - Tách modal lớn, Auth & Layout, sửa lỗi double-modal HTTP 422:**
   - **Khoa đào tạo:** Sửa lỗi hiển thị 2 modal khi xóa/vô hiệu hóa khoa còn CTĐT hoạt động (HTTP 422); tách `FacultyFormModalComponent` và `FacultyPmModalComponent`.
   - **Import wizard 3 bước:** Tạo controller + modal `CurriculumVersionImportModalComponent` và `SyllabusImportModalComponent` (giữ lazy-load cho dropdown học kỳ).
   - **Audit reason modal:** Tạo `AuditReasonModalComponent` và áp dụng tại `detail-section` và `list-courses`.
   - **Auth & Layout:** Tạo `AuthPageShellComponent`, `PasswordInputComponent` (áp dụng cho `login`, `register`, `reset-password`, `change-password`); tạo `BugReportModalComponent` dùng chung cho `main-footer` và `management-footer`; tinh gọn `main-header` và `management-header`.
4. **Giai đoạn 6 - Đồng bộ toàn bộ với shared widgets sẵn có:**
   - Thay các khối báo lỗi đọc dữ liệu tự viết bằng `<app-error-state>` tại 12 màn hình (`homepage`, `list-faculties`, `list-programs`, `list-users`, `detail-users`, `list-courses`, `list-syllabi`, `dashboard`, `list-audit-logs`, `calculations-page`, `reports-page`, `trace-modal`).
   - Chuẩn hóa nhãn trạng thái sang `<app-display-chip>` với `academic-display.constant.ts` (đồng bộ nhãn `USER_STATUS_DISPLAY.LOCKED` -> `'Bị khóa'`), chuyển phân bố Bloom ở `review-assessment` sang `<app-bloom-level-label>`.
   - Chuẩn hóa `<app-action-dock>` (`form-users`, `score-import`), `<app-table-paginate>` (`list-sections`, `list-courses`, `detail-section`, `assessment-scores`, `analytics-page`, `import-batches`, `program-courses-table`), `<app-unofficial-label>` / `<app-report-context-block>` (`calculations-page`, `reports-page`), và `<app-field-error-display>` (`assessment-item-modal`, `list-programs`, `term-modal`, `calculations-page`).
5. **Giai đoạn 7 - Dọn dẹp tài nguyên legacy:**
   - Xóa 6 thư mục legacy 0 tham chiếu ngoài: `src/app/shared/component-shared/tinymce-editor`, `upload-file`, `view-file`, và `src/app/shared/widget/breadcrumb`, `directives`, `pipes` (sau khi gỡ `BreadCrumb` ở `detail-users`, `list-users` và comment thừa ở `file.service.ts`).
   - Giữ lại `src/app/layout/mng/management-footer/` và `src/app/layout/mng/main-sidebar/` theo yêu cầu.
   - Gỡ tài nguyên `tinymce` và `ngx-extended-pdf-viewer/assets` không còn dùng khỏi `angular.json`.

### 3. Kết quả kiểm chứng
- **ESLint (`npm run lint`):** `All files pass linting.` (0 lỗi, 0 cảnh báo).
- **Unit & Integration Tests (`npm run test:ci`):** **149/149 test files passed, 1311/1311 tests passed** (0 failed, 0 skipped; đã bổ sung test kiểm tra runtime DI của `BugReportModalComponent` với `NzModalModule`); coverage: Statements `91.26%` (`1870/2049`), Branches `83.46%` (`1237/1482`), Functions `92%` (`483/525`), Lines `91.1%` (`1679/1843`).
- **E2E Smoke & A11y (`npm run e2e`):** **14/14 passed** (Playwright Chromium + quét tiếp cận `axe`, `0` vi phạm serious/critical; đã khôi phục `NzModalModule` trong `BugReportModalComponent` và sửa `role="img"` cho nút ẩn/hiện mật khẩu trong `PasswordInputComponent`).
- **Production Build (`npm run build`):** `Application bundle generation complete.` (`Initial total: 1.58 MB` / gzip `292.15 kB`, exit code `0`, không còn cảnh báo vượt budget).
- **Development Build (`npm run build:dev`):** `Application bundle generation complete.` (`Initial total: 3.51 MB`, exit code `0`).

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** commit trên nhánh `refactor/shared-ui-components` (PR về `main`)


---

## Phiên #51: Đồng bộ Học kỳ theo Năm học (ADR 0018), lọc `lecturerIds` trên Lớp học phần & phân quyền đa vai trò

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-12-07
- **Người thực hiện (`git config user.name`):** `minhat5`
- **Sinh viên yêu cầu:** Đồng bộ `LMS-UI` theo `LMS-API` nhánh `feat/academic-year-terms` (ADR 0018: tạo năm học tự sinh 3 kỳ, bỏ `startDate`/`endDate`, bộ lọc/chọn phân cấp `Năm học -> Học kỳ`) và lọc `lecturerIds` trên `GET /api/v1/sections` kèm rà soát phân quyền giao diện tài khoản đa vai trò (`ADMIN`/`DEAN`/`VICE_DEAN` kiêm `LECTURER` hoặc đã gỡ role `LECTURER`).
- **Công cụ / mô hình:** Antigravity (Gemini 4 Neon High). Không cài thêm thư viện ngoài.
- **Nhánh:** `feat/academic-year-terms` (PR về `main`)

### 2. Các hạng mục đã thực hiện
1. **Model, URL & Service Học kỳ (ADR 0018):**
   - Cập nhật `src/app/core/constants/url.constant.ts`, `src/app/core/models/course/term.model.ts`, `src/app/core/services/course/term.service.ts` (+ `term.service.spec.ts`): bỏ `startDate`, `endDate`, `POST /terms`, `PUT /terms/{id}`; bổ sung `IAcademicYearCreateRequest`, `IAcademicYearGroup`, `getGroupedTerms()`, `createAcademicYear()`, `deleteAcademicYear()`, và tham số `academicYear` cho `getTerms()`.
2. **Màn hình Quản lý Học kỳ theo Năm học:**
   - Chuyển `src/app/mng/courses/term-modal/term-modal.component.*` sang modal **"Tạo năm học mới"** (chỉ nhập `academicYear` `YYYY-YYYY`, validate năm liên tiếp, preview 3 kỳ `HK1`, `HK2`, `HK3`), bổ sung `term-modal.component.spec.ts`.
   - Cập nhật `src/app/mng/courses/list-courses/list-courses.component.*` (+ `.spec.ts`): hiển thị danh sách nhóm theo từng năm học (mở rộng/thu gọn), đổi trạng thái/xóa từng kỳ, xóa cả năm học kèm hiển thị nguyên văn lỗi `422`.
3. **Widget phân cấp `Năm học -> Học kỳ` dùng chung & tích hợp:**
   - Tạo `src/app/shared/widget/academic-year-term-select/` (`academic-year-term-select.util.ts`, `.component.ts`, `.component.html`, `.component.spec.ts`) hỗ trợ 3 chế độ `filter`, `single`, `multiple` (nạp lazy từ `GET /api/v1/terms/grouped`).
   - Tích hợp vào `section-modal`, `syllabus-import-modal` / `syllabus-import.controller.ts`, `calculations-page`, `analytics-page` (chọn năm học tự chọn toàn bộ `termIds[]`) và `reports-page` (cập nhật đầy đủ các `.spec.ts`).
4. **Lọc `lecturerIds` & `academicYear` trên Lớp học phần:**
   - Mở rộng `SectionService.getSections()` (`section.service.ts` + `.spec.ts`) hỗ trợ `academicYear` và `lecturerIds`.
   - Cập nhật `ListSectionsComponent` (`list-sections.component.*` + `.spec.ts`): thêm bộ lọc `Năm học -> Học kỳ`, chọn giảng viên (`lecturerIds`) và nút lọc nhanh **"Lớp tôi phụ trách"** cho `ADMIN`/`DEAN`/`VICE_DEAN`; giữ ẩn và không gửi `lecturerIds` khác cho `LECTURER` thuần.
5. **Rà soát phân quyền đa vai trò & tài liệu API:**
   - Sửa `DetailAssessmentComponent` (`canWrite` hỗ trợ `DEAN`/`VICE_DEAN` kiêm `LECTURER` dạy liên Khoa; `canLockUnlock` kèm `sectionLoading`), `ReviewAssessmentComponent` (`sectionLoading`), `ImportBatchesComponent` và `AssessmentScoresComponent` (bổ sung kiểm tra `section.lecturerIds.includes(currentUserId)` cho tài khoản kiêm `LECTURER`), bổ sung test đa vai trò ở cả `score-import.component.spec.ts` và `detail-section.component.spec.ts`.
   - Cập nhật mục `§6.4` trong `doc/API-CONTRACT.md`.

### 3. Lỗi/ảo giác AI tự phát hiện và khắc phục trong phiên
- Dùng `Boolean(academicYearErrorMsg())` trong template Angular (`term-modal.component.html`), bị trình biên dịch báo `TS2339` → đã đổi sang `!!academicYearErrorMsg()`.
- Bổ sung `sectionLoading` vào `canLockUnlock` của `DetailAssessmentComponent` và `ReviewAssessmentComponent` khiến các spec cũ vốn không mock `SectionService` bị treo XHR thực ở jsdom (`sectionLoading` giữ `true`) → đã bổ sung mock `SectionService` + `getUserId` trong `detail-assessment.component.spec.ts` và `review-assessment.component.spec.ts`.

### 4. Kết quả kiểm chứng
- **Quét ký hiệu cũ trong `src/`:** **0** kết quả còn sót cho `startDate`, `endDate`, `createTerm(`, `updateTerm(`, `ITermRequest`, `ITermUpdateRequest`.
- **ESLint (`npm run lint`):** `All files pass linting.` (exit code `0`, `0` lỗi, `0` cảnh báo).
- **Development Build (`npm run build:dev`):** `Application bundle generation complete.` (`Initial total: 3.51 MB`, exit code `0`).
- **Production Build (`npm run build`):** `Application bundle generation complete.` (`Initial total: 1.58 MB`, estimated transfer `292.41 kB`, exit code `0`).
- **Unit & Integration Tests (`npm run test:ci`):** **151/151 test files passed, 1334/1334 tests passed** (`0` failed, `0` skipped); coverage: Statements `91.88%` (`1891/2058`), Branches `84.39%` (`1249/1480`), Functions `92.22%` (`486/527`), Lines `91.78%` (`1698/1850`).

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** commit trên nhánh `feat/academic-year-terms` (PR về `main`)


---

## Phiên #52: Đồng bộ UI theo ADR 0021 (PI theo lần học gần nhất) và mẫu import sinh viên mới

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-12-11
- **Người thực hiện (`git config user.name`):** `minhat5`
- **Sinh viên yêu cầu:** Đồng bộ LMS-UI theo backend ADR 0021 (đặc tả `dac-ta-tinh-pi-theo-lan-hoc-gan-nhat-va-the-he-clo.md`, §4.4/§4.6) và theo mẫu import sinh viên mới (`StudentImportHelper.generateTemplateCsv()`: `studentCode,fullName,cohort,facultyCode,programCode,programVersion`). Backend chưa commit; UI không đổi API contract, không thêm thư viện.
- **Công cụ / mô hình:** OpenCode (Muse Spark).
- **Nhánh:** `feat/adr0021-ui-sync` (chưa commit/push theo yêu cầu)

### 2. Các hạng mục đã thực hiện
1. **Trang đo lường (Phần 1):** `calculations-page.component.ts/.html` — thêm cột Đã có đóng góp cho PI/PLO từ `completeness.availableCount/requiredCount` + ratio % thuần hiển thị; `INSUFFICIENT_DATA` hiển thị nhãn + X/Y, không hiển thị 0%; thiếu `completeness` giữ placeholder `-`; chú thích ngắn ADR 0021 dưới bộ lọc Student Results. Không tự tính công thức.
2. **Import sinh viên (Phần 2):** `student.model.ts` thêm `programVersionId?: string | null` (backend hiện chỉ trả ObjectId nội bộ — không hiển thị cột, không hiện ObjectId thô, chờ backend trả `programCode`/`programVersion` dạng mã nghiệp vụ mới bật cột); `list-students.component.html` guideText khớp mẫu mới (cặp `programCode`/`programVersion`, ví dụ `7480201`/`2024.v2`, khai báo cùng nhau hoặc để trống cả hai), không nhắc `programVersionId` thô; lỗi từng dòng giữ nguyên flow `CsvImportModalComponent`.
3. **Spec + tài liệu:** `calculations-page.component.spec.ts` (+3 ca PI), `list-students.component.spec.ts` (help text + giữ `programVersionId` + lỗi dòng nguyên văn), `student.service.spec.ts` (mẫu có cặp chương trình), `doc/API-CONTRACT.md` §6.4a.

### 3. Lỗi/ảo giác AI đã phát hiện và khắc phục trong phiên
- Lint báo 3 lỗi `@typescript-eslint/require-await` ở test mới (async không có await) — bỏ `async` thừa, không dùng `eslint-disable`.
- Assert ban đầu quá rộng trên toàn trang: `40.0%` chứa substring `0%` nên test `not.toContain('0%')` fail giả; thu hẹp assert vào đúng hàng PI + token `0%` riêng biệt (không nới/xóa test).

### 4. Kết quả kiểm chứng
- **ESLint (`npm run lint`):** `All files pass linting.` (0 lỗi, 0 cảnh báo; chỉ còn MODULE_TYPELESS_PACKAGE_JSON có sẵn).
- **Unit tests liên quan (`npx ng test --watch=false` 3 spec):** Test Files 3 passed (3), Tests 31 passed (31).
- **Development Build (`npm run build:dev`):** `Application bundle generation complete.` (Initial total 3.51 MB).

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** chưa commit (nhánh `feat/adr0021-ui-sync`)


---

## Phiên #53: Bỏ trạng thái học kỳ SCORE_LOCKED và đồng bộ điều kiện khóa nhập điểm

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-12-15
- **Người thực hiện (`git config user.name`):** `minhat5`
- **Sinh viên yêu cầu:** Đồng bộ LMS-UI với thay đổi backend bỏ trạng thái `SCORE_LOCKED` của học kỳ (`TermStatus`) và không chặn nhập/sửa điểm theo trạng thái học kỳ.
- **Công cụ / mô hình:** Antigravity
- **Nhánh:** `feat/remove-term-score-locked`

### 2. Các hạng mục đã thực hiện
1. **Model & constant:**
   - `term.model.ts`: `TermStatus` chỉ còn `'OPEN' | 'CLOSED'`; cập nhật chú thích `ITermStatusUpdateRequest.reason` là tùy chọn.
   - `section.model.ts`: dùng `TermStatus | null` cho `ISection.termStatus`, cập nhật chú thích (chỉ chặn mở lớp/ghi danh, không chặn nhập/sửa điểm).
   - `academic-display.constant.ts`: bỏ `SCORE_LOCKED` khỏi `TERM_STATUS_DISPLAY`, cập nhật mô tả `OPEN` và `CLOSED`; giữ nguyên `SECTION_STATUS_DISPLAY.LOCKED` (`Đã khóa sổ điểm`).
2. **Quản lý học kỳ (`list-courses`):**
   - Bỏ option lọc `SCORE_LOCKED` ("Khóa sổ điểm").
   - Đơn giản hóa nút thao tác chuyển đổi trực tiếp `OPEN ↔ CLOSED` ("Đóng học kỳ" / "Mở lại").
   - Gỡ bỏ `AuditReasonModalComponent` và ràng buộc bắt buộc nhập lý do giải trình khi mở lại học kỳ; cập nhật chú thích trong `audit-reason-modal.component.ts`.
3. **Điều kiện khóa nhập điểm & ghi danh:**
   - `score-import.component.ts`: bỏ chặn `termStatus === 'SCORE_LOCKED'` và `termStatus === 'CLOSED'`, chỉ chặn theo `section.status === 'LOCKED'`, `assessment.status` (`LOCKED`/`SCORE_ENTERED`) và phân quyền.
   - `detail-section.component.ts`: bổ sung kiểm tra `termStatus !== 'OPEN'` trong `frozenReason` để đóng băng thao tác danh sách ghi danh khi học kỳ `CLOSED`.
   - Kiểm tra giữ nguyên `RosterImportComponent` và `SectionModalComponent` (`[disableNonOpen]="true"`).
4. **Unit test & tài liệu:**
   - Cập nhật `term.service.spec.ts`, `list-courses.component.spec.ts`, `score-import.component.spec.ts`, `detail-section.component.spec.ts`, `roster-import.component.spec.ts`, `academic-year-term-select.component.spec.ts` và `doc/API-CONTRACT.md`.

### 3. Kết quả kiểm chứng
- **Grep toàn `src/` & `e2e/`:** 0 tham chiếu sót `SCORE_LOCKED`, `TERM_SCORE_LOCKED`, `TERM_CLOSED`; các thông điệp "khóa sổ điểm" còn lại đều thuộc cấp lớp học phần (`LOCKED`).
- **Type-check (`tsc --noEmit`):** `tsconfig.app.json` exit `0`, `tsconfig.spec.json` exit `0`.
- **ESLint (`npm run lint`):** `All files pass linting.`
- **Development Build (`npm run build:dev`):** `Application bundle generation complete.` (`Initial total: 3.51 MB`).
- **Unit tests (6 file spec liên quan, `NODE_OPTIONS=--no-experimental-webstorage`):** **6/6 test files passed, 86/86 tests passed**.

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** commit trên nhánh `feat/remove-term-score-locked` (PR về `main`)


---

## Phiên #54: Cải thiện hiển thị chi tiết Nhật ký thao tác (tiếng Việt & bảng `SCORE_UPDATE`)

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-12-15
- **Người thực hiện (`git config user.name`):** `minhat5`
- **Sinh viên yêu cầu:** Bỏ hiển thị JSON thô ở màn hình Nhật ký thao tác (`audit-logs`), dịch tên trường/enum sang tiếng Việt, và xây dựng giao diện chuyên biệt cho bản ghi `SCORE_UPDATE` theo cấu trúc `before`/`after` mới từ backend (ẩn ObjectId kỹ thuật, tương thích ngược log cũ/rỗng).
- **Công cụ / mô hình:** Antigravity
- **Nhánh:** `feat/audit-log-score-update-view`

### 2. Các hạng mục đã thực hiện
1. **`src/app/mng/audit-logs/list-audit-logs/audit-diff.util.ts`:**
   - Thêm `formatAuditFieldLabel`, `formatAuditValue`, `buildDiff`: dịch tên trường sang tiếng Việt (hỗ trợ key lồng nhau), làm phẳng object tối đa 4 cấp, bỏ ngoặc kép JSON, định dạng boolean/ISO datetime/mảng/Bloom/enum trạng thái theo `entity.collection`.
   - Thêm `parseScoreUpdateDetail` (`IScoreUpdateDetail`, `IScoreUpdateRow`): ghép cặp `before.changes` và `after.changes` ưu tiên theo `scoreId` (fallback theo vị trí), tính `delta` (`up`/`down`/`same`), format `rawScore / maxScore`, ẩn ObjectId kỹ thuật (chỉ đưa `scoreId` vào tooltip), tương thích ngược với log cũ thiếu mã/tên và log rất cũ kiểu `{ value, note }`.
2. **`list-audit-logs.component.ts` & `.html`:**
   - Gỡ bỏ `JsonPipe` và không còn chế độ xem JSON thô.
   - Bản ghi thường: mặc định **Chỉ hiện trường thay đổi** khi có cả `before`/`after` kèm nút chuyển đổi **Hiện tất cả**.
   - Bản ghi `SCORE_UPDATE`: hiển thị khối tóm tắt (Lớp, Bài đánh giá, Tệp nhập, Lý do, các badge thống kê `changedCount` / `overwrittenCount` / `insertedCount`), thông báo rõ khi `changes` rỗng, và bảng so sánh MSSV / Họ tên / Câu hỏi / CLO / Điểm cũ / Điểm mới (tô màu tăng `↑` / giảm `↓`) / Người sửa trước → mới.
3. **`list-audit-logs.component.spec.ts`:**
   - Thêm unit test cho định dạng tiếng Việt/enum/làm phẳng, toggle `showOnlyChanged`, `SCORE_UPDATE` mới (ghép cặp `scoreId`, tăng/giảm, ẩn ObjectId), `SCORE_UPDATE` rỗng (`changedCount = 0`), và `SCORE_UPDATE` cũ chỉ có ObjectId.

### 3. Lỗi đã khắc phục
- `TS1205`: đổi re-export sang `export type { IAuditDiffRow }` do bật `isolatedModules`.
- `@typescript-eslint/prefer-optional-chain`: rút gọn `if (!log || log.action !== 'SCORE_UPDATE')` thành `if (log?.action !== 'SCORE_UPDATE')`.

### 4. Kết quả kiểm chứng
- **Type-check (`tsc --noEmit`):** `tsconfig.app.json` = `0`, `tsconfig.spec.json` = `0`.
- **ESLint:** Pass (`npx eslint` trên 4 file `audit-logs` sau sửa lỗi cuối, exit `0`; lần chạy `npm run lint` trước đó chỉ báo 1 lỗi duy nhất đã sửa).
- **Development Build (`npm run build:dev`):** `Application bundle generation complete.` (`Initial total: 3.51 MB`).
- **Unit test (`list-audit-logs.component.spec.ts`, `NODE_OPTIONS=--no-experimental-webstorage`):** **11/11 passed**.

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** commit trên nhánh `feat/audit-log-score-update-view` (PR về `main`)


---

## Phiên #55: Đồng bộ LMS-UI theo ADR 0024 (tự động tính CLO theo bài kiểm tra khi confirm import điểm, bỏ `ASSESSMENT_CLO` khỏi `CalculationRun`)

### 1. Thông tin phiên làm việc
- **Thời gian:** 2026-12-16
- **Người thực hiện (`git config user.name`):** `minhat5`
- **Sinh viên yêu cầu:** Đồng bộ toàn bộ models, constants, services, màn hình Bài kiểm tra, Đo lường, Dashboard, Truy vết ngược (`TraceModal`), unit tests và `doc/API-CONTRACT.md` theo ADR 0024 của backend (`LMS-API`).
- **Công cụ / mô hình:** Antigravity (Gemini)
- **Nhánh:** `feat/adr-0024-assessment-clo-attainment`

### 2. Các hạng mục đã thực hiện
1. **Models, constants & services:**
   - `src/app/core/models/measurement/measurement.model.ts`: bỏ `'ASSESSMENT_CLO'` khỏi `ResultLevel` (`'CLO' | 'PI' | 'PLO'`); thêm `AggregateScopeType = 'SECTION' | 'COHORT' | 'PROGRAM'` và dùng cho `IAggregateResultResponse.scope.type`; thêm `ResultInputSourceType = 'SCORE' | 'STUDENT_RESULT' | 'ASSESSMENT_CLO_RESULT'`; thêm `IAssessmentCloResultTraceInput`, `IAssessmentCloResultTraceResponse`; bỏ `aggregatesByAssessmentClo` khỏi `IDashboardSummaryResponse`.
   - `src/app/core/models/assessment/assessment.model.ts`: bổ sung `AssessmentCloResultStatus`, `IAssessmentAttainmentByClo`, `IAssessmentAttainmentSummaryResponse`, `IAssessmentCloResultInput`, `IAssessmentCloResultResponse`, `IAssessmentAttainmentPageResponse`, `IAssessmentAttainmentQuery` và trường `attainmentSummary?: IAssessmentAttainmentSummaryResponse | null` trên `IAssessment`.
   - `src/app/core/constants/url.constant.ts`: thêm `ASSESSMENT_ATTAINMENT`, `SECTION_ASSESSMENT_ATTAINMENT`, `TRACE_ASSESSMENT_CLO_RESULT`; cập nhật chú thích F06 sang 3 cấp độ.
   - `src/app/core/constants/analytics-display.constant.ts`: bỏ `'ASSESSMENT_CLO'` khỏi `LECTURER_ALLOWED_LEVELS` và `RESULT_LEVEL_LABEL`; bổ sung `ASSESSMENT_CLO_RESULT: 'Kết quả CLO theo bài'` trong `TRACE_SOURCE_LABEL`.
   - `src/app/core/services/assessment/assessment.service.ts`: thêm `getAttainment()` và `getSectionAssessmentAttainment()` kèm helper `attainmentParams()`.
   - `src/app/core/services/measurement/report.service.ts`: thêm `traceAssessmentCloResult()`.
   - `src/app/core/services/measurement/calculation-run-display.util.ts`: bỏ nhánh `item.level === 'ASSESSMENT_CLO'` và import `ASSESSMENT_TYPE_LABEL` thừa.
2. **Truy vết ngược (`TraceModalComponent`):**
   - `src/app/shared/component-shared/trace-modal/trace-modal.component.ts` & `.html`: thêm input `assessmentCloResultId`, signal `assessmentCloTrace`, method `drillDownAssessmentCloResult()`, hỗ trợ nhánh `sourceType === 'ASSESSMENT_CLO_RESULT'` (từ `CLO` → `GET /api/v1/trace/assessment-clo-results/{id}` → từng câu hỏi gọi `GET /api/v1/trace/scores/{scoreId}`); sửa `nodeStatusChip()` không hiển thị `0%` khi `value` là `null`/`undefined`.
3. **Màn hình Bài kiểm tra & Import điểm:**
   - Tạo mới `src/app/mng/assessments/shared/assessment-attainment-section/assessment-attainment-section.component.ts` & `.html`: hiển thị bảng tóm tắt `attainmentSummary.byClo` (Đạt / Chưa đạt / Thiếu DL, điểm TB %, tỷ lệ đạt %, ngưỡng đạt %, độ phủ dữ liệu %) và bảng chi tiết theo sinh viên có lọc `cloId`, `passed`, tìm kiếm `search` (debounce), phân trang và nút "Truy vết ngược".
   - `src/app/mng/assessments/detail-assessment/detail-assessment.component.ts` & `.html`: thêm dải tóm tắt nhanh `attainmentSummary.byClo` và bọc nội dung bài cấp `SECTION` trong `nz-tabs` gồm tab "Cấu trúc & Trọng số" và "Mức đạt chuẩn đầu ra (CLO)"; đọc query param `tab=attainment`.
   - `src/app/mng/assessments/list-assessments/list-assessments.component.ts` & `.html`: hiển thị chip tóm tắt tỷ lệ đạt CLO nhanh dưới trạng thái của bài cấp `SECTION` khi có `attainmentSummary`.
   - `src/app/mng/assessments/score-import/score-import.component.ts`: sau `confirmBatch` thành công, điều hướng về chi tiết bài kiểm tra kèm `{ queryParams: { tab: 'attainment' } }` để tải lại dữ liệu và mở thẳng tab mức đạt CLO; cập nhật toast.
4. **Màn hình Đo lường & Tài liệu:**
   - `src/app/mng/calculations/calculations-page.component.ts` & `.html`: chỉ giữ 3 cấp `CLO`, `PI`, `PLO` (giảng viên chỉ còn `CLO`), cập nhật nhãn "3 cấp độ".
   - `doc/API-CONTRACT.md`: cập nhật mục 6.5 (confirm batch tự tính attainment) và 6.6 (API `/attainment`, `/trace/assessment-clo-results/{id}`, 3 cấp độ `CLO → PI → PLO`).
5. **Unit tests (Vitest):**
   - Cập nhật: `calculation-run-display.util.spec.ts`, `calculations-page.component.spec.ts`, `dashboard.component.spec.ts`, `score-import.component.spec.ts`, `detail-assessment.component.spec.ts`.
   - Bổ sung: `assessment.service.spec.ts` (`getAttainment`/`getSectionAssessmentAttainment`), `report.service.spec.ts` (`traceAssessmentCloResult`), `trace-modal.component.spec.ts` (nhánh `ASSESSMENT_CLO_RESULT`, mở trực tiếp bằng `assessmentCloResultId`, ca âm 403), và mới `assessment-attainment-section.component.spec.ts` (5 test).

### 3. Lỗi/ảo giác AI đã phát hiện & cách sửa
| Mô tả | Cách phát hiện | Nguyên nhân | Cách sửa |
|---|---|---|---|
| `measurement.model.ts`: `@typescript-eslint/no-redundant-type-constituents` cho `AggregateScopeType \| string` | `npm run lint` | Ghi union rộng thừa `\| string` để phòng hờ | Đổi sang `type: AggregateScopeType` trực tiếp |
| `calculations-page.component.spec.ts` kỳ vọng chuỗi ngữ cảnh cũ `"Giữa kỳ (Giữa kỳ) · ..."` và `assessment-attainment-section.component.spec.ts` kỳ vọng chữ hoa `"Thử lại"` | `ng test` | Quên cập nhật 1 assertion trong test cũ sau khi đổi `level: 'CLO'`, và đoán sai chữ hoa của `toUserError({ status: 500 })` (`"thử lại"`) | Cập nhật đúng 2 assertion và chạy lại 2 file spec pass 16/16 |

### 4. Kết quả kiểm chứng
- **Grep `\bASSESSMENT_CLO\b|aggregatesByAssessmentClo` trong `src/`:** 0 kết quả. (Trong `doc/API-CONTRACT.md` chỉ còn 1 dòng ghi chú rằng đã bỏ `aggregatesByAssessmentClo`.)
- **Type-check (`npx tsc --noEmit`):** `tsconfig.app.json` = `0`, `tsconfig.spec.json` = `0`.
- **ESLint:** `npm run lint` báo đúng 1 lỗi duy nhất ở `measurement.model.ts`, sau khi sửa đã chạy lại `npx eslint src/app/core/models/measurement/measurement.model.ts` pass (exit `0`).
- **Development Build (`npm run build:dev`):** `Application bundle generation complete. [46.160 seconds]` (`Initial total: 3.51 MB`).
- **Unit tests (9 file spec liên quan, `NODE_OPTIONS=--no-experimental-webstorage`):** lần 1 đạt 7/9 files (84/86 tests); sau khi sửa 2 assertion trên đã chạy lại 2 file đỏ đạt **2/2 files (16/16 tests)** → tổng cộng **9/9 file spec liên quan đạt 86/86 tests pass**.

- **Sinh viên đã sửa/rà soát:** _chờ sinh viên rà soát_
- **Commit / PR:** commit trên nhánh `feat/adr-0024-assessment-clo-attainment` (PR về `main`)

---

## Phiên ngày 2026-12-16 — Đồng bộ User/Faculty/Syllabus-Lecturers với backend LMS-API

- **Sinh viên yêu cầu:** `minhat5`
- **Công cụ / mô hình:** Antigravity, Gemini 4 Neon (Medium)
- **Phạm vi:** (1) Quản lý Người dùng: bắt buộc chọn Khoa (`isActive = true`) và gửi `facultyId` khi có vai trò `DEAN`/`VICE_DEAN`/`LECTURER`, ẩn trường chọn Khoa khi chỉ có `ADMIN`, hiển thị lỗi backend `FACULTY_REQUIRED`/`FACULTY_INACTIVE`/`404`, hiển thị Khoa trực thuộc cho cả `LECTURER` trong bảng và cập nhật hướng dẫn import CSV/XLSX; (2) Xóa sạch chức năng phân công/gỡ/điều chuyển cán sự trên màn hình Quản lý Khoa (4 endpoint đã xóa ở backend), giữ CRUD, khóa/mở khóa, import Khoa và cột `programManagerCount`; (3) Lọc giảng viên theo `course.facultyId` khi phân công biên soạn đề cương và hiển thị lỗi `422 LECTURER_FACULTY_MISMATCH` inline (giữ nguyên màn hình lớp học phần không khóa cứng cùng Khoa).
- **Prompt chính (tóm tắt):** "Cập nhật giao diện Angular để đồng bộ với các thay đổi mới nhất từ backend LMS-API (1. Quản lý Người dùng bắt buộc facultyId theo vai trò + hiển thị + hướng dẫn import; 2. Bỏ phân công cán sự trên trang Khoa; 3. Lọc giảng viên theo Khoa khi phân công biên soạn đề cương + xử lý LECTURER_FACULTY_MISMATCH; unit test, lint/test/build, cập nhật ai-usage-log.md)."
- **File AI sinh/sửa/xóa:**
  - Sửa: `src/app/mng/users/users.util.ts`, `src/app/mng/users/users.util.spec.ts`, `src/app/mng/users/form-users/form-users.component.ts`, `src/app/mng/users/form-users/form-users.component.html`, `src/app/mng/users/form-users/form-users.component.spec.ts`, `src/app/mng/users/detail-users/detail-users.component.spec.ts`, `src/app/mng/users/list-users/list-users.component.ts`, `src/app/mng/users/list-users/list-users.component.html`, `src/app/mng/users/list-users/list-users.component.spec.ts`, `src/app/core/constants/url.constant.ts`, `src/app/core/models/faculty/faculty.model.ts`, `src/app/core/services/faculty/faculty.service.ts`, `src/app/core/services/faculty/faculty.service.spec.ts`, `src/app/mng/faculties/list-faculties/list-faculties.component.ts`, `src/app/mng/faculties/list-faculties/list-faculties.component.html`, `src/app/mng/faculties/list-faculties/list-faculties.component.spec.ts`, `src/app/mng/courses/list-courses/list-courses.component.ts`, `src/app/mng/courses/list-courses/list-courses.component.html`, `src/app/mng/courses/list-courses/list-courses.component.spec.ts`, `logsAI/ai-usage-log.md`.
  - Xóa: `src/app/mng/faculties/faculty-pm-modal/` (`faculty-pm-modal.component.ts`, `.html`, `.spec.ts`).
- **Lỗi/ảo giác AI đã phát hiện & cách sửa:**
  1. `form-users.component.ts`: 3 lỗi ESLint (`@typescript-eslint/prefer-optional-chain` và `@typescript-eslint/prefer-nullish-coalescing`) → sửa sang `data?.facultyId === fid` và `raw.facultyId?.trim() ?? undefined`.
  2. `detail-users.component.spec.ts`: thiếu mock `getFaculties` sau khi `FormUsersComponent` chuyển sang nạp danh sách Khoa đang hoạt động → bổ sung mock `getFaculties`.
  3. `list-courses.component.spec.ts`: override `NzModalService` thiếu `create` (`afterOpen`, `afterClose`, `_finishDialogClose`) khi mở modal phân công đề cương trong test → bổ sung mock đầy đủ.
- **Kiểm chứng đã làm:**
  - Quét `src/app` (trừ `src/app/testing/e2e/`): 0 tham chiếu sót tới `FACULTY_MANAGERS`, `FACULTY_MANAGER_DETAIL`, `FACULTY_TRANSFER_MANAGER`, `getFacultyManagers`, `assignFacultyManager`, `removeFacultyManager`, `transferFacultyManager`, `FacultyPmModalComponent`, `faculty-pm-modal`.
  - **Build production (`npm run build`):** thành công, 0 lỗi, 0 cảnh báo (`Initial total: 1.58 MB`).
  - **Lint (`npm run lint`):** lần 1 phát hiện 3 lỗi ESLint ở `form-users.component.ts`; sau khi sửa đã chạy lại `npx eslint src/app/mng/users/form-users/form-users.component.ts` đạt exit `0` (sạch).
  - **Unit test (Vitest, 8 file spec bị ảnh hưởng):** `users.util.spec.ts` (4/4), `faculty.service.spec.ts` (14/14), `faculty-form-modal.component.spec.ts` (1/1), `form-users.component.spec.ts` (pass), `list-users.component.spec.ts` (pass), `list-faculties.component.spec.ts` (9/9), `detail-users.component.spec.ts` (6/6), `list-courses.component.spec.ts` (16/16) — tổng cộng **8/8 file spec liên quan, 84/84 tests pass** (lưu ý: `npm run lint` chưa chạy lại toàn repo lần 2, `npm test` chỉ chạy nhóm 8 file spec bị ảnh hưởng; chưa kiểm chứng trực tiếp với backend `LMS-API` đang sống).
- **Sinh viên đã sửa/rà soát:** _Chờ sinh viên rà soát_
- **Commit:** _chưa commit_


---

## Phiên ngày 2026-12-16 — Cố định cột định danh khi cuộn ngang ở Ma trận CLO × PI và Bảng điểm sinh viên

- **Sinh viên yêu cầu:** `minhat5`
- **Công cụ / mô hình:** Antigravity, Gemini 4 Neon (Medium)
- **Phạm vi:** (1) `CloPiMatrixGridComponent`: chuyển bảng sang `border-separate border-spacing-0`, cố định cột `Chuẩn đầu ra Học phần (CLO)` bên trái bằng `sticky left-0` kèm nền đặc (`bg-slate-100` ở header, `bg-white group-hover:bg-slate-50` ở body) và bóng ngăn cách để không bị trôi mất khi cuộn ngang sang phải; (2) `AssessmentScoresComponent`: cố định 2 cột `MSSV` và `Họ tên` bằng `nzLeft` của `nz-table`, đồng thời tính động `tableScroll` (`Math.max(860, 140 + 180 + matrixColumns.length * 120 + 110)px`) theo số cột câu hỏi.
- **Prompt chính (tóm tắt):** "fix UI ma trận liên kết với bảng điểm sinh viên: phần chuẩn đầu ra hay tên sinh viên kéo sang bên phải nếu dài quá không thấy để so xem thuộc về ai"
- **File AI sinh/sửa:**
  - Sửa: `src/app/shared/component-shared/clo-pi-matrix-grid/clo-pi-matrix-grid.component.html`, `src/app/shared/component-shared/clo-pi-matrix-grid/clo-pi-matrix-grid.component.spec.ts`, `src/app/mng/assessments/assessment-scores/assessment-scores.component.ts`, `src/app/mng/assessments/assessment-scores/assessment-scores.component.html`, `src/app/mng/assessments/assessment-scores/assessment-scores.component.spec.ts`, `logsAI/ai-usage-log.md`.
- **Lỗi/ảo giác AI đã phát hiện & cách sửa:**
  1. `assessment-scores.component.ts`: 3 lỗi ESLint (`@stylistic/member-delimiter-style` và `@stylistic/no-mixed-operators`) → thêm `;` trong kiểu `{ x: string; }` và ngoặc `(...)` quanh phép nhân.
  2. `assessment-scores.component.spec.ts`: `el.querySelector('tbody tr:first-child td')` / `tbody tr:not(.ant-table-measure-row)` bị khớp nhầm hàng đo nội bộ `tr.ant-table-measure-now` của `nz-table` → đổi sang `tbody tr.ant-table-row`.
- **Kiểm chứng đã làm:**
  - **Unit test (Vitest):** `clo-pi-matrix-grid.component.spec.ts` (3/3 pass); `assessment-scores.component.spec.ts` chạy với `NODE_OPTIONS=--localstorage-file=...` trên Node v26.12.1 (8/8 pass).
  - **Lint:** `npx eslint` trên 5 file sửa đều exit `0` (`npm run lint` toàn repo trước đó chỉ báo 3 lỗi stylistic ở `assessment-scores.component.ts` đã sửa).
  - **Build (`npm run build:dev`):** thành công, 0 lỗi (`Output location: D:\Code\Project\LMS-UI\dist`).
- **Sinh viên đã sửa/rà soát:** _Chờ sinh viên rà soát_
- **Commit:** _chưa commit_

---

## Phiên ngày 2026-12-16 — Xử lý đo lường 3 cấp độ không chặn UI quá 5s & hiển thị lý do thất bại

- **Sinh viên yêu cầu:** `minhat5`
- **Công cụ / mô hình:** Antigravity, Gemini 4 Neon (Medium)
- **Phạm vi:** Cập nhật `CalculationsPageComponent` để đồng bộ với mô hình hybrid async (`202 Accepted` sau 5s) của `LMS-API`:
  1. Nếu quá 5s (`TRIGGER_SOFT_WAIT_MS = 5000`) chưa nhận phản hồi hoặc nhận `status = PROCESSING`/`PENDING`, tự nhả trạng thái chờ cứng `running`, hiện banner *"Lượt đo lường đang chạy, vui lòng chờ..."*, và tự động polling `GET /api/v1/calculation-runs/{id}` mỗi 3s (`POLL_INTERVAL_MS = 3000`, tự dọn qua `DestroyRef`).
  2. Bổ sung nút **Làm mới ngay** khi lượt đang chạy nền và không gọi API chi tiết tổng hợp/sinh viên khi lượt chưa `SUCCESS`.
  3. Khi lượt có `status = FAILED` (ngay sau `triggerRun()`, khi polling xong, hoặc trong lịch sử), hiển thị rõ `errorMessage` (hoặc thông báo mặc định an toàn nếu trống) qua toast, cột Trạng thái (kèm tooltip) và khối `AlertBannerComponent` ở chi tiết lượt tính.
- **Prompt chính (tóm tắt):** "đã fix bên backend giờ thực hiện bên này đi nhớ đảm bảo đúng rulebook"
- **File AI sinh/sửa:**
  - Sửa: `src/app/mng/calculations/calculations-page.component.ts`, `src/app/mng/calculations/calculations-page.component.html`, `src/app/mng/calculations/calculations-page.component.spec.ts`, `logsAI/ai-usage-log.md`.
- **Lỗi/ảo giác AI đã phát hiện & cách sửa:**
  1. `calculations-page.component.ts`: ESLint `@typescript-eslint/prefer-nullish-coalescing` tại `getRunErrorMessage` (`trim() || DEFAULT_FAILED_REASON`) → kiểm tra `msg && msg.length > 0 ? msg : DEFAULT_FAILED_REASON`.
- **Kiểm chứng đã làm:**
  - **Unit test (Vitest):** `calculations-page.component.spec.ts` (chạy với `NODE_OPTIONS=--localstorage-file=...` trên Node v26.12.1) — **16/16 pass** (bao gồm 5 ca mới cho `202 PROCESSING` + polling, fallback 5s, `FAILED` kèm `errorMessage`, polling chuyển `PROCESSING -> FAILED`, và fallback khi `errorMessage` rỗng).
  - **Lint:** `npx eslint` trên 3 file sửa đều exit `0`.
  - **Build (`npm run build:dev`):** thành công, 0 lỗi (`Output location: D:\Code\Project\LMS-UI\dist`).
- **Sinh viên đã sửa/rà soát:** _Chờ sinh viên rà soát_
- **Commit:** _chưa commit_

---

## Phiên ngày 2026-12-17 — Đồng bộ phân trang server-side và giới hạn payload cho 4 nhóm API

- **Sinh viên yêu cầu:** `minhat5`
- **Công cụ / mô hình:** Antigravity, Gemini 4 Neon (Medium)
- **Phạm vi:** Cập nhật Frontend (`LMS-UI`) đồng bộ với contract phân trang server-side và giới hạn payload mới của Backend (`LMS-API`) cho 4 nhóm API:
  1. **Dropdown sinh viên theo nhiều lớp (`GET /api/v1/sections/enrollments`):** Cập nhật `EnrollmentService.getEnrollmentsBySections` trả về `IPagedResults<IEnrollmentBatchItem>` kèm `search`, `page`, `size`; chuyển dropdown lọc sinh viên giảng viên ở `AnalyticsPageComponent` sang `createPaginatedSelect` + `<app-paginated-select>` (debounce 300ms, infinite scroll, giữ nhãn đã chọn qua `syncSelected`, cache `resolvedLecturerSectionIds`).
  2. **Nhật ký kiểm toán ghi đè điểm (`GET /api/v1/audit-logs` & `GET /api/v1/audit-logs/{id}/score-diffs`):** Thêm `AUDIT_LOG_SCORE_DIFFS`, `IAuditScoreDiff`, `IAuditScoreDiffFilter`, `AuditLogService.getScoreDiffs`; cập nhật `audit-diff.util.ts` bỏ đọc `before.changes`/`after.changes` và bổ sung `mapAuditScoreDiffToRow`; cập nhật `ListAuditLogsComponent` tải lazy bảng diff điểm có phân trang server-side và bộ lọc `search`, `cloCode`, `itemCode`.
  3. **Ma trận Phân tích đa chiều (`GET /api/v1/reports/analytics`):** Mở khóa phân trang cột (`page`, `size <= 100`, `totalElements`) cho `COURSE_SECTIONS` và `COURSE_LECTURER` ngoài `STUDENT` (`PAGINATED_COLUMN_DIMENSIONS`), reset `columnPage` về `0` khi đổi chiều hoặc thay đổi bộ lọc, giữ nguyên xuất toàn bộ dữ liệu khi export CSV/Excel.
  4. **Cảnh báo cắt ngắn lỗi/cảnh báo cho Import đồng bộ:** Bổ sung `totalErrorCount`, `errorsTruncated`, `totalWarningCount`, `warningsTruncated` vào DTO (`IApiError`, `IUserError`, `ICsvImportResultResponse`, `ICourseImportResultResponse`, `IProgramCourseCsvImportResponse`) và `api-error.util.ts`; hiển thị banner cảnh báo cắt ngắn trên `ImportErrorTableComponent`, `ImportWarningsBoxComponent`, `CsvImportModalComponent`, `CourseImportModalComponent`, `ProgramCoursesImportPanelComponent`, và `RosterImportComponent` (đồng thời sửa bảng lỗi `roster-import` lặp qua `#errTable.data` để phân trang UI 50 dòng hoạt động đúng).
- **Prompt chính (tóm tắt):** "Backend (LMS-API) đã cập nhật phân trang server-side và giới hạn payload cho 4 nhóm API dưới đây. Hãy cập nhật Frontend (LMS-UI — Angular + TypeScript) đồng bộ theo đúng contract mới, tuân thủ rule và kiến trúc hiện tại của dự án..."
- **File AI sinh/sửa:**
  - Sửa: `src/app/core/constants/url.constant.ts`, `src/app/core/models/common/audit-log.model.ts`, `src/app/core/models/common/response-data.model.ts`, `src/app/core/models/common/user-error.model.ts`, `src/app/core/models/course/course.model.ts`, `src/app/core/services/common/api-error.util.ts`, `src/app/core/services/course/enrollment.service.ts`, `src/app/core/services/course/enrollment.service.spec.ts`, `src/app/core/services/user/audit-log.service.ts`, `src/app/core/services/user/audit-log.service.spec.ts`, `src/app/mng/analytics/analytics-page.component.ts`, `src/app/mng/analytics/analytics-page.component.html`, `src/app/mng/analytics/analytics-page.component.spec.ts`, `src/app/mng/audit-logs/list-audit-logs/audit-diff.util.ts`, `src/app/mng/audit-logs/list-audit-logs/list-audit-logs.component.ts`, `src/app/mng/audit-logs/list-audit-logs/list-audit-logs.component.html`, `src/app/mng/audit-logs/list-audit-logs/list-audit-logs.component.spec.ts`, `src/app/mng/courses/course-import-modal/course-import-modal.component.html`, `src/app/mng/curriculum/shared/program-courses-import-panel/program-courses-import-panel.component.html`, `src/app/mng/sections/roster-import/roster-import.component.ts`, `src/app/mng/sections/roster-import/roster-import.component.html`, `src/app/mng/sections/roster-import/roster-import.component.spec.ts`, `src/app/shared/widget/csv-import-modal/csv-import-modal.component.html`, `src/app/shared/widget/import-error-table/import-error-table.component.ts`, `src/app/shared/widget/import-error-table/import-error-table.component.html`, `src/app/shared/widget/import-error-table/import-error-table.component.spec.ts`, `src/app/shared/widget/import-warnings-box/import-warnings-box.component.ts`, `src/app/shared/widget/import-warnings-box/import-warnings-box.component.html`, `src/app/shared/widget/import-warnings-box/import-warnings-box.component.spec.ts`, `logsAI/ai-usage-log.md`.
- **Lỗi/ảo giác AI đã phát hiện & cách sửa:**
  1. `analytics-page.component.ts:887`: còn sót lời gọi `this.studentPage.set(0)` khi đổi tên signal sang `columnPage`, gây lỗi TS2339 và ESLint → đổi thành `this.columnPage.set(0)`.
- **Kiểm chứng đã làm:**
  - **Unit test (Vitest / `npx ng test --no-watch` kèm `NODE_OPTIONS=--localstorage-file=...`):** 7/7 file spec liên quan (**69/69 tests pass**): `enrollment.service.spec.ts` (7), `audit-log.service.spec.ts` (3), `import-warnings-box.component.spec.ts` (2), `import-error-table.component.spec.ts` (2), `roster-import.component.spec.ts` (14), `analytics-page.component.spec.ts` (30), `list-audit-logs.component.spec.ts` (11).
  - **Lint (`npm run lint`):** toàn repo pass (`All files pass linting.`, exit `0`).
  - **Build (`npm run build:dev`):** thành công, 0 lỗi (`Output location: D:\Code\Project\LMS-UI\dist`).
- **Sinh viên đã sửa/rà soát:** _Chờ sinh viên rà soát_
- **Commit:** _chưa commit_

---

## Phiên ngày 2026-12-17 — Tối ưu 4 hạng mục chống đơ/khóa UI thuần Frontend

- **Sinh viên yêu cầu:** `minhat5`
- **Công cụ / mô hình:** Antigravity, Gemini 4 Neon (Medium)
- **Phạm vi:** Thực hiện cả 4 tối ưu chống treo/khóa UI phía Frontend:
  1. **Xem trước tệp Excel/CSV (`import-preview.util.ts`):** Chặn ngưỡng dung lượng `MAX_PREVIEW_FILE_BYTES = 5 MB`, dừng parse chi tiết ô sau `maxPreviewRows + 1` dòng (chỉ đếm nhanh dòng còn lại), giới hạn tối đa `MAX_PREVIEW_COLUMNS = 200` cột (tránh phình `XFD` 16.384 cột) và bỏ spread mảng lớn vào `Math.max(...)`.
  2. **Chống khóa cứng toàn màn hình bởi `ngx-spinner` (`http-context.token.ts`, `auth.interceptor.ts`):** Thêm `SKIP_SPINNER` token và cơ chế ref-counting qua `WeakMap<NgxSpinnerService, number>`; gắn `SKIP_SPINNER: true` cho polling `getCalculationRun(id, { silent: true })` ở `CalculationsPageComponent` và `getEnrollmentsBySections` ở `EnrollmentService`.
  3. **Trang Chủ & Ma trận CLO × PI (`homepage.component.ts`, `clo-pi-matrix-table.component.ts`):** Giới hạn tối đa `MAX_PROGRAM_COURSE_PAGES = 20` và hủy luồng `programCoursesSub` khi đổi phiên bản; chuyển tra cứu ô ma trận từ `.find()` lồng sang `Map` O(1) qua `computed()`.
  4. **Phòng kẹt spinner ở Đăng ký & Đặt lại mật khẩu (`register.component.ts`, `reset-password.component.ts`):** Bọc `finalize(() => { void this.spinner.hide(); })` cho các luồng gọi API.
- **Prompt chính (tóm tắt):** "thực hiện tất cả đi nhớ đảm bảo rulebook"
- **File AI sinh/sửa:**
  - Sửa: `src/app/core/services/common/import-preview.util.ts`, `src/app/core/services/common/import-preview.util.spec.ts`, `src/app/core/interceptors/http-context.token.ts`, `src/app/core/interceptors/auth.interceptor.ts`, `src/app/core/interceptors/auth.interceptor.spec.ts`, `src/app/core/services/measurement/calculation.service.ts`, `src/app/mng/calculations/calculations-page.component.ts`, `src/app/mng/calculations/calculations-page.component.spec.ts`, `src/app/core/services/course/enrollment.service.ts`, `src/app/main/home/homepage/homepage.component.ts`, `src/app/mng/curriculum/detail-curriculum-version/clo-pi-matrix-table/clo-pi-matrix-table.component.ts`, `src/app/auth/register/register.component.ts`, `src/app/auth/reset-password/reset-password.component.ts`, `logsAI/ai-usage-log.md`.
- **Lỗi/ảo giác AI đã phát hiện & cách sửa:**
  1. `calculations-page.component.spec.ts:533`: test cũ assert `getCalculationRun` chỉ nhận 1 tham số `'run-proc'` → cập nhật thành `('run-proc', { silent: true })`.
  2. `register.component.ts` & `reset-password.component.ts`: `this.spinner.hide()` trả về `Promise<unknown>`, gây lỗi ESLint `@typescript-eslint/no-misused-promises` trong `finalize` → bọc `{ void this.spinner.hide(); }`.
- **Kiểm chứng đã làm:**
  - **Unit test (`npx ng test --no-watch` kèm `NODE_OPTIONS=--localstorage-file=...`):** 8/8 file spec liên quan đều pass: `import-preview.util.spec.ts`, `auth.interceptor.spec.ts`, `enrollment.service.spec.ts`, `homepage.component.spec.ts` (13), `clo-pi-matrix-table.component.spec.ts` (4), `register.component.spec.ts` (3), `reset-password.component.spec.ts` (2), và `calculations-page.component.spec.ts` (16/16 pass sau khi cập nhật `{ silent: true }`).
  - **Lint (`npm run lint`):** toàn repo pass (`All files pass linting.`, exit `0`).
  - **Build (`npm run build:dev`):** thành công, 0 lỗi (`Output location: D:\Code\Project\LMS-UI\dist`).
- **Sinh viên đã sửa/rà soát:** _Chờ sinh viên rà soát_
- **Commit:** _chưa commit_

---

## Phiên ngày 2026-12-17 — Vá lỗ hổng phụ thuộc `npm audit` không breaking Angular 21

- **Sinh viên yêu cầu:** `minhat5`
- **Công cụ / mô hình:** Antigravity, Gemini 4 Neon (Medium)
- **Phạm vi:** Vá các lỗ hổng bảo mật trong cây phụ thuộc bằng `overrides` trong `package.json` và `npm audit fix` (không dùng `--force` để giữ nguyên Angular 21):
  - Ghim `vite: ^7.3.8` (vá lỗ hổng `critical` GHSA-p4f5-76q4-ffq7), `semver: ^7.8.6`, `@babel/core.semver: ^6.3.2`, `@babel/helper-compilation-targets.semver: ^6.3.2`.
  - Chạy `npm audit fix` cập nhật các gói dev không breaking (`ws` high, `tar` lên `7.5.24`, `glob` lên bản vá tương thích).
  - Giữ lại các cảnh báo dev-only không có bản vá cùng major (`tar@7.5.24` trong `@angular/cli -> pacote`, `css-what` trong `@angular/build -> beasties`, `minimatch` trong `@angular/cli`).
- **Prompt chính (tóm tắt):** Dán kết quả `npm audit` (21 vulnerabilities: 17 moderate, 2 high, 2 critical) yêu cầu xử lý.
- **File AI sinh/sửa:**
  - Sửa: `package.json`, `package-lock.json`, `logsAI/ai-usage-log.md`.
- **Lỗi/ảo giác AI đã phát hiện & cách sửa:** Không.
- **Kiểm chứng đã làm:**
  - `npm audit --omit=dev --audit-level=high`: `found 0 vulnerabilities` (exit `0`).
  - `npm audit --audit-level=critical`: pass (exit `0`, 0 critical; còn 1 high dev-only ở `tar@7.5.24` và 17 moderate dev-only).
  - `npm run build` (production): thành công, 0 lỗi (`Initial total: 1.58 MB`).
  - `npx ng test --no-watch --include src/app/core/interceptors/auth.interceptor.spec.ts` (kèm `NODE_OPTIONS=--localstorage-file=...`): **14/14 tests pass** trên `vite@7.3.8`.
- **Sinh viên đã sửa/rà soát:** _Chờ sinh viên rà soát_
- **Commit:** _chưa commit_

---

## Phiên ngày 2026-12-21 — Giao diện thông báo thiếu liên kết CLO–PI

- **Sinh viên yêu cầu:** `minhat5` (theo cấu hình Git; chờ xác nhận).
- **Công cụ / mô hình:** Codex / GPT-6.
- **Prompt chính:** Triển khai thông báo thiếu liên kết CLO–PI, đối chiếu backend worktree, phân quyền, lọc, phân trang, đánh dấu đọc và danh sách sinh viên hiện tại; không commit/push.
- **File AI sinh/sửa:** `src/app/core/models/notification/notification.model.ts`, `src/app/core/services/notification/notification.service.ts`, `notification.service.spec.ts`, `src/app/mng/notifications/notifications.component.ts`, `.html`, `.spec.ts`, `src/app/core/constants/url.constant.ts`, `src/app/core/services/auth/auth.service.ts`, `src/app/layout/mng/management-header/management-header.component.ts`, `.html`, `.spec.ts`, `src/app/mng/mng.routes.ts`, `doc/API-CONTRACT.md`, nhật ký này.
- **Lỗi AI tự phát hiện:** Build đầu báo sai kiểu `includes` do vai trò là chuỗi tổng quát; sửa bằng so sánh từng vai trò. Lần test toàn bộ đầu thiếu cấu hình Node localStorage, đã dừng và chạy lại với `NODE_OPTIONS`.
- **Kiểm chứng:** Đã đối chiếu controller, DTO và service trong backend worktree. `npm run build` và `npm run build:dev` thành công; lint các file liên quan thành công. `npm run lint` toàn repo báo hai lỗi định dạng trong `program-version.service.spec.ts` và `list-curriculum-versions.component.ts` đã có thay đổi trước phiên. `npm test -- --no-watch` với `NODE_OPTIONS` cấu hình localStorage: 151 file, 1.409 test đạt; jsdom in cảnh báo điều hướng. Chạy riêng ba file thông báo/header sau khi bổ sung test: 15 test đạt. Môi trường `localhost:8090` trả 401 khi chưa đăng nhập, chưa xác nhận bản backend đang chạy chứa API mới; chưa kiểm thử đầu-cuối hoặc responsive.
- **Sinh viên đã sửa/rà soát:** _Chờ sinh viên rà soát_.
- **Commit:** _chưa commit_; cập nhật mã commit sau khi commit.


---

## Phiên ngày 2026-12-21 — Kiểm thử trình duyệt thông báo CLO–PI

- **Sinh viên yêu cầu:** `minhat5` (theo cấu hình Git; chờ xác nhận).
- **Công cụ / mô hình:** Codex / GPT-6.
- **Prompt chính:** Kiểm thử giao diện thông báo đã triển khai.
- **File AI sinh/sửa:** `e2e/notifications.e2e.ts` và nhật ký này. Test dùng API giả lập và dữ liệu gắn nhãn DỮ LIỆU THỬ NGHIỆM.
- **Kiểm chứng:** `npx playwright test -c e2e/playwright.config.ts e2e/notifications.e2e.ts --workers=1`: 13/13 đạt trong Chromium; bao gồm quyền, lọc, đánh dấu đọc, cả hai loại phân trang, tải/rỗng/lỗi, 403, đổi phiên giữa các tab, ba độ rộng 375/768/1440 và axe mức serious/critical. `npx tsc -p e2e/tsconfig.json --noEmit`: thành công. Endpoint health của API cục bộ trả 200; API docs và hai endpoint thông báo trả 401 khi chưa xác thực, chưa xác định bản backend đang chạy và chưa kiểm thử đầu-cuối với backend thật.
- **Lỗi AI tự phát hiện:** Kiểm tra TypeScript ban đầu phát hiện kiểu dữ liệu fixture quá hẹp khi chuyển trạng thái đọc; dùng interface phản hồi thông báo thực tế và kiểm tra lại thành công. ESLint bỏ qua thư mục e2e theo cấu hình hiện tại, nên không coi lệnh ESLint file này là kiểm tra đạt.
- **Sinh viên đã sửa/rà soát:** _Chờ sinh viên rà soát_.
- **Commit:** _chưa commit_; cập nhật mã commit sau khi commit.

---

## Phiên ngày 2026-12-21 — Cải thiện màu nền thông báo

- **Sinh viên yêu cầu:** `minhat5` (theo cấu hình Git; chờ xác nhận).
- **Công cụ / mô hình:** Codex / GPT-6.
- **Prompt chính:** Sửa các component thông báo có nền trong suốt và khó nhìn, đồng bộ màu với trang khác.
- **File AI sinh/sửa:** `src/app/mng/notifications/notifications.component.html`, `notifications.component.css`, `notifications.component.ts`, `e2e/notifications.e2e.ts`, nhật ký này.
- **Kiểm chứng:** `npm run build` thành công; `npm test -- --no-watch` với cấu hình localStorage cho Node: 151 file, 1.411 test đạt, jsdom in cảnh báo điều hướng. Playwright với máy chủ riêng cổng 4299: 13/13 đạt, gồm kiểm tra nền thực tế, axe và ba độ rộng 375/768/1440; đã xem ảnh desktop và điện thoại với dữ liệu giả. ESLint file component và TypeScript E2E thành công. Lint toàn repo vẫn báo hai lỗi định dạng đã có từ trước trong `program-version.service.spec.ts` và `list-curriculum-versions.component.ts`.
- **Lỗi AI tự phát hiện:** Lần Playwright đầu tái sử dụng máy chủ cũ trong lúc tệp template được thay, gây overlay Vite và hiển thị bản cũ; chạy lại trên máy chủ mới sau khi build, 13/13 đạt.
- **Sinh viên đã sửa/rà soát:** _Chờ sinh viên rà soát_.
- **Commit:** _chưa commit_; cập nhật mã commit sau khi commit.

---

## Phiên ngày 2026-12-21 — Sửa nền danh sách chọn thông báo

- **Sinh viên yêu cầu:** `minhat5` (theo cấu hình Git; chờ xác nhận).
- **Công cụ / mô hình:** Codex / GPT-6.
- **Prompt chính:** Combobox vẫn trong suốt, cần có màu nền.
- **File AI sinh/sửa:** `src/app/mng/notifications/notifications.component.html`, `notifications.component.ts`, `notifications.component.css`, `src/assets/css/admin-ui.css`, `e2e/notifications.e2e.ts`, nhật ký này.
- **Kiểm chứng:** `npm run build` thành công; `npm test -- --no-watch` với localStorage: 151 file, 1.411 test đạt, jsdom in cảnh báo điều hướng. Playwright chạy trên máy chủ cổng 4299: 13/13 đạt, kiểm tra màu nền ô chọn và danh sách đang mở tại 375/768/1440 px, axe và chức năng lọc; đã xem ảnh danh sách đang mở. ESLint component và TypeScript E2E thành công. `npm run lint` toàn repo vẫn báo hai lỗi định dạng sẵn có trong `program-version.service.spec.ts` và `list-curriculum-versions.component.ts`.
- **Lỗi AI tự phát hiện:** Lần trước chỉ kiểm tra nền ô chọn đóng. Khi chuyển sang Ng-Zorro, test ban đầu chọn nhầm vai trò và vùng click; sửa test theo nhãn và vùng điều khiển thực tế, chạy lại thành công.
- **Sinh viên đã sửa/rà soát:** _Chờ sinh viên rà soát_.
- **Commit:** _chưa commit_; cập nhật mã commit sau khi commit.

---

## Phiên ngày 2026-12-21 — Đưa giao diện thông báo lên PR

- **Sinh viên yêu cầu:** `minhat5` (theo cấu hình Git; chờ xác nhận).
- **Công cụ / mô hình:** Codex / GPT-6.
- **Prompt chính:** Push mã và tạo PR về `main`.
- **Phạm vi:** Chỉ stage tính năng thông báo và tài liệu liên quan; giữ ngoài commit các thay đổi CTĐT và đề cương có sẵn.
- **Kiểm chứng:** Kiểm tra trên bản sao nội dung đã stage: `npm run lint` và `npm run build` đạt; `npm test -- --no-watch` với localStorage đạt 151 file, 1.413 test (jsdom có cảnh báo điều hướng và lỗi kết nối); 13/13 test Playwright với API giả lập đạt. Bản sao ban đầu ở ổ C không build được vì đường dẫn font qua junction khác ổ; bản sao cùng ổ D chạy thành công. Backend thật chưa được kiểm thử đầu-cuối.
- **Sinh viên đã sửa/rà soát:** _Chờ sinh viên rà soát_.
- **Commit:** Commit chứa mục này; cập nhật mã commit sau khi tạo.

---

## Phiên ngày 2026-12-22 — vá dependency parse5

- **Sinh viên yêu cầu:** minhat5 (theo cấu hình Git; chờ xác nhận). **Công cụ / mô hình:** Codex / GPT-6.
- **Yêu cầu:** xử lý cảnh báo high GHSA-wp8c-jm64-5g84 trong kiểm tra audit production của PR.
- **Phạm vi:** `package-lock.json` cập nhật dependency gián tiếp `parse5` từ 8.0.1 lên 8.1.1 cùng `entities` theo yêu cầu của gói; không thêm thư viện trực tiếp hoặc đổi major parse5.
- **Kiểm chứng:** `npm audit --omit=dev --audit-level=high` báo 0 lỗ hổng; build production, lint và 21/21 test trong 4 spec liên quan đạt. Test có cảnh báo jsdom về điều hướng; lint có cảnh báo Node về cấu hình module. Không đo coverage. Lệnh cập nhật báo audit toàn bộ còn 20 cảnh báo (17 moderate, 3 high), không thuộc kết quả audit chỉ production.
- **Sinh viên cần rà soát:** thay đổi lockfile và kết quả CI. **Sinh viên đã sửa/rà soát:** chờ sinh viên rà soát. **Commit:** xem commit chứa mục nhật ký này.

---

## Phiên ngày 2026-12-22 — đồng bộ giao diện import và chuẩn bị PR

- **Sinh viên yêu cầu:** minhat5 (theo cấu hình Git; chờ xác nhận). **Công cụ / mô hình:** Codex / GPT-6.
- **Yêu cầu:** chọn Excel/CSV rõ ràng ở import phiên bản CTĐT và bài kiểm tra, sửa lỗi tiếng Việt, kết hợp sửa CLO–PI trong nhánh từ main và tạo PR.
- **Phạm vi:** modal và controller import phiên bản CTĐT; modal import bài kiểm tra; kiểm thử các modal và service CLO–PI; tài liệu API và nhật ký này. Thay đổi CLO–PI được mang từ worktree `fix/clo-pi-import` sang `fix/clo-pi-import-current`.
- **Kiểm chứng:** 4 spec liên quan đạt 21/21, không bỏ qua; lint và build production đạt. Test có cảnh báo jsdom không hỗ trợ điều hướng khi tải mẫu; lint có cảnh báo Node về cấu hình module. Không đo coverage và chưa kiểm thử trình duyệt với backend thật.
- **Lỗi AI đã phát hiện:** nội dung tiếng Việt mới bị thay bằng dấu hỏi do ghi qua đường truyền sai mã hóa; người dùng phát hiện, đã sửa lại UTF-8. Test mới lúc đầu có lỗi cú pháp `of`, trình biên dịch phát hiện và đã sửa; test chạy lại đạt. Lint phát hiện dòng trống thừa cuối khối test, đã xóa. **Commit sửa:** trong commit của thay đổi này.
- **Sinh viên cần rà soát:** nội dung hướng dẫn, dữ liệu import và hành vi với backend thật. **Sinh viên đã sửa/rà soát:** chờ sinh viên rà soát. **Commit:** xem commit chứa mục nhật ký này.

---

## Phiên ngày 2026-12-22 — hoàn thiện tích hợp mẫu CLO–PI

- **Sinh viên yêu cầu:** minhat5 (theo cấu hình Git; chờ xác nhận). **Công cụ / mô hình:** Codex / GPT-6.
- **Yêu cầu:** kiểm tra bản sửa sẵn trên nhánh `fix/clo-pi-import`, hoàn thiện tích hợp backend, thông báo lỗi, kiểm thử, tài liệu và rulebook.
- **Phạm vi:** giữ thay đổi `CloService` và hướng dẫn trong modal có sẵn; bổ sung xử lý lỗi tải mẫu dạng Blob trong `clo-pi-links-import-modal.component.ts`, mở rộng hai file spec và cập nhật `doc/API-CONTRACT.md`.
- **Kiểm chứng:** test hai spec liên quan 15/15 đạt (0 lỗi, 0 bỏ qua; không đo coverage); `npm run lint` và `npm run build` production đạt sau khi sửa lint. Test in cảnh báo jsdom không hỗ trợ điều hướng khi tải tệp; lint in cảnh báo cấu hình module của Node. Chưa kiểm thử trình duyệt với backend thật.
- **Lỗi/ảo giác AI đã phát hiện:** lần lint đầu báo chuyển `FileReader.result` sang chuỗi không an toàn và dùng `statusText` đã deprecated; nguyên nhân là chưa kiểm tra kiểu và sao chép trường HTTP cũ. Đã kiểm tra kiểu chuỗi và bỏ trường deprecated; chạy lại test, lint, build. **Commit sửa:** chưa commit.
- **Sinh viên cần rà soát:** đối chiếu hợp đồng, luồng hiển thị lỗi và hướng dẫn với backend đang triển khai; cập nhật mã commit sau khi commit. **Sinh viên đã sửa/rà soát:** chờ sinh viên rà soát. **Commit:** chưa commit.

---

## Phiên ngày 2026-12-22 — mẫu ánh xạ CLO–PI

- **Sinh viên yêu cầu:** minhat5 (IT). **Công cụ / mô hình:** Codex / GPT-6.
- **Yêu cầu:** truyền phiên bản chương trình khi tải mẫu và hướng dẫn vị trí danh sách PI hợp lệ.
- **Phạm vi:** `CloService`, modal import, kiểm thử tương ứng; thay đổi trong worktree `fix/clo-pi-import`, backend và ADR ở repo LMS-API.
- **Kiểm chứng:** 11 test liên quan, `npm run build:dev` và `npm run lint` thành công; jsdom cảnh báo chức năng điều hướng chưa được triển khai. Chưa kiểm thử trình duyệt với backend thật.
- **Lỗi AI:** dùng `.set` trên object tham số làm build thất bại; đã sửa và chạy lại thành công.
- **Sinh viên đã sửa/rà soát:** chờ sinh viên rà soát. **Commit:** chưa commit.

---

## Phiên ngày 2026-12-21 — Đưa thay đổi CTĐT và đề cương sang PR riêng

- **Sinh viên yêu cầu:** `minhat5` (theo cấu hình Git; chờ xác nhận).
- **Công cụ / mô hình:** Codex / GPT-6.
- **Yêu cầu:** Giữ các thay đổi chưa commit, tạo nhánh và PR riêng, sau đó chuyển workspace về `main`.
- **Phạm vi:** Nhóm thay đổi có sẵn loại bỏ client đổi trạng thái CTĐT/đề cương và mã phê duyệt không còn được gọi; các endpoint backend vẫn tồn tại. AI chuyển thay đổi sang nhánh dựa trên `origin/main`, sửa định dạng `program-version.service.spec.ts` và bổ sung mục nhật ký này; không nhận là tác giả của các thay đổi đã có sẵn.
- **Kiểm chứng:** `npm run lint` và `npm run build` thành công; `npm test -- --no-watch` với localStorage cho Node: 151 file, 1.411 test đạt, jsdom in cảnh báo không hỗ trợ điều hướng. Chưa kiểm thử backend đầu-cuối trong phiên này.
- **Sinh viên đã sửa/rà soát:** _Chờ sinh viên rà soát_.
- **Commit:** Commit chứa mục này; cập nhật mã commit sau khi tạo.


---

## Phiên ngày 2026-12-24 — Cập nhật trang Dashboard quản lý (Khoa/Ngành CTĐT & hiển thị mức đạt dạng bảng)

- **Sinh viên yêu cầu:** `minhat5` (theo `git config user.name`).
- **Công cụ / mô hình:** Antigravity / Gemini Neon (Medium).
- **Yêu cầu:** Đảm bảo tuân thủ rulebook trước khi code; cập nhật trang Tổng quan (`DashboardComponent`) để hiển thị rõ lần tính toán thuộc Khoa nào, Ngành (Chương trình đào tạo) nào; cho phép chọn Khoa và Ngành để lọc hiển thị; đồng thời chuyển toàn bộ hiển thị mức đạt (CLO/PI/PLO) từ dạng thanh biểu đồ sang dạng bảng dữ liệu chi tiết để thấy rõ các số liệu đo được.
- **Phạm vi & file AI sửa:**
  - `src/app/mng/dashboard/dashboard.component.ts`
  - `src/app/mng/dashboard/dashboard.component.html`
  - `src/app/mng/dashboard/dashboard.component.css`
  - `src/app/mng/dashboard/dashboard.component.spec.ts`
  - `logsAI/ai-usage-log.md`
- **Kiểm chứng đã làm:**
  - `npx ng test --no-watch --include=src/app/mng/dashboard/dashboard.component.spec.ts`: 1 file, 13/13 tests pass.
  - `npm run lint`: All files pass linting (0 lỗi, 0 cảnh báo).
  - `npx ng build`: Application bundle generation complete (0 lỗi).
  - **Chưa kiểm chứng:** chạy trực tiếp với backend `LMS-API` đang hoạt động và kiểm tra bằng mắt trên trình duyệt ở 3 độ rộng màn hình.
- **Lỗi / ảo giác AI đã phát hiện trong phiên:**
  - Lượt chạy đầu dùng `provideNoopAnimations()` trong `dashboard.component.spec.ts` làm test fail (`Cannot find package '@angular/animations'`) và vi phạm ESLint `@typescript-eslint/no-deprecated` (dự án Angular 21 không cài `@angular/animations`); đồng thời sinh một số toán tử `||` và ngắt dòng arrow function vi phạm `@typescript-eslint/prefer-nullish-coalescing` và `@stylistic/*`. Đã sửa triệt để và chạy lại test/lint/build đều xanh.
- **Sinh viên đã sửa/rà soát:** _Chờ sinh viên rà soát_.
- **Commit:** `76ef11c` (PR #102, nhánh `feat/dashboard-table-pi-courses-fix-matrix-freeze`).


---

## Phiên ngày 2026-12-24 — Bổ sung hiển thị `courseIds` và `courses` của PI trên trang Chương trình đào tạo

- **Sinh viên yêu cầu:** `minhat5` (theo `git config user.name`).
- **Công cụ / mô hình:** Antigravity / Gemini Neon (Medium).
- **Yêu cầu:** Đồng bộ UI với backend `PiResponse` vừa bổ sung `courseIds` và `courses` (`id`, `code`, `name`) cho API `GET /api/v1/program-versions/{programVersionId}/pis` và `GET /api/v1/program-versions/{programVersionId}/pis/{id}` lên trang chương trình đào tạo.
- **Phạm vi & file AI sửa:**
  - `src/app/core/models/program/plo-pi.model.ts`
  - `src/app/mng/curriculum/detail-curriculum-version/detail-curriculum-version.component.ts`
  - `src/app/mng/curriculum/detail-curriculum-version/detail-curriculum-version.component.html`
  - `src/app/mng/curriculum/detail-curriculum-version/detail-curriculum-version.component.spec.ts`
  - `src/app/main/catalog/catalog-program-versions/catalog-program-versions.component.ts`
  - `src/app/main/catalog/catalog-program-versions/catalog-program-versions.component.html`
  - `src/app/main/catalog/catalog-program-versions/catalog-program-versions.component.spec.ts`
  - `logsAI/ai-usage-log.md`
- **Kiểm chứng đã làm:**
  - Đối chiếu trực tiếp `PiResponse.java` trong `LMS-API`.
  - Unit tests (`plo-pi.service.spec.ts`, `detail-curriculum-version.component.spec.ts`, `catalog-program-versions.component.spec.ts`): 3 files, 12/12 tests pass.
  - `npm run lint`: All files pass linting (sau khi sửa 1 lỗi `@typescript-eslint/no-unnecessary-type-assertion` trên `querySelector<HTMLButtonElement>`).
  - `npx ng build`: Application bundle generation complete (0 lỗi).
  - **Chưa kiểm chứng:** chạy trực tiếp với backend `LMS-API` đang sống trên trình duyệt.
- **Sinh viên đã sửa/rà soát:** _Chờ sinh viên rà soát_.
- **Commit:** `76ef11c` (PR #102, nhánh `feat/dashboard-table-pi-courses-fix-matrix-freeze`).


---

## Phiên ngày 2026-12-24 — Sửa lỗi đơ UI khi bấm vào học phần để chuyển sang Ma trận liên kết CLO × PI

- **Sinh viên yêu cầu:** `minhat5` (theo `git config user.name`).
- **Công cụ / mô hình:** Antigravity / Gemini Neon (Medium).
- **Nguyên nhân lỗi:** `effect()` trong `CloPiMatrixTableComponent` theo dõi `courseOptions()` (phụ thuộc `courseSelect.options()` -> `pinned()`) và gọi vô điều kiện `courseSelect.syncSelected(preferred)` mỗi khi có `initialCourseId`. Trong `createPaginatedSelect`, `syncSelected` luôn gọi `pinned.set(Array.from(known.values()))` tạo mảng tham chiếu mới kể cả khi danh sách không đổi -> kích hoạt `effect()` chạy vòng lặp vô hạn làm treo trình duyệt.
- **Phạm vi & file AI sửa:**
  - `src/app/core/builder/paginated-select.builder.ts` (so sánh `sameItems` trước khi gọi `pinned.set`/`update`)
  - `src/app/core/builder/paginated-select.builder.spec.ts` (regression test `syncSelected` giữ nguyên tham chiếu `options()`)
  - `src/app/mng/curriculum/detail-curriculum-version/clo-pi-matrix-table/clo-pi-matrix-table.component.ts` (chỉ áp dụng `initialCourseId` 1 lần qua `lastAppliedInitialCourseId`)
  - `src/app/mng/curriculum/detail-curriculum-version/clo-pi-matrix-table/clo-pi-matrix-table.component.spec.ts` (regression test không lặp vô hạn và vẫn cho đổi học phần)
  - `logsAI/ai-usage-log.md`
- **Kiểm chứng đã làm:** chạy unit test cho `paginated-select.builder.spec.ts`, `clo-pi-matrix-table.component.spec.ts`, `detail-curriculum-version.component.spec.ts`, `npm run lint` và `npx ng build`.
- **Sinh viên đã sửa/rà soát:** _Chờ sinh viên rà soát_.
- **Commit:** `76ef11c` (PR #102, nhánh `feat/dashboard-table-pi-courses-fix-matrix-freeze`).


---

## Phiên ngày 2026-12-24 — Bổ sung biểu đồ Đạt / Chưa đạt và Phổ điểm trên trang Điểm bài kiểm tra

- **Sinh viên yêu cầu:** `minhat5` (theo `git config user.name`).
- **Công cụ / mô hình:** Antigravity / Gemini Neon (Medium).
- **Yêu cầu:** Nối API backend mới (`GET /api/v1/assessments/{id}/scores/summary` và `GET /api/v1/sections/{sectionId}/assessments/{assessmentId}/scores/summary`) để hiển thị biểu đồ Đạt / Không đạt (kèm mẫu số, tách riêng Thiếu dữ liệu, phân rã theo CLO) và biểu đồ Phổ điểm (5 khoảng tỷ lệ %) trên trang `AssessmentScoresComponent`.
- **Phạm vi & file AI sinh/sửa:**
  - `src/app/core/constants/url.constant.ts`
  - `src/app/core/models/assessment/assessment.model.ts`
  - `src/app/core/services/assessment/assessment.service.ts`
  - `src/app/core/services/assessment/assessment.service.spec.ts`
  - `src/app/mng/assessments/shared/assessment-score-charts/assessment-score-charts.component.ts`
  - `src/app/mng/assessments/shared/assessment-score-charts/assessment-score-charts.component.html`
  - `src/app/mng/assessments/shared/assessment-score-charts/assessment-score-charts.component.spec.ts`
  - `src/app/mng/assessments/assessment-scores/assessment-scores.component.ts`
  - `src/app/mng/assessments/assessment-scores/assessment-scores.component.html`
  - `src/app/mng/assessments/assessment-scores/assessment-scores.component.spec.ts`
  - `logsAI/ai-usage-log.md`
- **Kiểm chứng đã làm:** chạy unit test (`assessment.service.spec.ts`, `assessment-score-charts.component.spec.ts`, `assessment-scores.component.spec.ts`), `npm run lint` và `npx ng build`. Chưa kiểm chứng trực tiếp với backend đang sống trên trình duyệt.
- **Sinh viên đã sửa/rà soát:** _Chờ sinh viên rà soát_.
- **Commit:** _chưa commit_.
