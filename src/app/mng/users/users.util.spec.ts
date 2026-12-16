import { describeRoleScope, isFacultyRequiredRole, requiresFacultyForRoles, roleLabel } from './users.util';

describe('users.util (roles phẳng & phạm vi theo Khoa)', () => {
  describe('describeRoleScope', () => {
    it('diễn giải đúng phạm vi cho ADMIN', () => {
      expect(describeRoleScope('ADMIN', {})).toBe('Toàn hệ thống');
    });

    it('diễn giải Khoa trực thuộc cho DEAN, VICE_DEAN và LECTURER', () => {
      expect(describeRoleScope('DEAN', {
        facultyCode: 'FIT',
        facultyName: 'Khoa Công nghệ Thông tin',
      })).toBe('FIT - Khoa Công nghệ Thông tin');
      expect(describeRoleScope('LECTURER', {
        facultyCode: 'FIT',
        facultyName: 'Khoa Công nghệ Thông tin',
      })).toBe('FIT - Khoa Công nghệ Thông tin');
      expect(describeRoleScope('VICE_DEAN', { facultyName: 'Khoa Cơ khí' })).toBe('Khoa Cơ khí');
      expect(describeRoleScope('DEAN', { facultyId: 'fac_fit_01' }, new Map([
        ['fac_fit_01', { code: 'FIT', name: 'Khoa Công nghệ Thông tin' }],
      ]))).toBe('FIT - Khoa Công nghệ Thông tin');
      expect(describeRoleScope('VICE_DEAN', { facultyId: 'fac_unknown' })).toBe('Đã gán Khoa');
      expect(describeRoleScope('DEAN', {})).toBe('Chưa gán Khoa');
      expect(describeRoleScope('LECTURER', {})).toBe('Chưa gán Khoa');
    });
  });

  describe('isFacultyRequiredRole & requiresFacultyForRoles', () => {
    it('bắt buộc Khoa với DEAN, VICE_DEAN, LECTURER; không bắt buộc với ADMIN đơn lẻ', () => {
      expect(isFacultyRequiredRole('ADMIN')).toBe(false);
      expect(isFacultyRequiredRole('DEAN')).toBe(true);
      expect(isFacultyRequiredRole('VICE_DEAN')).toBe(true);
      expect(isFacultyRequiredRole('LECTURER')).toBe(true);

      expect(requiresFacultyForRoles(['ADMIN'])).toBe(false);
      expect(requiresFacultyForRoles([])).toBe(false);
      expect(requiresFacultyForRoles(['ADMIN', 'LECTURER'])).toBe(true);
      expect(requiresFacultyForRoles(['DEAN'])).toBe(true);
      expect(requiresFacultyForRoles(['VICE_DEAN'])).toBe(true);
    });
  });

  describe('roleLabel', () => {
    it('trả nhãn tiếng Việt, và giữ nguyên mã lạ', () => {
      expect(roleLabel('LECTURER')).toBe('Giảng viên');
      expect(roleLabel('SOMETHING_NEW')).toBe('SOMETHING_NEW');
    });
  });
});
