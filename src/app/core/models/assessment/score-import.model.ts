export type ImportBatchStatus =
  | 'UPLOADED'
  | 'VALIDATED'
  | 'HAS_ERRORS'
  | 'CONFIRMED'
  | 'ROLLED_BACK';

export type ImportSourceSystem = 'CSV' | 'MOODLE_EXPORT' | 'EXCEL';

/** Kết quả POST .../import-batches/preview: tên cột và số dòng dữ liệu của tệp .csv/.xlsx (ADR 0015). */
export interface IImportFilePreview {
  headers: string[];
  rowCount: number;
}

export type ReimportPolicy = 'REJECT_ON_CONFLICT' | 'OVERWRITE' | 'UPDATE_BLANK_ONLY';

export interface IImportColumnMappingItem {
  column: string;
  item: string;
  cloId?: string;
}

export interface IImportColumnMapping {
  studentColumn: string;
  items: IImportColumnMappingItem[];
}

export interface IImportBatchStats {
  totalRows: number;
  validRows: number;
  errorRows: number;
  scoreCount: number;
}

export interface IImportBatch {
  id: string;
  sectionId: string;
  assessmentId: string;
  fileName: string;
  fileChecksum?: string;
  fileRef?: string;
  sourceSystem?: ImportSourceSystem;
  columnMapping?: IImportColumnMapping;
  reimportPolicy?: ReimportPolicy;
  reason?: string | null;
  status: ImportBatchStatus;
  stats?: IImportBatchStats;
  uploadedBy: string;
  /** Tên người tải lên do backend enrich; null/thiếu thì UI hiển thị "-" hoặc id thô. */
  uploadedByName?: string | null;
  confirmedBy?: string;
  /** Tên người xác nhận do backend enrich; null/thiếu thì UI fallback như uploadedByName. */
  confirmedByName?: string | null;
  confirmedAt?: string;
  createdAt: string;
}

export interface IImportRowError {
  rowNumber: number;
  column?: string;
  errorType: string;
  rawValue?: string;
  message: string;
}
