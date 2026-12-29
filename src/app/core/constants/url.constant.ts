/* eslint-disable @typescript-eslint/naming-convention */
import { environment } from '@env';

export const UrlConstant = {
  // 'method' string need uppercase for improving perfomance
  GOOGLE_URL: [{ regex: '.*googleapis.*', method: 'GET' }],
  PUBLIC_URL: [
    // Đăng nhập là endpoint công khai: không gắn Bearer token cũ vào (API-CONTRACT.md §5.2.1)
    { regex: '.*/api/v1/auth/login$', method: 'POST' },
    { regex: 'https://api\\.hcmute\\.edu\\.vn:8443/.*', method: 'GET' },
    { regex: 'https://api\\.hcmute\\.edu\\.vn:8443/.*', method: 'POST' },
    { regex: 'https://api\\.hcmute\\.edu\\.vn:8443/.*', method: 'PUT' },
    { regex: 'https://api\\.hcmute\\.edu\\.vn:8443/.*', method: 'DELETE' },
  ],
  BYPASS_NGSW_URL: [{ regex: '.*SAMPLE_URL', method: 'DELETE' }],
  API: {
    // File
    FILE: environment.serverFileUrl + 'rest/file',
    GOOGLE_PEOPLE: 'https://people.googleapis.com/v1/people/me?personFields=names,photos,emailAddresses',

    // Main - NOTE: Remember to add ALL login api link to interceptor
    LOGIN_ADMIN: environment.serverUrl + 'rest/login',

    // F01 - Xác thực và người dùng (API-CONTRACT.md §5)
    AUTH_LOGIN: environment.serverUrl + 'api/v1/auth/login',
    AUTH_GOOGLE: environment.serverUrl + 'api/v1/auth/google',
    AUTH_LOGOUT: environment.serverUrl + 'api/v1/auth/logout',
    AUTH_ME: environment.serverUrl + 'api/v1/auth/me',
    AUTH_CHANGE_PASSWORD: environment.serverUrl + 'api/v1/auth/change-password',
    USERS: environment.serverUrl + 'api/v1/users',
    USER_IMPORT_TEMPLATE: environment.serverUrl + 'api/v1/users/import-template',
    USER_IMPORT: environment.serverUrl + 'api/v1/users/import',

    // Quản lý sinh viên (ADMIN, DEAN/VICE_DEAN theo Khoa, LECTURER chỉ đọc theo lớp)
    STUDENTS: environment.serverUrl + 'api/v1/students',
    STUDENT_IMPORT_TEMPLATE: environment.serverUrl + 'api/v1/students/import-template',
    STUDENT_IMPORT: environment.serverUrl + 'api/v1/students/import',
    STUDENT_STATUS: (id: string) => `${environment.serverUrl}api/v1/students/${id}/status`,
    STUDENT_BATCH_STATUS: environment.serverUrl + 'api/v1/students/status',
    STUDENT_STATUS_IMPORT_TEMPLATE: environment.serverUrl + 'api/v1/students/status-import-template',
    STUDENT_STATUS_IMPORT: environment.serverUrl + 'api/v1/students/status-import',

    // F02a - Khoa (ADR 0017)
    FACULTIES: environment.serverUrl + 'api/v1/faculties',
    FACULTY_IMPORT_TEMPLATE: environment.serverUrl + 'api/v1/faculties/import-template',
    FACULTY_IMPORT: environment.serverUrl + 'api/v1/faculties/import',
    FACULTY_DETAIL: (id: string) => `${environment.serverUrl}api/v1/faculties/${id}`,
    FACULTY_STATUS: (id: string) => `${environment.serverUrl}api/v1/faculties/${id}/status`,

    // F02 - Chương trình đào tạo và phiên bản (API-CONTRACT.md §6.1)
    PROGRAMS: environment.serverUrl + 'api/v1/programs',
    PROGRAM_VERSIONS: environment.serverUrl + 'api/v1/program-versions',
    PROGRAM_VERSION_IMPORT_TEMPLATE: environment.serverUrl + 'api/v1/program-versions/import-template',
    PROGRAM_VERSION_IMPORT: environment.serverUrl + 'api/v1/program-versions/import',
    PROGRAM_VERSION_IMPORT_PREVIEW: environment.serverUrl + 'api/v1/program-versions/import/preview',
    PROGRAM_VERSION_LOCK: (id: string) => `${environment.serverUrl}api/v1/program-versions/${id}/lock`,
    PROGRAM_VERSION_DETAIL: (id: string) => `${environment.serverUrl}api/v1/program-versions/${id}`,
    PROGRAM_VERSION_SYLLABI: (pvId: string) => `${environment.serverUrl}api/v1/program-versions/${pvId}/syllabi`,
    PLOS: (pvId: string) => `${environment.serverUrl}api/v1/program-versions/${pvId}/plos`,
    PLO_DETAIL: (pvId: string, id: string) => `${environment.serverUrl}api/v1/program-versions/${pvId}/plos/${id}`,
    PIS: (pvId: string) => `${environment.serverUrl}api/v1/program-versions/${pvId}/pis`,
    PI_DETAIL: (pvId: string, id: string) => `${environment.serverUrl}api/v1/program-versions/${pvId}/pis/${id}`,
    PROGRAM_COURSES: (pvId: string) => `${environment.serverUrl}api/v1/program-versions/${pvId}/courses`,
    PROGRAM_COURSE_IMPORT_TEMPLATE: (pvId: string) => `${environment.serverUrl}api/v1/program-versions/${pvId}/courses/import-template`,
    PROGRAM_COURSE_IMPORT: (pvId: string) => `${environment.serverUrl}api/v1/program-versions/${pvId}/courses/import`,

    // F03 & F05a (Terms, Courses, Syllabi, CLOs, CLO-PI Links)
    TERMS: environment.serverUrl + 'api/v1/terms',
    TERMS_GROUPED: environment.serverUrl + 'api/v1/terms/grouped',
    TERM_ACADEMIC_YEARS: environment.serverUrl + 'api/v1/terms/academic-years',
    TERM_ACADEMIC_YEAR_DETAIL: (academicYear: string) => `${environment.serverUrl}api/v1/terms/academic-years/${encodeURIComponent(academicYear)}`,
    TERM_DETAIL: (id: string) => `${environment.serverUrl}api/v1/terms/${id}`,
    TERM_STATUS: (id: string) => `${environment.serverUrl}api/v1/terms/${id}/status`,

    COURSES: environment.serverUrl + 'api/v1/courses',
    COURSE_IMPORT_TEMPLATE: environment.serverUrl + 'api/v1/courses/import-template',
    COURSE_IMPORT: environment.serverUrl + 'api/v1/courses/import',
    COURSE_DETAIL: (id: string) => `${environment.serverUrl}api/v1/courses/${id}`,
    COURSE_SYLLABUS_LECTURERS: (id: string) => `${environment.serverUrl}api/v1/courses/${id}/syllabus-lecturers`,
    PROGRAM_COURSE_DETAIL: (pvId: string, courseId: string) => `${environment.serverUrl}api/v1/program-versions/${pvId}/courses/${courseId}`,

    COURSE_SYLLABI: (courseId: string) => `${environment.serverUrl}api/v1/courses/${courseId}/syllabi`,
    COURSE_SYLLABI_IMPORT_TEMPLATE: (courseId: string) => `${environment.serverUrl}api/v1/courses/${courseId}/syllabi/import-template`,
    COURSE_SYLLABI_IMPORT: (courseId: string) => `${environment.serverUrl}api/v1/courses/${courseId}/syllabi/import`,
    COURSE_SYLLABI_IMPORT_PREVIEW: (courseId: string) => `${environment.serverUrl}api/v1/courses/${courseId}/syllabi/import/preview`,
    SYLLABUS_LOCK: (id: string) => `${environment.serverUrl}api/v1/syllabi/${id}/lock`,
    SYLLABUS_DETAIL: (id: string) => `${environment.serverUrl}api/v1/syllabi/${id}`,
    SYLLABUS_DETAIL_COMPOSITE: (id: string) => `${environment.serverUrl}api/v1/syllabi/${id}/detail`,

    SYLLABUS_CLOS: (syllabusId: string) => `${environment.serverUrl}api/v1/syllabi/${syllabusId}/clos`,
    SYLLABUS_CHAPTERS: (syllabusId: string) => `${environment.serverUrl}api/v1/syllabi/${syllabusId}/chapters`,
    CLO_DETAIL: (id: string) => `${environment.serverUrl}api/v1/clos/${id}`,

    SYLLABUS_CLO_PI_LINKS: (syllabusId: string) => `${environment.serverUrl}api/v1/syllabi/${syllabusId}/clo-pi-links`,
    SYLLABUS_CLO_PI_LINKS_IMPORT_TEMPLATE: (syllabusId: string) => `${environment.serverUrl}api/v1/syllabi/${syllabusId}/clo-pi-links/import-template`,
    SYLLABUS_CLO_PI_LINKS_IMPORT_PREVIEW: (syllabusId: string) => `${environment.serverUrl}api/v1/syllabi/${syllabusId}/clo-pi-links/import/preview`,
    SYLLABUS_CLO_PI_LINKS_IMPORT: (syllabusId: string) => `${environment.serverUrl}api/v1/syllabi/${syllabusId}/clo-pi-links/import`,
    SYLLABUS_CLO_PI_MATRIX: (syllabusId: string) => `${environment.serverUrl}api/v1/syllabi/${syllabusId}/clo-pi-matrix`,

    // F05a - Lớp học phần, ghi danh, nhập danh sách lớp (API-CONTRACT.md §6.4)
    SECTIONS: environment.serverUrl + 'api/v1/sections',
    SECTION_LECTURERS: environment.serverUrl + 'api/v1/sections/lecturers',
    SECTION_IMPORT_TEMPLATE: environment.serverUrl + 'api/v1/sections/import-template',
    SECTION_IMPORT: environment.serverUrl + 'api/v1/sections/import',
    SECTION_DETAIL: (id: string) => `${environment.serverUrl}api/v1/sections/${id}`,
    SECTION_ASSESSMENT_ALIGNMENT: (sectionId: string) => `${environment.serverUrl}api/v1/sections/${sectionId}/assessment-alignment`,
    SECTION_STATUS: (id: string) => `${environment.serverUrl}api/v1/sections/${id}/status`,
    SECTION_ENROLLMENTS: (sectionId: string) => `${environment.serverUrl}api/v1/sections/${sectionId}/enrollments`,
    SECTIONS_ENROLLMENTS_BATCH: environment.serverUrl + 'api/v1/sections/enrollments',
    SECTION_ENROLLMENT_IMPORT: (sectionId: string) => `${environment.serverUrl}api/v1/sections/${sectionId}/enrollments/import`,
    SECTION_ENROLLMENT_IMPORT_TEMPLATE: (sectionId: string) => `${environment.serverUrl}api/v1/sections/${sectionId}/enrollments/import-template`,
    ENROLLMENT_BULK_IMPORT_TEMPLATE: environment.serverUrl + 'api/v1/enrollments/import-template',
    ENROLLMENT_BULK_IMPORT: environment.serverUrl + 'api/v1/enrollments/import',
    ENROLLMENT_STATUS: (id: string) => `${environment.serverUrl}api/v1/enrollments/${id}/status`,

    // F04 - Bài đánh giá & khóa ma trận (API-CONTRACT.md §6.3, OBE v0.7)
    SYLLABUS_ASSESSMENT_TEMPLATES: (syllabusId: string) => `${environment.serverUrl}api/v1/syllabi/${syllabusId}/assessment-templates`,
    SYLLABUS_ASSESSMENT_TEMPLATES_IMPORT_PREVIEW: (syllabusId: string) => `${environment.serverUrl}api/v1/syllabi/${syllabusId}/assessment-templates/import/preview`,
    SYLLABUS_ASSESSMENT_TEMPLATES_IMPORT: (syllabusId: string) => `${environment.serverUrl}api/v1/syllabi/${syllabusId}/assessment-templates/import`,
    SYLLABUS_ASSESSMENT_IMPORT_TEMPLATE: (syllabusId: string) => `${environment.serverUrl}api/v1/syllabi/${syllabusId}/assessments/import-template`,
    SECTION_ASSESSMENTS: (sectionId: string) => `${environment.serverUrl}api/v1/sections/${sectionId}/assessments`,
    SECTION_ASSESSMENTS_WORKSPACE: (sectionId: string) => `${environment.serverUrl}api/v1/sections/${sectionId}/assessments-workspace`,
    SECTION_ASSESSMENTS_IMPORT_PREVIEW: (sectionId: string) => `${environment.serverUrl}api/v1/sections/${sectionId}/assessments/import/preview`,
    SECTION_ASSESSMENTS_IMPORT: (sectionId: string) => `${environment.serverUrl}api/v1/sections/${sectionId}/assessments/import`,
    ASSESSMENT_DETAIL: (id: string) => `${environment.serverUrl}api/v1/assessments/${id}`,
    ASSESSMENT_ITEMS: (id: string) => `${environment.serverUrl}api/v1/assessments/${id}/items`,
    ASSESSMENT_ITEMS_IMPORT_PREVIEW: (id: string) => `${environment.serverUrl}api/v1/assessments/${id}/items/import/preview`,
    ASSESSMENT_ITEMS_IMPORT: (id: string) => `${environment.serverUrl}api/v1/assessments/${id}/items/import`,
    ASSESSMENT_COVERAGE: (id: string) => `${environment.serverUrl}api/v1/assessments/${id}/coverage`,
    ASSESSMENT_LOCK: (id: string) => `${environment.serverUrl}api/v1/assessments/${id}/lock`,
    ASSESSMENT_UNLOCK: (id: string) => `${environment.serverUrl}api/v1/assessments/${id}/unlock`,
    ASSESSMENT_SCORE_TEMPLATE_CSV: (id: string) => `${environment.serverUrl}api/v1/assessments/${id}/scores/template-csv`,
    ASSESSMENT_SCORES: (id: string) => `${environment.serverUrl}api/v1/assessments/${id}/scores`,
    ASSESSMENT_SCORES_SUMMARY: (id: string) => `${environment.serverUrl}api/v1/assessments/${id}/scores/summary`,
    ASSESSMENT_SCORES_EXPORT: (id: string) => `${environment.serverUrl}api/v1/assessments/${id}/scores/export`,
    SECTION_ASSESSMENT_SCORES: (sectionId: string, assessmentId: string) => `${environment.serverUrl}api/v1/sections/${sectionId}/assessments/${assessmentId}/scores`,
    SECTION_ASSESSMENT_SCORES_SUMMARY: (sectionId: string, assessmentId: string) => `${environment.serverUrl}api/v1/sections/${sectionId}/assessments/${assessmentId}/scores/summary`,
    SECTION_ASSESSMENT_SCORES_EXPORT: (sectionId: string, assessmentId: string) => `${environment.serverUrl}api/v1/sections/${sectionId}/assessments/${assessmentId}/scores/export`,
    ASSESSMENT_ATTAINMENT: (id: string) => `${environment.serverUrl}api/v1/assessments/${id}/attainment`,
    SECTION_ASSESSMENT_ATTAINMENT: (sectionId: string, assessmentId: string) => `${environment.serverUrl}api/v1/sections/${sectionId}/assessments/${assessmentId}/attainment`,

    // F05b - Lô nhập điểm thi 3-bước (ADR 0014, Schema v0.7)
    IMPORT_BATCH_CREATE: (sectionId: string, assessmentId: string) => `${environment.serverUrl}api/v1/sections/${sectionId}/assessments/${assessmentId}/import-batches`,
    IMPORT_BATCH_PREVIEW: (sectionId: string, assessmentId: string) => `${environment.serverUrl}api/v1/sections/${sectionId}/assessments/${assessmentId}/import-batches/preview`,
    IMPORT_BATCH_LIST: (sectionId: string, assessmentId: string) => `${environment.serverUrl}api/v1/sections/${sectionId}/assessments/${assessmentId}/import-batches`,
    IMPORT_BATCH_DETAIL: (id: string) => `${environment.serverUrl}api/v1/import-batches/${id}`,
    IMPORT_BATCH_ERRORS: (id: string) => `${environment.serverUrl}api/v1/import-batches/${id}/errors`,
    IMPORT_BATCH_ATTAINMENT_PREVIEW: (id: string) => `${environment.serverUrl}api/v1/import-batches/${id}/attainment-preview`,
    IMPORT_BATCH_VALIDATE: (id: string) => `${environment.serverUrl}api/v1/import-batches/${id}/validate`,
    IMPORT_BATCH_CONFIRM: (id: string) => `${environment.serverUrl}api/v1/import-batches/${id}/confirm`,
    IMPORT_BATCH_ROLLBACK: (id: string) => `${environment.serverUrl}api/v1/import-batches/${id}/rollback`,

    // F06 - Engine đo lường chuẩn đầu ra 3 cấp độ (CLO, PI, PLO)
    CALCULATION_RUNS: environment.serverUrl + 'api/v1/calculation-runs',
    CALCULATION_DASHBOARD_SUMMARY: environment.serverUrl + 'api/v1/calculation-runs/dashboard-summary',
    CALCULATION_RUN_DETAIL: (id: string) => `${environment.serverUrl}api/v1/calculation-runs/${id}`,
    CALCULATION_RUN_STUDENT_RESULTS: (id: string) => `${environment.serverUrl}api/v1/calculation-runs/${id}/student-results`,
    CALCULATION_RUN_AGGREGATE_RESULTS: (id: string) => `${environment.serverUrl}api/v1/calculation-runs/${id}/aggregate-results`,
    CALCULATION_RUN_EXCLUDED_STUDENTS: (id: string) => `${environment.serverUrl}api/v1/calculation-runs/${id}/excluded-students`,

    // F07 - Báo cáo QA & Truy vết ngược
    REPORTS: environment.serverUrl + 'api/v1/reports',
    REPORT_DETAIL: (id: string) => `${environment.serverUrl}api/v1/reports/${id}`,
    REPORT_EXPORT: (id: string) => `${environment.serverUrl}api/v1/reports/${id}/export`,
    TRACE_STUDENT_RESULT: (id: string) => `${environment.serverUrl}api/v1/trace/student-results/${id}`,
    TRACE_ASSESSMENT_CLO_RESULT: (id: string) => `${environment.serverUrl}api/v1/trace/assessment-clo-results/${id}`,
    TRACE_SCORE: (id: string) => `${environment.serverUrl}api/v1/trace/scores/${id}`,
    ANALYTICS: environment.serverUrl + 'api/v1/reports/analytics',
    ANALYTICS_EXPORT: environment.serverUrl + 'api/v1/reports/analytics/export',

    // F01 - Nhật ký thao tác (ADMIN toàn hệ thống, DEAN/VICE_DEAN theo Khoa)
    AUDIT_LOGS: environment.serverUrl + 'api/v1/audit-logs',
    AUDIT_LOG_SCORE_DIFFS: (id: string) => `${environment.serverUrl}api/v1/audit-logs/${id}/score-diffs`,

    NOTIFICATIONS: environment.serverUrl + 'api/v1/notifications',

    // Categories
    DEMO_API: environment.serverUrl + 'rest/demo',
  },

  ROUTE: {
    AUTH: {
      LOGIN: '/auth/login',
      CHANGE_PASSWORD: '/auth/change-password',
      REGISTER: '/auth/register',
    },
    MAIN: {
      HOMEPAGE: '/',
      CATALOG: '/catalog',
      CATALOG_FACULTIES: '/catalog/faculties',
      CATALOG_COURSES: '/catalog/courses',
      CATALOG_FACULTY_PROGRAMS: (facultyId: string) => `/catalog/faculties/${facultyId}/programs`,
      CATALOG_PROGRAM_VERSIONS: (facultyId: string, programId: string) => `/catalog/faculties/${facultyId}/programs/${programId}/versions`,
      CATALOG_COURSE_SYLLABI: (facultyId: string, programId: string, versionId: string, courseId: string) => `/catalog/faculties/${facultyId}/programs/${programId}/versions/${versionId}/courses/${courseId}/syllabi`,
      CATALOG_DIRECT_COURSE_SYLLABI: (courseId: string) => `/catalog/courses/${courseId}/syllabi`,
      WORKSPACE: '/work',
      MY_ACCOUNT: '/me',
    },
    MANAGEMENT: {
      ADMIN_PROFILE: '/mng/profile',
      DASHBOARD: '/mng/dashboard',
      FORBIDDEN: '/mng/forbidden',

      USERS: '/mng/users',
      USERS_NEW: '/mng/users/new',
      STUDENTS: '/mng/students',

      FACULTIES: '/mng/faculties',

      PROGRAMS: '/mng/programs',
      CURRICULUM: '/mng/curriculum',
      CURRICULUM_DETAIL: (versionId: string) => `/mng/curriculum/versions/${versionId}`,
      CURRICULUM_EDIT: (versionId: string) => `/mng/curriculum/versions/${versionId}/edit`,

      COURSES: '/mng/courses',
      SYLLABI: '/mng/syllabi',
      SYLLABUS_DETAIL: (syllabusId: string) => `/mng/syllabi/${syllabusId}`,

      SECTIONS: '/mng/sections',
      SECTION_DETAIL: (sectionId: string) => `/mng/sections/${sectionId}`,
      SECTION_ROSTER_IMPORT: (sectionId: string) => `/mng/sections/${sectionId}/roster-import`,
      SECTION_ASSESSMENT_ALIGNMENT: (sectionId: string) => `/mng/sections/${sectionId}/assessment-alignment`,

      ASSESSMENTS_OF_SECTION: (sectionId: string) => `/mng/assessments/sections/${sectionId}`,
      ASSESSMENT_TEMPLATES: (syllabusId: string) => `/mng/assessments/syllabi/${syllabusId}`,
      ASSESSMENT_DETAIL: (assessmentId: string) => `/mng/assessments/${assessmentId}`,
      ASSESSMENT_REVIEW: (assessmentId: string) => `/mng/assessments/${assessmentId}/review`,
      ASSESSMENT_SCORE_IMPORT: (assessmentId: string) => `/mng/assessments/${assessmentId}/score-import`,
      ASSESSMENT_IMPORT_BATCHES: (assessmentId: string) => `/mng/assessments/${assessmentId}/import-batches`,
      ASSESSMENT_SCORES: (assessmentId: string) => `/mng/assessments/${assessmentId}/scores`,

      CALCULATIONS: '/mng/calculations',
      REPORTS: '/mng/reports',
      ANALYTICS: '/mng/analytics',
      AUDIT_LOGS: '/mng/audit-logs',
      NOTIFICATIONS: '/mng/notifications',

      CATEGORIES: '/mng/categories',
      ACADEMIC_RANKS: '/mng/categories/academic-ranks',

      SETTINGS: '/mng/settings',
      COMMON_SETTINGS: '/mng/settings/common',
    },
  },
};
