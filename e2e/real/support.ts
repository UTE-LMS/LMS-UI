import { APIRequestContext, APIResponse, expect, Page, PlaywrightWorkerArgs, test as base } from '@playwright/test';
import { TEST_DATA_LABEL } from '../support';

const API_URL = process.env['E2E_API_URL'] ?? '';
const PASSWORD = process.env['E2E_RUN_PASSWORD'] ?? '';

/** Tài khoản do DemoDataSeeder của API tạo riêng cho lần chạy này. */
export const username = (role: 'admin' | 'lecturer'): string => `${process.env['E2E_RUN_KEY']}.${role}`;

/** API đã đăng nhập bằng một vai trò, dùng để dựng dữ liệu và đối chiếu kết quả độc lập với giao diện. */
export interface ApiSession {
  userId: string;
  get<T>(path: string): Promise<T>;
  post<T>(path: string, data?: unknown): Promise<T>;
  upload<T>(path: string, files: Record<string, string>): Promise<T>;
  raw: APIRequestContext;
}

async function read<T>(response: APIResponse): Promise<T> {
  expect(response.ok(), `${response.url()} → ${response.status()} ${await response.text()}`).toBe(true);
  return await response.json() as T;
}

async function openApi({ request }: PlaywrightWorkerArgs['playwright'], role: 'admin' | 'lecturer'): Promise<ApiSession> {
  const anonymous = await request.newContext({ baseURL: API_URL });
  const login = await read<{ accessToken: string; user: { id: string; }; }>(
    await anonymous.post('/api/v1/auth/login', { data: { username: username(role), password: PASSWORD } }),
  );
  await anonymous.dispose();
  const raw = await request.newContext({
    baseURL: API_URL,
    extraHTTPHeaders: { Authorization: `Bearer ${login.accessToken}` },
  });
  return {
    userId: login.user.id,
    raw,
    get: async path => read(await raw.get(path)),
    post: async (path, data) => read(await raw.post(path, { data })),
    upload: async (path, files) => read(await raw.post(path, {
      multipart: Object.fromEntries(Object.entries(files).map(([field, csv]) => [
        field, { name: `${field}.csv`, mimeType: 'text/csv', buffer: Buffer.from(csv, 'utf8') },
      ])),
    })),
  };
}

export const test = base.extend<{ adminApi: ApiSession; lecturerApi: ApiSession; }>({
  // Chỉ chặn dịch vụ báo lỗi bên ngoài (Google Apps Script). KHÔNG giả lập API của hệ thống trong bộ test này.
  // Lỗi 5xx của API luôn làm test đỏ, kể cả khi giao diện vẫn hiển thị được.
  page: async ({ page }, use) => {
    const serverErrors: string[] = [];
    page.on('response', response => {
      if (response.url().startsWith(API_URL) && response.status() >= 500) {
        serverErrors.push(`${response.request().method()} ${response.url()} → ${response.status()}`);
      }
    });
    await page.route(/script\.google\.com/, route => route.abort('blockedbyclient'));
    await use(page);
    expect(serverErrors, 'API trả lỗi 5xx').toEqual([]);
  },
  adminApi: async ({ playwright }, use) => {
    const api = await openApi(playwright, 'admin');
    await use(api);
    await api.raw.dispose();
  },
  lecturerApi: async ({ playwright }, use) => {
    const api = await openApi(playwright, 'lecturer');
    await use(api);
    await api.raw.dispose();
  },
});

export async function submitLogin(page: Page, name: string, password = PASSWORD): Promise<void> {
  await page.goto('/auth/login');
  await page.locator('#login-username').fill(name);
  await page.locator('#login-password').fill(password);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
}

export async function loginAs(page: Page, role: 'admin' | 'lecturer'): Promise<void> {
  await submitLogin(page, username(role));
  await expect(page).toHaveURL(/\/mng\/dashboard$/);
}

export interface LockedAssessment {
  id: string;
  sectionId: string;
  /** Mã ba sinh viên đang ghi danh, tăng dần. */
  students: string[];
}

/** Năm học giả, xa hiện tại để không lẫn với năm học thật; dùng chung giữa các lần chạy. */
const ACADEMIC_YEAR = '2098-2099';

async function openTermId(admin: ApiSession): Promise<string> {
  interface Term { id: string; semester: number; }
  const path = `/api/v1/terms?academicYear=${ACADEMIC_YEAR}`;
  let terms = (await admin.get<{ content: Term[]; }>(path)).content;
  if (terms.length === 0) {
    terms = (await admin.post<{ terms: Term[]; }>('/api/v1/terms/academic-years', { academicYear: ACADEMIC_YEAR })).terms;
  }
  return terms[0].id;
}

/**
 * Dựng qua API một bài đánh giá đã khóa cho riêng một test: học phần, đề cương (2 CLO, ngưỡng 0,6), lớp do
 * `lecturerId` phụ trách, 3 sinh viên, ma trận Q1 (CLO1, tối đa 4), Q2 (CLO1, tối đa 6), Q3 (CLO2, tối đa 10).
 * Mọi số ở đây là ví dụ minh họa, không phải quy định của Khoa.
 */
export async function createLockedAssessment(admin: ApiSession, lecturerId: string): Promise<LockedAssessment> {
  const code = `E2E-${Date.now().toString(36)}`.toUpperCase();
  const students = [1, 2, 3].map(n => `${code}-SV${n}`);

  const course = await admin.post<{ id: string; }>('/api/v1/courses', { code, name: `[${TEST_DATA_LABEL}] Học phần ${code}` });
  const syllabus = await admin.upload<{ syllabusId: string; clos: { id: string; code: string; }[]; }>(
    `/api/v1/courses/${course.id}/syllabi/import?version=e2e`,
    {
      file: `cloCode,cloDescription,bloomLevel,defaultPassThreshold\nCLO1,${TEST_DATA_LABEL} 1,3,0.6\nCLO2,${TEST_DATA_LABEL} 2,3,0.6\n`,
      chaptersFile: `code,title,description,cloCodes\nCH1,${TEST_DATA_LABEL},,CLO1;CLO2\n`,
    },
  );
  const section = await admin.post<{ id: string; }>('/api/v1/sections', {
    code: `${code}-01`,
    courseId: course.id,
    syllabusId: syllabus.syllabusId,
    termId: await openTermId(admin),
    lecturerIds: [lecturerId],
  });

  await admin.upload('/api/v1/students/import', {
    file: ['studentCode,fullName,cohort', ...students.map(s => `${s},[${TEST_DATA_LABEL}] ${s},K98`)].join('\n'),
  });
  await admin.upload(`/api/v1/sections/${section.id}/enrollments/import`, {
    file: ['studentCode,cohort', ...students.map(s => `${s},K98`)].join('\n'),
  });

  const cloId = (cloCode: string) => syllabus.clos.find(clo => clo.code === cloCode)?.id;
  const item = (itemCode: string, clo: string, maxScore: number) => ({
    code: itemCode, bloomLevel: 3, outcomeMappings: [{ cloId: cloId(clo), maxScore }],
  });
  const assessment = await admin.post<{ id: string; }>(`/api/v1/sections/${section.id}/assessments`, {
    code: 'KT1',
    name: `[${TEST_DATA_LABEL}] Bài kiểm tra ${code}`,
    cloWeights: ['CLO1', 'CLO2'].map(clo => ({ cloId: cloId(clo), weight: 1 })),
    items: [item('Q1', 'CLO1', 4), item('Q2', 'CLO1', 6), item('Q3', 'CLO2', 10)],
  });
  await admin.post(`/api/v1/assessments/${assessment.id}/lock`);
  return { id: assessment.id, sectionId: section.id, students };
}
