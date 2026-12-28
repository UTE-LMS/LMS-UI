import { readFile } from 'node:fs/promises';
import { expect, Page } from '@playwright/test';
import { createLockedAssessment, LockedAssessment, loginAs, test } from './support';

interface ScorePage { totalElements: number; content: { studentCode: string; itemCode: string; rawScore: number; maxScore: number; }[]; }
interface Attainment {
  attainmentSummary: { enrolledCount: number; byClo: { cloCode: string; passed: number; failed: number; mean: number; }[]; };
}

/** Giảng viên mở màn nhập điểm, tải tệp mẫu do API sinh, điền các dòng điểm rồi tải lên để kiểm tra. */
async function uploadScores(page: Page, assessment: LockedAssessment, rows: string[]): Promise<void> {
  await loginAs(page, 'lecturer');
  await page.goto(`/mng/assessments/${assessment.id}/score-import`);

  const download = page.waitForEvent('download');
  await page.locator('#btn-template-csv').click();
  const template = await readFile(await (await download).path(), 'utf8');
  const [header, ...studentRows] = template.trim().split(/\r?\n/);
  expect(studentRows.map(row => row.split(',')[0])).toEqual(assessment.students);

  await page.locator('#scoreImportFile').setInputFiles({
    name: 'diem-thu-nghiem.csv', mimeType: 'text/csv', buffer: Buffer.from([header, ...rows].join('\n'), 'utf8'),
  });
  await expect(page.getByTestId('import-file-preview')).toContainText('5 cột · 3 dòng dữ liệu');
  await page.locator('#btn-upload-validate').click();
}

/** Con số trên thẻ thống kê (thẻ gồm dòng nhãn rồi tới dòng giá trị). */
const stat = (page: Page, label: string) => page.locator('app-stat-card').filter({ hasText: label }).locator('p').nth(1);
/** Ô "Dòng" (cột đầu) của lỗi có nội dung cho trước. */
const errorRowNumber = (page: Page, text: string) => page.getByRole('row').filter({ hasText: text }).getByRole('cell').first();

test.describe('Nhập điểm với API và MongoDB thật (US-21..US-24)', () => {
  test('tệp hợp lệ: xem trước, xác nhận, thấy mức đạt CLO và điểm có thật trong CSDL', async ({ page, adminApi, lecturerApi }) => {
    const assessment = await createLockedAssessment(adminApi, lecturerApi.userId);
    const [sv1, sv2, sv3] = assessment.students;

    // Tính tay (ngưỡng 0,6). CLO1 = (Q1+Q2)/10: 0,9 đạt; 0,3 chưa đạt; ô Q1 trống tính 0 nên 0,6 đạt đúng ngưỡng; TB 0,6.
    // CLO2 = Q3/10: 0,8 đạt; 0,5 chưa đạt; 0,2 chưa đạt; TB 0,5.
    await uploadScores(page, assessment, [`${sv1},A,4,5,8`, `${sv2},B,1,2,5`, `${sv3},C,,6,2`]);
    await expect(stat(page, 'Dòng hợp lệ')).toHaveText('3');
    await expect(stat(page, 'Dòng lỗi')).toHaveText('0');
    await expect(stat(page, 'Điểm số ghi nhận')).toHaveText('9');
    // Mới xem trước thì chưa được ghi điểm.
    expect((await lecturerApi.get<ScorePage>(`/api/v1/assessments/${assessment.id}/scores`)).totalElements).toBe(0);

    await page.locator('#btn-confirm-import').click();

    await expect(page).toHaveURL(new RegExp(`/mng/assessments/${assessment.id}\\?tab=attainment$`));
    await expect(page.getByRole('row', { name: /^CLO1 2 1 0 60[.,]0%/ })).toBeVisible();
    await expect(page.getByRole('row', { name: /^CLO2 1 2 0 50[.,]0%/ })).toBeVisible();

    const { attainmentSummary } = await lecturerApi.get<Attainment>(`/api/v1/assessments/${assessment.id}/attainment`);
    expect(attainmentSummary.enrolledCount).toBe(3);
    expect(attainmentSummary.byClo).toEqual(expect.arrayContaining([
      expect.objectContaining({ cloCode: 'CLO1', passed: 2, failed: 1, mean: expect.closeTo(0.6, 6) }),
      expect.objectContaining({ cloCode: 'CLO2', passed: 1, failed: 2, mean: expect.closeTo(0.5, 6) }),
    ]));
    const scores = (await lecturerApi.get<ScorePage>(`/api/v1/assessments/${assessment.id}/scores`)).content;
    expect(scores).toHaveLength(9);
    expect(scores).toContainEqual(expect.objectContaining({ studentCode: sv1, itemCode: 'Q2', rawScore: 5, maxScore: 6 }));
    expect(scores).toContainEqual(expect.objectContaining({ studentCode: sv3, itemCode: 'Q1', rawScore: 0, maxScore: 4 }));
  });

  test('tệp có lỗi: chỉ rõ dòng sai, không cho xác nhận và không lưu điểm nào', async ({ page, adminApi, lecturerApi }) => {
    const assessment = await createLockedAssessment(adminApi, lecturerApi.userId);
    const [sv1, sv2] = assessment.students;

    // Dòng 2 đúng; dòng 3 có Q1 = 9 vượt tối đa 4; dòng 4 là sinh viên không thuộc lớp.
    await uploadScores(page, assessment, [`${sv1},A,4,5,8`, `${sv2},B,9,2,5`, 'SV-KHONG-CO,C,1,1,1']);

    await expect(stat(page, 'Dòng hợp lệ')).toHaveText('1');
    await expect(stat(page, 'Dòng lỗi')).toHaveText('2');
    await expect(errorRowNumber(page, 'Điểm vượt điểm tối đa 4')).toHaveText('3');
    await expect(errorRowNumber(page, 'SV-KHONG-CO')).toHaveText('4');
    await expect(page.locator('#btn-confirm-import')).toBeDisabled();

    // Cả dòng hợp lệ cũng không được ghi, bài đánh giá vẫn ở trạng thái đã khóa chờ nhập điểm.
    expect((await lecturerApi.get<ScorePage>(`/api/v1/assessments/${assessment.id}/scores`)).totalElements).toBe(0);
    expect((await lecturerApi.get<{ status: string; }>(`/api/v1/assessments/${assessment.id}`)).status).toBe('LOCKED');
  });
});
