import { cloudLayout, createDots, dotProgress, IArea, sheetLayout, tracePath } from './dot-story.layout';

describe('Bố cục chấm điểm của trang giới thiệu', () => {
  const dots = createDots();
  // Điện thoại dọc nhỏ, điện thoại ngang, máy tính, màn hình lớn.
  const areas: IArea[] = [
    { x: 16, y: 80, w: 288, h: 200 },
    { x: 420, y: 80, w: 380, h: 290 },
    { x: 700, y: 80, w: 670, h: 780 },
    { x: 1250, y: 80, w: 1190, h: 1300 },
  ];

  it('có 12 câu × 14 sinh viên = 168 chấm và mỗi lần tạo đều giống nhau', () => {
    expect(dots).toHaveLength(168);
    expect(createDots()).toEqual(dots);
    expect(dots.some(dot => dot.missing)).toBe(true);
  });

  it('mọi chấm ở cả hai màn đều nằm trong vùng vẽ, từ điện thoại tới màn hình lớn (ca biên)', () => {
    for (const area of areas) {
      for (const places of [cloudLayout(dots, area), sheetLayout(dots, area)]) {
        const outside = places.filter(({ x, y, r }) => !(x - r >= area.x && x + r <= area.x + area.w && y - r >= area.y && y + r <= area.y + area.h && r > 0));
        expect(places).toHaveLength(168);
        expect(outside, `vùng ${area.w}x${area.h}`).toEqual([]);
      }
    }
  });

  it('bảng điểm: cùng câu thì cùng cột, cùng sinh viên thì cùng hàng', () => {
    const places = sheetLayout(dots, areas[2]);
    expect(places[0].x).toBe(places[12].x);
    expect(places[0].y).toBe(places[11].y);
    expect(places[0].x).toBeLessThan(places[1].x);
    expect(places[0].y).toBeLessThan(places[12].y);
  });

  it('truy vết đi đúng PLO → PI → CLO → ô điểm', () => {
    // Câu 3 (chỉ số 2) đo CLO2, CLO2 đóng góp PI1.1, PI1.1 thuộc PLO1.
    const dot = dots.find(item => item.question === 2 && item.student === 8);
    expect(dot && tracePath(dot)).toEqual(['PLO1', 'PI1.1', 'CLO2', 'Câu 3, SV 9']);
  });

  it('chuyển màn: mọi chấm đứng yên lúc đầu, tới đích lúc cuối', () => {
    for (const seed of [0, 0.5, 1]) {
      expect(dotProgress(0, seed)).toBe(0);
      expect(dotProgress(1, seed)).toBe(1);
    }
    expect(dotProgress(0.5, 0)).toBeGreaterThan(dotProgress(0.5, 1));
  });
});
