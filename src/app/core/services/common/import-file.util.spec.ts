import {
  fileNameFromDisposition, formatFileSize, importFileNameError, isCsvFileName, isXlsxFileName, saveBlobAs,
  templateFileNameFor, templateRequestParams, validateImportFile, validateImportFileForFormat,
} from './import-file.util';

describe('import-file.util (nhập tệp .csv và .xlsx)', () => {
  it('chấp nhận .csv và .xlsx, không phân biệt hoa thường', () => {
    for (const name of ['a.csv', 'A.CSV', 'diem.xlsx', 'DIEM.XLSX']) {
      expect(importFileNameError(name)).toBeNull();
    }
  });

  it('.xls (Excel cũ) bị từ chối kèm hướng dẫn lưu lại', () => {
    expect(importFileNameError('cu.xls')).toContain('.xls');
    expect(importFileNameError('cu.xls')).toContain('.xlsx');
  });

  it('đuôi khác bị từ chối và không có đuôi cũng bị từ chối', () => {
    expect(importFileNameError('a.pdf')).toContain('.csv hoặc .xlsx');
    expect(importFileNameError('csv')).toContain('.csv hoặc .xlsx');
    expect(importFileNameError('a.csv.exe')).not.toBeNull();
  });

  it('isXlsxFileName và isCsvFileName kiểm tra đúng đuôi tệp', () => {
    expect(isXlsxFileName('a.XLSX')).toBe(true);
    expect(isXlsxFileName('a.csv')).toBe(false);
    expect(isXlsxFileName('xlsx')).toBe(false);
    expect(isCsvFileName('a.CSV')).toBe(true);
    expect(isCsvFileName('a.xlsx')).toBe(false);
    expect(isCsvFileName('csv')).toBe(false);
  });

  it('tên tệp mẫu: giữ .csv, đổi sang .xlsx khi tải bản Excel', () => {
    expect(templateFileNameFor('users-template.csv', 'csv')).toBe('users-template.csv');
    expect(templateFileNameFor('users-template.csv', 'xlsx')).toBe('users-template.xlsx');
    expect(templateFileNameFor('a.csv.csv', 'xlsx')).toBe('a.csv.xlsx');
  });

  it('tham số tải mẫu: CSV không gửi gì (giữ URL cũ), xlsx gửi format=xlsx', () => {
    expect(templateRequestParams('csv')).toEqual({});
    expect(templateRequestParams('xlsx')).toEqual({ format: 'xlsx' });
  });

  it('validateImportFile từ chối .xls, đuôi lạ, tệp rỗng, tệp vượt 10MB và chấp nhận tệp hợp lệ', () => {
    expect(validateImportFile(new File(['a'], 'a.xls'))).toContain('.xls');
    expect(validateImportFile(new File(['a'], 'a.pdf'))).toContain('.csv hoặc .xlsx');
    expect(validateImportFile(new File([], 'a.csv'))).toContain('rỗng');
    const big = new File(['a'], 'a.xlsx');
    Object.defineProperty(big, 'size', { value: (10 * 1024 * 1024) + 1 });
    expect(validateImportFile(big)).toContain('10MB');
    expect(validateImportFile(new File(['a'], 'a.xlsx'))).toBeNull();
  });

  it('validateImportFileForFormat bắt buộc đúng định dạng xlsx hoặc csv', () => {
    expect(validateImportFileForFormat(new File(['a'], 'a.xls'), 'xlsx')).toContain('.xls');
    expect(validateImportFileForFormat(new File(['a'], 'a.csv'), 'xlsx')).toContain('Excel (.xlsx)');
    expect(validateImportFileForFormat(new File(['a'], 'a.xlsx'), 'xlsx')).toBeNull();

    expect(validateImportFileForFormat(new File(['a'], 'a.xlsx'), 'csv')).toContain('CSV (.csv)');
    expect(validateImportFileForFormat(new File([], 'a.csv'), 'csv')).toContain('rỗng');
    expect(validateImportFileForFormat(new File(['a'], 'a.csv'), 'csv')).toBeNull();
  });

  it('formatFileSize định dạng B, KB, MB đúng chuẩn', () => {
    expect(formatFileSize(0)).toBe('0 B');
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(1536)).toBe('1.5 KB');
    expect(formatFileSize(2 * 1024 * 1024)).toBe('2 MB');
  });

  it('saveBlobAs tạo liên kết tải xuống đúng tên rồi dọn dẹp', () => {
    const click = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(click);
    const created = vi.fn(() => 'blob:mock');
    const revoked = vi.fn();
    URL.createObjectURL = created;
    URL.revokeObjectURL = revoked;

    saveBlobAs(new Blob(['x']), 'mau.xlsx');

    expect(created).toHaveBeenCalled();
    expect(click).toHaveBeenCalledTimes(1);
    expect(revoked).toHaveBeenCalledWith('blob:mock');
    expect(document.querySelector('a[download="mau.xlsx"]')).toBeNull();
  });

  it('fileNameFromDisposition đọc được filename và filename* UTF-8', () => {
    expect(fileNameFromDisposition(null, 'mac-dinh.csv')).toBe('mac-dinh.csv');
    expect(fileNameFromDisposition('attachment; filename="diem.xlsx"', 'f.xlsx')).toBe('diem.xlsx');
    expect(fileNameFromDisposition('attachment; filename*=UTF-8\'\'b%C3%A1o%20c%C3%A1o.csv', 'f.csv')).toBe('báo cáo.csv');
  });
});
