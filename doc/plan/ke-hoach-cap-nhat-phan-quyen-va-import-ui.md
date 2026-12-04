# Kế hoạch cập nhật Giao diện (`LMS-UI`): Phân quyền 4 vai trò, Import CTĐT 2 sheet / Phương án A và Import `CLO–PI` liên khoa

**Ngày lập:** 2026-12-04  
**Phạm vi:** Repository `LMS-UI` (Angular 21 + Ng-Zorro + Tailwind CSS + Vitest + Playwright)  
**Đồng bộ từ Backend (`LMS-API`):**
- Ma trận phân quyền chuẩn: `LMS-API/doc/phan-quyen.md`
- Kế hoạch BE đã triển khai: `LMS-API/doc/ke-hoach-cap-nhat-phan-quyen-va-import.md`
- ADR liên quan: `ADR 0015` (Import `.xlsx` 2 sheet `PLOs`/`PIs` cho CTĐT) và `ADR 0017` (4 vai trò `ADMIN`, `DEAN`, `VICE_DEAN`, `LECTURER` & tách Đề cương khỏi liên kết `CLO–PI` liên khoa)

---

## 1. Mục tiêu

1. **Phần A — Đồng bộ phân quyền 4 vai trò (`ADMIN`, `DEAN`, `VICE_DEAN`, `LECTURER`):** loại bỏ `PROGRAM_MANAGER` và `QA`; đổi đường dẫn quản lý nhân sự Khoa sang `/managers` và `/transfer-manager`; bổ sung UI chỉ định giảng viên biên soạn đề cương (`Course.assignedLecturerIds`); mở trang Sinh viên và Nhật ký kiểm toán cho đúng phạm vi Khoa/Lớp; điều chỉnh cờ ẩn/hiện nút ở toàn bộ 16 nhóm chức năng khớp hoàn toàn với Backend.
2. **Phần B — Import Phiên bản CTĐT:** hỗ trợ tải mẫu và hướng dẫn cho file `.xlsx` 2 sheet (`PLOs`, `PIs`, có fallback 1 sheet) song song với `.csv` Phương án A (kế thừa cột PLO để trống ở dòng sau, báo lỗi 422 nếu lệch).
3. **Phần C — Đề cương độc lập & Import `CLO–PI` liên khoa:** bỏ hoàn toàn `programVersionId` khỏi modal/API import Đề cương (mẫu chỉ còn 4 cột CLO); bổ sung modal Import CSV/XLSX `clo-pi-links` (tệp mẫu điền sẵn toàn bộ `cloCode` tăng dần) đặt tại **Tab "Ma trận CLO–PI" trong Chi tiết Phiên bản CTĐT**.

---

## 2. Bảng ánh xạ hiển thị & phân quyền UI theo 16 nhóm chức năng

> Ghi chú quy ước UI: Ẩn/hiện nút chỉ để cải thiện trải nghiệm người dùng; quyền thật luôn do Backend kiểm tra và trả `403` nếu không hợp lệ. Khi `DEAN` và `VICE_DEAN` có cùng thẩm quyền quản lý học thuật theo Khoa (`facultyId`), cả hai dùng chung helper `isFacultyManager()`.

| # | Nhóm chức năng | Route / Màn hình chính | `ADMIN` | `DEAN` / `VICE_DEAN` | `LECTURER` |
|---|---|---|---|---|---|
| 1 | Xác thực & Tài khoản | `/auth/login`, `/mng/profile` | Toàn bộ | Toàn bộ | Toàn bộ |
| 2 | Quản lý Người dùng | `/mng/users` | Xem, tạo, sửa, khóa/mở, import | Ẩn menu/chặn route | Ẩn menu/chặn route |
| 3 | Quản lý Khoa | `/mng/faculties` | Toàn quyền + gán/gỡ/điều chuyển | Chỉ đọc Khoa; mở modal xem nhân sự **chính Khoa mình** (chỉ đọc) | Chỉ đọc danh sách Khoa |
| 4 | CTĐT, Phiên bản, PLO & PI | `/mng/programs`, `/mng/curriculum` | Đọc + **tạo/sửa CTĐT** (chọn Khoa) + **import/xác nhận/khóa/đổi trạng thái phiên bản** | Đọc + tạo/sửa CTĐT **Khoa mình** + import/xác nhận/khóa/đổi trạng thái **Khoa mình** | Chỉ đọc |
| 5 | Học phần & Khung CTĐT | `/mng/courses`, `/mng/curriculum/versions/:id` | Toàn quyền + **chỉ định GV soạn đề cương** + import khung CTĐT | Quản lý học phần **Khoa mình** + **chỉ định GV soạn đề cương Khoa mình** + import khung CTĐT **Khoa mình** | Chỉ đọc |
| 6 | Đề cương, Chương & `CLO–PI` | `/mng/syllabi`, `/mng/curriculum/versions/:id` (tab Ma trận) | Toàn quyền (import/re-import đề cương, chương, khóa/đổi trạng thái, import `CLO–PI`) | Theo Khoa học phần: import đề cương, chương, khóa/đổi trạng thái; và **Import `CLO–PI`** tại CTĐT **Khoa mình** | Chỉ đọc; được **Import/re-import Đề cương & Chương** nếu nằm trong `course.assignedLecturerIds` (**ẩn nút Khóa/Đổi trạng thái**) |
| 7 | Quản lý Học kỳ | `/mng/courses?tab=terms` | Toàn quyền | Chỉ đọc | Chỉ đọc |
| 8 | Quản lý Sinh viên | `/mng/students` | Toàn quyền (có lọc Khoa & import `facultyCode`) | Xem + lọc + cập nhật trạng thái + import **theo Khoa mình** | **Chỉ đọc** danh sách SV thuộc lớp phụ trách (ẩn checkbox, đổi trạng thái, import) |
| 9 | Lớp học phần | `/mng/sections` | Toàn quyền | Tạo, sửa, đổi GV, đổi trạng thái, import lớp **theo Khoa mình** | Xem lớp mình phụ trách + Kiểm tra độ bám sát CĐX |
| 10 | Ghi danh Sinh viên | `/mng/sections/:id`, `/roster-import` | Toàn quyền | Xem + rút/ghi danh lại + import danh sách lớp **theo Khoa mình** | Xem + rút/ghi danh lại + import **lớp phụ trách** |
| 11 | Bài đánh giá & Điểm | `/mng/assessments/**` | Toàn quyền (kể cả `lock`/`unlock`) | Tạo/sửa/xóa/import bài `SECTION` & khung `TEMPLATE` **Khoa mình**, xem điểm & xuất điểm; **ẩn nút Khóa/Mở khóa ma trận** | `TEMPLATE`: nếu thuộc `assignedLecturerIds`; `SECTION`: nếu dạy lớp (gồm cả **`lock`/`unlock`**) |
| 12 | Nhập điểm theo lô | `/mng/assessments/:id/score-import`, `/import-batches` | Toàn quyền (tải, preview, validate, confirm, rollback) | **Chỉ đọc** lịch sử lô, lỗi từng dòng, xuất điểm | Toàn quyền cho **lớp phụ trách** |
| 13 | Tính toán CĐX 4 cấp độ | `/mng/calculations` | Toàn bộ (`GLOBAL`) | Theo Khoa (`facultyId`) | Theo lớp phụ trách (`SECTION`) |
| 14 | Truy vết ngược | `/mng/reports` (TraceModal) | Toàn bộ | Theo Khoa | Theo lớp |
| 15 | Báo cáo & Phân tích | `/mng/reports`, `/mng/analytics` | Toàn bộ | Theo Khoa | `SECTION_CLO` và các chiều phạm vi lớp |
| 16 | Nhật ký kiểm toán | `/mng/audit-logs` | Toàn bộ (có lọc Khoa & Người dùng) | Tra cứu log **theo Khoa mình** (ẩn filter `/api/v1/users`) | Ẩn menu/chặn route |

---

## 3. Kế hoạch chi tiết Phần A — Phân quyền 4 vai trò & API mới

### A1. Lõi vai trò, `AuthService`, Route, Menu, Header & Dashboard
- **`src/app/core/models/user/user.model.ts` & `src/app/core/models/auth/auth.model.ts`:**
  - Cập nhật `export type Role = 'ADMIN' | 'DEAN' | 'VICE_DEAN' | 'LECTURER';`.
  - Cập nhật chú thích JSDoc trong `auth.model.ts`.
- **`src/app/core/constants/system.constant.ts`:**
  - Cập nhật `ROLE`, `MNG_ROLE` sang `ADMIN`, `DEAN`, `VICE_DEAN`, `LECTURER`.
  - Cập nhật `ROLE_TITLE` (`Trưởng khoa` / `Dean`, `Phó trưởng khoa` / `Vice dean`).
- **`src/app/core/services/auth/auth.service.ts`:**
  - Bổ sung `isAdmin(): boolean`, `isFacultyManager(): boolean` (`DEAN` hoặc `VICE_DEAN`), `isFacultyManagerScoped(): boolean` (`isFacultyManager() && !isAdmin()`).
  - Cập nhật `isGlobalAnalyticsReader()` chỉ trả `isAdmin()` (loại bỏ `QA`).
  - Cập nhật `isLecturerOnly()`, `canAccessProgramScope()`, `getScopedFacultyId()` dựa trên `isAdmin()` và `isFacultyManager()`.
  - Loại bỏ hoặc đánh dấu thay thế hoàn toàn `isProgramManager()` / `isProgramManagerScoped()` trên toàn repo.
- **`src/app/mng/mng.routes.ts` & các file `*.menu.ts`:**
  - `students`: mở từ `[ADMIN]` sang `ALL_MNG_ROLES`.
  - `faculties`: mở từ `[ADMIN]` sang `ALL_MNG_ROLES`.
  - `programs`: `[ADMIN, DEAN, VICE_DEAN]`.
  - `audit-logs`: mở từ `[ADMIN]` sang `[ADMIN, DEAN, VICE_DEAN]`.
  - `analytics`, `calculations`, `courses`, `curriculum`, `reports`, `sections`, `syllabi`: thay `PROGRAM_MANAGER`, `QA` bằng `DEAN`, `VICE_DEAN`.
- **Layout, Dashboard & Users:**
  - `src/app/layout/mng/management-header/management-header.component.ts`: cập nhật ánh xạ hiển thị tên/màu vai trò cho `DEAN` và `VICE_DEAN`.
  - `src/app/mng/dashboard/dashboard.component.ts`: cập nhật `QUICK_LINKS` (bỏ `QA`/`PROGRAM_MANAGER`, thêm `DEAN`/`VICE_DEAN`, mở lối tắt `audit-logs` cho `DEAN`/`VICE_DEAN`).
  - `src/app/mng/users/users.util.ts`, `form-users.component.ts`, `list-users.component.html`: xử lý nhãn vai trò và hiển thị thông tin Khoa cho cả `DEAN` và `VICE_DEAN`.

### A2. Quản lý Khoa (`/managers` & `/transfer-manager`)
- **`src/app/core/constants/url.constant.ts` & `src/app/core/services/faculty/faculty.service.ts`:**
  - Cập nhật endpoint:
    - `FACULTY_MANAGERS: (id: string) => ${environment.serverUrl}api/v1/faculties/${id}/managers`
    - `FACULTY_MANAGER_DETAIL: (facultyId: string, userId: string) => ${environment.serverUrl}api/v1/faculties/${facultyId}/managers/${userId}`
    - `FACULTY_TRANSFER_MANAGER: environment.serverUrl + 'api/v1/faculties/transfer-manager'`
  - Xóa các key `/program-managers` và `/transfer-program-manager` cũ; cập nhật `FacultyService` (`getFacultyManagers`, `assignFacultyManager`, `removeFacultyManager`, `transferFacultyManager`).
- **`src/app/mng/faculties/list-faculties/list-faculties.component.ts` (+ `.html`):**
  - Lọc ứng viên theo `role === 'DEAN' || role === 'VICE_DEAN'`.
  - Hiển thị vai trò (`Trưởng khoa` / `Phó trưởng khoa`) bên cạnh tên nhân sự trong modal.
  - Cho phép `DEAN`/`VICE_DEAN` mở modal **"Xem nhân sự quản lý"** đối với **chính Khoa của mình** ở chế độ chỉ đọc; toàn bộ nút gán/gỡ/điều chuyển và CRUD Khoa vẫn chỉ hiện với `ADMIN`.

### A3. Học phần — Chỉ định Giảng viên biên soạn Đề cương (`assignedLecturerIds`)
- **`src/app/core/models/course/course.model.ts`:**
  - Thêm `assignedLecturerIds?: string[]` vào `ICourse`.
  - Thêm `ICourseSyllabusLecturersRequest { lecturerIds: string[]; }`.
- **`src/app/core/constants/url.constant.ts` & `src/app/core/services/course/course.service.ts`:**
  - Thêm `COURSE_SYLLABUS_LECTURERS: (id: string) => ${environment.serverUrl}api/v1/courses/${id}/syllabus-lecturers`.
  - Thêm `updateSyllabusLecturers(courseId: string, lecturerIds: string[]): Observable<ICourse>`.
- **`src/app/mng/courses/list-courses/list-courses.component.ts` (+ `.html`):**
  - Thay `isProgramManager` bằng `isFacultyManager` (`DEAN` / `VICE_DEAN`); quyền `canManageCourse(course)` cho `ADMIN` hoặc `isFacultyManager` có `facultyId === course.facultyId`.
  - Thêm nút **"Phân công soạn đề cương"** trên từng học phần thuộc phạm vi quản lý → mở modal chọn nhiều giảng viên `ACTIVE` (tải danh sách từ `SectionService.getLecturers()` dùng `GET /api/v1/sections/lecturers`), điền sẵn `course.assignedLecturerIds`, lưu qua `PUT /api/v1/courses/{id}/syllabus-lecturers` và cập nhật lại danh sách học phần.
  - Cập nhật tương ứng `course-modal.component.ts` và `course-import-modal.component.ts`.

### A4. Quản lý Sinh viên (`facultyId` & chế độ chỉ đọc cho `LECTURER`)
- **`src/app/core/models/student/student.model.ts` & `src/app/core/services/student/student.service.ts`:**
  - Bổ sung `facultyId?: string | null` vào `StudentResponse` và `StudentFilter`.
  - Truyền query param `facultyId` trong `getStudents()`.
- **`src/app/mng/students/list-students/list-students.component.ts` (+ `.html`):**
  - Thêm cờ `isAdmin`, `isFacultyManager`, `canWrite = isAdmin || isFacultyManager`.
  - Với `LECTURER`: hiển thị danh sách sinh viên thuộc lớp phụ trách ở chế độ **chỉ đọc** (ẩn checkbox chọn hàng loạt, thanh thao tác đổi trạng thái hàng loạt, cột trạng thái tương tác và hai nút Import SV / Import trạng thái).
  - Với `ADMIN`: bổ sung bộ lọc theo Khoa (`FacultyService.getFaculties`) và cột hiển thị mã/tên Khoa.
  - Trong modal Import Sinh viên: ghi chú thêm cột `facultyCode` (tùy chọn với `ADMIN`, tự gán Khoa hiện tại với `DEAN`/`VICE_DEAN`).

### A5. Nhật ký kiểm toán (`audit-logs`)
- **`src/app/core/models/common/audit-log.model.ts` & `src/app/core/services/user/audit-log.service.ts`:**
  - Thêm `facultyId?: string | null` vào `IAuditLog` và `IAuditLogFilter`.
- **`src/app/mng/audit-logs/list-audit-logs/list-audit-logs.component.ts` (+ `.html`):**
  - **Tránh lỗi `403` cho `DEAN`/`VICE_DEAN`:** `userSelect` chỉ được nạp (`GET /api/v1/users`) và hiển thị khi `authSvc.isAdmin()` là `true`; với `DEAN`/`VICE_DEAN`, ẩn bộ lọc chọn người dùng theo API `/users` và chỉ gọi `/api/v1/audit-logs` (BE tự lọc theo `facultyId`).
  - Với `ADMIN`: bổ sung bộ lọc chọn Khoa (`facultyId`).

### A6. Đồng bộ CTĐT, Lớp học phần, Ghi danh, Bài đánh giá & Nhập điểm
- **CTĐT (`programs` & `curriculum`):**
  - `list-programs.component.ts`: `canManage = isAdmin || isFacultyManager` (`ADMIN` toàn quyền nhưng phải chọn `facultyId` khi tạo mới; `DEAN`/`VICE_DEAN` tạo/sửa CTĐT của Khoa mình).
  - `list-curriculum-versions.component.ts` & `detail-curriculum-version.component.ts`: `canManage = isAdmin || (isFacultyManager && sameFaculty)`.
- **Lớp học phần & Ghi danh (`sections`):**
  - `list-sections.component.ts`: thay `PROGRAM_MANAGER` bằng `DEAN` / `VICE_DEAN` (`isFacultyManagerScoped` lọc học phần/CTĐT theo Khoa).
  - `detail-section.component.ts`: `canManage = isAdmin || (isFacultyManager && sameFaculty)`; `canEditRoster` mở cho `ADMIN`, `DEAN`/`VICE_DEAN` cùng Khoa và `LECTURER` dạy lớp.
- **Bài đánh giá & Nhập điểm (`assessments`):**
  - `list-assessments.component.ts`:
    - `SECTION`: `canCreate` mở cho `ADMIN`, `DEAN`/`VICE_DEAN` cùng Khoa, và `LECTURER` thuộc `section.lecturerIds`.
    - `TEMPLATE`: tải kèm `Course` theo `syllabus.courseId`; `canCreate` mở cho `ADMIN`, `DEAN`/`VICE_DEAN` cùng Khoa, và `LECTURER` thuộc `course.assignedLecturerIds`.
  - `detail-assessment.component.ts`:
    - `canWrite`: `ADMIN`, `DEAN`/`VICE_DEAN` cùng Khoa, `LECTURER` dạy lớp (`SECTION`) hoặc `LECTURER` thuộc `course.assignedLecturerIds` (`SYLLABUS_TEMPLATE`).
    - **Tách riêng `canLockUnlock`:** chỉ `ADMIN` hoặc `LECTURER` phụ trách lớp (`SECTION`) mới thấy nút **Khóa / Mở khóa ma trận** (ẩn với `DEAN`/`VICE_DEAN`).
  - `score-import.component.ts` & `import-batches.component.ts`:
    - Quyền tạo lô, validate, confirm, rollback: `ADMIN` hoặc `LECTURER` phụ trách lớp (cho `ADMIN` thao tác nhập điểm giống `LECTURER` lớp mình); `DEAN`/`VICE_DEAN` xem danh sách lô, lỗi từng dòng và bảng điểm.

---

## 4. Kế hoạch chi tiết Phần B — Import Phiên bản CTĐT (`.xlsx` 2 sheet & `.csv` Phương án A)

- **`src/app/mng/curriculum/list-curriculum-versions/list-curriculum-versions.component.ts` (+ `.html`):**
  - Tại Bước 1 của Modal Import Phiên bản CTĐT:
    - Tách 2 nút tải tệp mẫu rõ ràng:
      1. **Nút chính:** *"Tải mẫu Excel (.xlsx — 2 sheet PLOs & PIs)"* → gọi `versionSvc.downloadImportTemplate('xlsx')`.
      2. **Nút phụ:** *"Tải mẫu CSV (.csv — Phương án A)"* → gọi `versionSvc.downloadImportTemplate('csv')`.
    - Hiển thị hộp hướng dẫn ngắn cấu trúc file:
      - `.xlsx`: gồm 2 sheet `PLOs` (`ploCode, ploName, ploPassThreshold, ploCapabilityLevel, ploCategory`) và `PIs` (`ploCode, piCode, piName, piWeight, piPassThreshold, piCapabilityLevel, courseCodes`); vẫn tương thích file `.xlsx` 1 sheet cũ.
      - `.csv`: 11 cột kiểu Phương án A — các dòng PI sau của cùng `ploCode` **để trống** các cột chi tiết PLO để tự kế thừa; nếu nhập giá trị khác dòng đầu sẽ báo lỗi 422.
  - Kiểm tra `ImportFilePreviewComponent` (`src/app/shared/widget/import-file-preview/*`): đảm bảo khi chọn file `.xlsx` nhiều sheet (2 sheet), preview local không hiểu nhầm là sai cột hoặc lỗi cấu trúc, vì bước xem trước chính thức được xử lý tại Bước 2 qua `POST /api/v1/program-versions/import/preview`.

---

## 5. Kế hoạch chi tiết Phần C — Tách Đề cương & Import `CLO–PI` liên khoa

### C1. Đề cương độc lập & bảo toàn liên kết khi re-import (`syllabi`)
- **`src/app/core/services/course/syllabus.service.ts`:**
  - Sửa `importSyllabusCsv(courseId, version, file, effectiveFromTermId?)` và `previewImportSyllabusCsv(courseId, version, file, effectiveFromTermId?)`: **loại bỏ tham số `programVersionId`**.
- **`src/app/mng/syllabi/list-syllabi/list-syllabi.component.ts` (+ `.html`):**
  - Gỡ bỏ `importProgramVersionId`, `pvSelect` dùng cho modal import đề cương và trường chọn Phiên bản CTĐT ở Bước 1 của modal Import Đề cương.
  - Cập nhật mô tả tệp mẫu chỉ còn **4 cột CLO** (`cloCode, cloDescription, bloomLevel, defaultPassThreshold`), kèm ghi chú bảo toàn/remap `clo_pi_links` cho các CTĐT đang dùng học phần khi re-import (và chặn xóa CLO đang có liên kết PI).
  - Phân quyền:
    - `canEditCourseSyllabus`: `ADMIN`, `DEAN`/`VICE_DEAN` cùng Khoa học phần, hoặc `LECTURER` thuộc `selectedCourse.assignedLecturerIds`.
    - `canLockSyllabus`: chỉ `ADMIN` và `DEAN`/`VICE_DEAN` cùng Khoa (**ẩn với `LECTURER`**).
- **`src/app/mng/syllabi/detail-syllabus/detail-syllabus.component.ts` (+ `.html`):**
  - Tải kèm thông tin `ICourse` từ `CourseService.getCourseById(syl.courseId)` để lấy `facultyId` và `assignedLecturerIds`.
  - `canManageChapters`: `ADMIN`, `DEAN`/`VICE_DEAN` cùng Khoa, hoặc `LECTURER` có `userId` trong `course.assignedLecturerIds` (khi đề cương chưa `ARCHIVED`).
  - `canLockSyllabus`: `ADMIN` hoặc `DEAN`/`VICE_DEAN` cùng Khoa (mở cho `ADMIN`, giữ ẩn với `LECTURER`).
  - Cho phép lọc theo `programVersionId` trên bảng danh sách liên kết `CLO–PI` hiện có của đề cương để xem rõ liên kết theo từng CTĐT.

### C2. Luồng Import `CLO–PI` liên khoa tại Chi tiết Phiên bản CTĐT (`clo-pi-matrix-table`)
- **`src/app/core/constants/url.constant.ts`:**
  - Thêm 3 endpoint mới:
    - `SYLLABUS_CLO_PI_LINKS_IMPORT_TEMPLATE: (syllabusId: string) => ${environment.serverUrl}api/v1/syllabi/${syllabusId}/clo-pi-links/import-template`
    - `SYLLABUS_CLO_PI_LINKS_IMPORT_PREVIEW: (syllabusId: string) => ${environment.serverUrl}api/v1/syllabi/${syllabusId}/clo-pi-links/import/preview`
    - `SYLLABUS_CLO_PI_LINKS_IMPORT: (syllabusId: string) => ${environment.serverUrl}api/v1/syllabi/${syllabusId}/clo-pi-links/import`
  - Xóa `CLO_PI_LINK_DETAIL` (do BE đã bỏ CRUD liên kết tay).
- **`src/app/core/models/course/clo.model.ts` & `src/app/core/services/course/clo.service.ts`:**
  - Thêm `ICloPiLinkImportResponse`: `{ syllabusId, programVersionId, linkCount, preview, warnings, links }`.
  - Cập nhật `getCloPiLinks(syllabusId: string, programVersionId?: string)`.
  - Thêm:
    - `downloadCloPiLinksImportTemplate(syllabusId: string, format: ImportTemplateFormat)`
    - `previewImportCloPiLinks(syllabusId: string, programVersionId: string, file: File)`
    - `importCloPiLinks(syllabusId: string, programVersionId: string, file: File)`
- **Tạo mới `CloPiLinksImportModalComponent` (`src/app/mng/curriculum/detail-curriculum-version/clo-pi-links-import-modal/*`):**
  - Inputs: `visible`, `syllabusId`, `programVersionId`, `syllabusLabel`, `programVersionLabel`.
  - Outputs: `closed`, `imported`.
  - **Bước 1 (Tải mẫu & Chọn tệp):**
    - Tải mẫu CSV / XLSX (`?format=csv` hoặc `?format=xlsx`): tệp mẫu được BE điền sẵn toàn bộ `cloCode` của đề cương theo thứ tự tăng dần; hướng dẫn người dùng điền `piCode`, `linkWeight` (nhân dòng nếu 1 CLO nối nhiều PI; để trống cả 2 cột nếu CLO chưa nối PI).
    - Chọn file `.csv`/`.xlsx` và bấm **"Xem trước liên kết"** (`previewImportCloPiLinks`).
  - **Bước 2 (Xem trước & Xác nhận Import):**
    - Hiển thị danh sách ánh xạ (`cloCode` / `cloId`, `piCode`, `weight`), cảnh báo các CLO chưa ánh xạ (`warnings`), kèm lưu ý: *"Thao tác chỉ cập nhật liên kết CLO–PI cho riêng Phiên bản CTĐT hiện tại, không làm ảnh hưởng đến CTĐT hoặc Khoa khác."*
    - Bấm **"Xác nhận Import"** → gọi `importCloPiLinks`, đóng modal và phát sự kiện `imported` để tải lại ma trận.
- **Tích hợp vào `CloPiMatrixTableComponent` (`clo-pi-matrix-table.component.ts/.html`):**
  - Đặt nút **"Import liên kết CLO–PI"** ngay tại thanh công cụ của Tab **Ma trận CLO–PI** trong trang **Chi tiết Phiên bản CTĐT** (`DetailCurriculumVersionComponent`), thay thế dòng thông báo cũ *"Ma trận liên kết CLO–PI chỉ xem (cập nhật thông qua Import Đề cương)"*.
  - Nút chỉ hiện khi `canManageLinks()` là `true` (`ADMIN` hoặc `DEAN`/`VICE_DEAN` của Khoa sở hữu CTĐT), đã chọn `selectedSyllabus()` có `status !== 'ARCHIVED'`.
  - **Không đặt nút import `CLO–PI` ở Chi tiết Đề cương** (đúng theo quyết định đã chốt của sinh viên).

---

## 6. Lộ trình triển khai & Kiểm chứng

### 6.1. Thứ tự 5 đợt thực hiện
1. **Đợt 1 — Lõi vai trò, điều hướng & Người dùng:** `system.constant.ts`, `user.model.ts`, `auth.model.ts`, `auth.service.ts`, `mng.routes.ts`, toàn bộ `*.menu.ts`, `management-header`, `dashboard`, `users/*`.
2. **Đợt 2 — Khoa, Học phần (`syllabus-lecturers`), Sinh viên & Audit Logs:** `url.constant.ts`, `faculty*`, `course*`, `student*`, `audit-log*`.
3. **Đợt 3 — CTĐT (2 sheet/Phương án A & quyền `ADMIN`), Lớp học phần, Ghi danh, Bài đánh giá & Nhập điểm:** `programs/*`, `curriculum/*`, `sections/*`, `assessments/*`.
4. **Đợt 4 — Đề cương độc lập & `CloPiLinksImportModalComponent` tại Chi tiết Phiên bản CTĐT:** `syllabus.service.ts`, `clo.service.ts`, `syllabi/*`, `clo-pi-matrix-table/*`.
5. **Đợt 5 — Tài liệu `API-CONTRACT.md` & toàn bộ Test:**
   - Cập nhật `doc/API-CONTRACT.md` (roles mới, `/managers`, `/syllabus-lecturers`, bỏ `programVersionId` ở `/syllabi/import`, thêm `/clo-pi-links/import*`, cập nhật `StudentResponse` và `AuditLog`).
   - Cập nhật ~26 file unit test `*.spec.ts` và các spec E2E trong `src/app/testing/e2e/*` (`test-helpers.ts`, `tier2-admin-faculty.spec.ts`, `tier3-pm-scoping.spec.ts`, `tier3-cross-feature-combinations.spec.ts`, `tier4-workflow-qa.spec.ts`), đồng thời bổ sung test cho các màn hình/tính năng mới (`CloPiLinksImportModalComponent`, phân công GV soạn đề cương, modal 2 sheet CTĐT, quyền `DEAN`/`VICE_DEAN` trên Audit Logs & Students).

### 6.2. Kiểm chứng bắt buộc (tại `D:\Code\Project\LMS-UI`)
- Lint & Style: `npm run lint` và `npm run check:tailwind`
- Biên dịch dev & production: `npm run build:dev` và `npm run build`
- Unit & Component Tests (Vitest): `npm run test:ci` (mục tiêu 100% pass, không `.skip`/relax assertion)
- E2E Playwright (khi có BE `LMS-API` + MongoDB `rs0` chạy kèm): `npm run e2e`

---

## 7. Quyết định đã chốt

1. **Vị trí nút Import liên kết `CLO–PI`:** Đặt **duy nhất trong Tab "Ma trận CLO–PI" tại trang Chi tiết Phiên bản CTĐT** (`DetailCurriculumVersionComponent` → `CloPiMatrixTableComponent`), không đặt ở trang Chi tiết Đề cương.
2. **Lưu kế hoạch:** Lưu thành file Markdown này tại `LMS-UI/doc/plan/ke-hoach-cap-nhat-phan-quyen-va-import-ui.md` trước khi triển khai code Frontend.
