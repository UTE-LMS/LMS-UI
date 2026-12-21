export interface ICoverageNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  facultyId: string;
  sectionId: string;
  syllabusId: string;
  programVersionId: string;
  affectedStudentCount: number;
  readAt: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

export interface IAffectedStudent {
  id: string;
  studentCode: string;
  fullName: string;
}
