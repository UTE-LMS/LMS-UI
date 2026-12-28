/**
 * Tiện ích dùng chung cho các màn nhập tệp: chấp nhận `.csv` và `.xlsx` (ADR 0015 ở repo API).
 * Backend là nơi kiểm tra chính thức; các hàm này chỉ giúp báo lỗi sớm và tải tệp mẫu.
 */

export type ImportTemplateFormat = 'csv' | 'xlsx';

/** Giá trị cho thuộc tính `accept` của ô chọn tệp. */
export const IMPORT_FILE_ACCEPT = '.csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
export const IMPORT_XLSX_ACCEPT = '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
export const IMPORT_CSV_ACCEPT = '.csv,text/csv';

/** Câu mô tả định dạng cho phần hướng dẫn trên giao diện. */
export const IMPORT_FILE_FORMAT_HINT = '.csv (UTF-8) hoặc .xlsx';

export const isXlsxFileName = (fileName: string): boolean => fileName.toLowerCase().endsWith('.xlsx');
export const isCsvFileName = (fileName: string): boolean => fileName.toLowerCase().endsWith('.csv');

/** Thông báo lỗi nếu tên tệp không được nhận; `null` khi hợp lệ. */
export function importFileNameError(fileName: string): string | null {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.csv') || lower.endsWith('.xlsx')) {
    return null;
  }
  if (lower.endsWith('.xls')) {
    return 'Chưa hỗ trợ tệp .xls (Excel cũ). Hãy mở bằng Excel và lưu thành .xlsx hoặc .csv.';
  }
  return 'Định dạng tệp không hợp lệ! Vui lòng chọn tệp .csv hoặc .xlsx.';
}

/** Tên tệp mẫu theo định dạng: đổi đuôi `.csv` thành `.xlsx` khi tải bản Excel. */
export function templateFileNameFor(csvFileName: string, format: ImportTemplateFormat): string {
  return format === 'xlsx' ? csvFileName.replace(/\.csv$/i, '.xlsx') : csvFileName;
}

/** Tham số truy vấn tải tệp mẫu: bản CSV (mặc định) không gửi tham số để giữ nguyên URL cũ. */
export function templateRequestParams(format: ImportTemplateFormat): Record<string, string> {
  return format === 'xlsx' ? { format } : {};
}

/** Phải khớp giới hạn của backend: UPLOAD_MAX_FILE_SIZE, mặc định 10 MB (LMS-API upload-defaults.properties). */
export const IMPORT_MAX_BYTES = 10 * 1024 * 1024;

/** Kiểm tra nhanh tên, dung lượng rỗng và giới hạn kích thước tệp import (.csv / .xlsx). */
export function validateImportFile(file: File, maxBytes = IMPORT_MAX_BYTES): string | null {
  const nameError = importFileNameError(file.name);
  if (nameError) {
    return nameError;
  }
  if (file.size === 0) {
    return 'Tệp đã chọn rỗng, không có dữ liệu.';
  }
  if (file.size > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    return `Kích thước tệp vượt quá giới hạn cho phép (${maxMb}MB).`;
  }
  return null;
}

/** Kiểm tra tệp khớp đúng định dạng kỳ vọng (`xlsx` hoặc `csv`), không rỗng và không vượt quá giới hạn dung lượng. */
export function validateImportFileForFormat(
  file: File,
  expectedFormat: ImportTemplateFormat,
  maxBytes = IMPORT_MAX_BYTES,
): string | null {
  const lower = file.name.toLowerCase();
  if (expectedFormat === 'xlsx') {
    if (lower.endsWith('.xls')) {
      return 'Chưa hỗ trợ tệp .xls (Excel cũ). Hãy mở bằng Excel và lưu thành .xlsx.';
    }
    if (!isXlsxFileName(file.name)) {
      return 'Định dạng tệp không hợp lệ! Vui lòng chọn tệp Excel (.xlsx).';
    }
  } else if (!isCsvFileName(file.name)) {
    return 'Định dạng tệp không hợp lệ! Vui lòng chọn tệp CSV (.csv).';
  }
  if (file.size === 0) {
    return 'Tệp đã chọn rỗng, không có dữ liệu.';
  }
  if (file.size > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    return `Kích thước tệp vượt quá giới hạn cho phép (${maxMb}MB).`;
  }
  return null;
}

/** Định dạng kích thước tệp sang B / KB / MB dễ đọc. */
export function formatFileSize(bytes: number): string {
  if (bytes <= 0) {
    return '0 B';
  }
  const k = 1024;
  const sizes = ['B', 'KB', 'MB'];
  const i = Math.min(sizes.length - 1, Math.floor(Math.log(bytes) / Math.log(k)));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

/** Rút trích tên tệp từ header `Content-Disposition` (hỗ trợ cả `filename*=` UTF-8 và `filename=`). */
export function fileNameFromDisposition(header: string | null, fallback: string): string {
  const match = header ? /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(header) : null;
  if (!match) {
    return fallback;
  }
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

/** Lưu `blob` xuống máy người dùng với tên `fileName`. */
export function saveBlobAs(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', fileName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
