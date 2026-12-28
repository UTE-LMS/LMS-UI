import { ICalculationRunResponse } from '@models/measurement/measurement.model';

export function nonEmptyString(value?: string | null): string | null {
  const trimmed = value?.trim() ?? '';
  return trimmed.length > 0 ? trimmed : null;
}

/** Ghép "mã - tên"; thiếu một vế thì dùng vế còn lại, thiếu cả hai trả null. */
export function formatCodeAndName(code?: string | null, name?: string | null): string | null {
  const cleanCode = nonEmptyString(code);
  const cleanName = nonEmptyString(name);
  if (cleanCode && cleanName) {
    return `${cleanCode} - ${cleanName}`;
  }
  return cleanName ?? cleanCode;
}

/** Chọn lần chạy thành công (SUCCESS) mới nhất trong danh sách. */
export function latestSuccessfulRun(runs: readonly ICalculationRunResponse[]): ICalculationRunResponse | null {
  const done = runs.filter(r => r.status === 'SUCCESS');
  done.sort((a, b) => (b.finishedAt ?? b.startedAt ?? '').localeCompare(a.finishedAt ?? a.startedAt ?? ''));
  return done[0] ?? null;
}
