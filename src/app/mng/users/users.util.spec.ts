import { describeRoleScope, roleLabel } from './users.util';

describe('users.util (roles phẳng & phạm vi theo Khoa)', () => {
  describe('describeRoleScope', () => {
    it('diễn giải đúng phạm vi cho ADMIN, LECTURER', () => {
      expect(describeRoleScope('ADMIN', {})).toBe('Toàn hệ thống');
      expect(describeRoleScope('LECTURER', {})).toBe('Theo lớp học phần');
    });

    it('diễn giải Khoa phụ trách cho DEAN và VICE_DEAN', () => {
      expect(describeRoleScope('DEAN', {
        facultyCode: 'FIT',
        facultyName: 'Khoa Công nghệ Thông tin',
      })).toBe('FIT - Khoa Công nghệ Thông tin');
      expect(describeRoleScope('VICE_DEAN', { facultyName: 'Khoa Cơ khí' })).toBe('Khoa Cơ khí');
      expect(describeRoleScope('DEAN', { facultyId: 'fac_fit_01' }, new Map([
        ['fac_fit_01', { code: 'FIT', name: 'Khoa Công nghệ Thông tin' }],
      ]))).toBe('FIT - Khoa Công nghệ Thông tin');
      expect(describeRoleScope('VICE_DEAN', { facultyId: 'fac_unknown' })).toBe('Đã gán Khoa');
      expect(describeRoleScope('DEAN', {})).toBe('Chưa gán Khoa');
    });
  });

  describe('roleLabel', () => {
    it('trả nhãn tiếng Việt, và giữ nguyên mã lạ', () => {
      expect(roleLabel('LECTURER')).toBe('Giảng viên');
      expect(roleLabel('SOMETHING_NEW')).toBe('SOMETHING_NEW');
    });
  });
});
