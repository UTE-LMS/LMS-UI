/**
 * Phần tính toán thuần của trang giới thiệu: mỗi chấm là một ô điểm (một sinh viên, một câu hỏi).
 * Dữ liệu MINH HỌA, sinh theo công thức cố định, không có giá trị điểm và không lấy từ lớp thật.
 */
export const QUESTIONS = 12;
export const STUDENTS = 14;

/** Câu hỏi → CLO → PI → PLO. Chỉ số bắt đầu từ 0. */
const CLO_OF_QUESTION = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5];
const PI_OF_CLO = [0, 0, 1, 2, 2, 3];
const PLO_OF_PI = [0, 0, 1, 1];

const CLO_LABELS = ['CLO1', 'CLO2', 'CLO3', 'CLO4', 'CLO5', 'CLO6'];
const PI_LABELS = ['PI1.1', 'PI1.2', 'PI2.1', 'PI2.2'];
const PLO_LABELS = ['PLO1', 'PLO2'];

export interface IDot {
  question: number;
  student: number;
  clo: number;
  pi: number;
  plo: number;
  /** Ô chưa có điểm: vẽ rỗng để không bị hiểu là điểm 0. */
  missing: boolean;
  /** Số giả ngẫu nhiên 0..1 cố định theo chấm, dùng để các chấm không chuyển động đồng loạt. */
  seed: number;
}

export interface IArea { x: number; y: number; w: number; h: number; }
export interface IPlacement { x: number; y: number; r: number; }

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
/** Khoảng chừa phía trên bảng điểm cho bốn thẻ truy vết và số câu. */
const SHEET_HEAD = 80;

const pseudoRandom = (n: number): number => {
  const value = Math.sin((n * 127.1) + 11.7) * 43758.5453;
  return value - Math.floor(value);
};

export function createDots(): IDot[] {
  return Array.from({ length: QUESTIONS * STUDENTS }, (_, index) => {
    const question = index % QUESTIONS;
    const clo = CLO_OF_QUESTION[question];
    const pi = PI_OF_CLO[clo];
    return {
      question, clo, pi, plo: PLO_OF_PI[pi],
      student: Math.floor(index / QUESTIONS),
      missing: pseudoRandom(index + 500) < 0.08,
      seed: pseudoRandom(index),
    };
  });
}

/**
 * Màn 1: các chấm trộn lẫn trong một đĩa tròn. Xếp kiểu hạt hoa hướng dương: chấm thứ n lệch một góc vàng,
 * cách tâm tỷ lệ với căn n nên mật độ đều.
 */
export function cloudLayout(dots: readonly IDot[], area: IArea): IPlacement[] {
  const radius = Math.min(area.w, area.h) * 0.46;
  const base = radius / Math.sqrt(dots.length);
  return dots.map((dot, index) => {
    // Nhân với 73 (nguyên tố cùng nhau với 168) để trộn thứ tự, tránh màu xếp thành vành.
    const n = (index * 73) % dots.length;
    const distance = radius * Math.sqrt((n + 0.5) / dots.length);
    return {
      x: area.x + (area.w / 2) + (distance * Math.cos(n * GOLDEN_ANGLE)),
      y: area.y + (area.h / 2) + (distance * Math.sin(n * GOLDEN_ANGLE)),
      r: base * (0.34 + (dot.seed * 0.4)),
    };
  });
}

/** Màn 2: bảng điểm, cột là câu hỏi, hàng là sinh viên. */
export function sheetLayout(dots: readonly IDot[], area: IArea): IPlacement[] {
  const cellW = area.w / QUESTIONS;
  const cellH = (area.h - SHEET_HEAD) / STUDENTS;
  return dots.map(dot => ({
    x: area.x + (cellW * (dot.question + 0.5)),
    y: area.y + SHEET_HEAD + (cellH * (dot.student + 0.5)),
    r: Math.min(cellW, cellH) * 0.32,
  }));
}

/** Vị trí số câu trên đầu mỗi cột của bảng điểm. */
export function questionLabels(area: IArea): { text: string; x: number; y: number; }[] {
  return Array.from({ length: QUESTIONS }, (_, question) => ({
    text: `${question + 1}`,
    x: area.x + ((area.w / QUESTIONS) * (question + 0.5)),
    y: area.y + SHEET_HEAD - 14,
  }));
}

/** Đường truy vết của một chấm, từ kết quả về điểm gốc. */
export function tracePath(dot: IDot): string[] {
  return [PLO_LABELS[dot.plo], PI_LABELS[dot.pi], CLO_LABELS[dot.clo], `Câu ${dot.question + 1}, SV ${dot.student + 1}`];
}

/** Tiến độ của riêng một chấm khi cả đám đi được `t` (0..1): chấm có `seed` lớn đi sau một chút, chậm ở hai đầu. */
export function dotProgress(t: number, seed: number): number {
  const local = Math.min(1, Math.max(0, (t * 1.25) - (seed * 0.25)));
  return local * local * (3 - (2 * local));
}
