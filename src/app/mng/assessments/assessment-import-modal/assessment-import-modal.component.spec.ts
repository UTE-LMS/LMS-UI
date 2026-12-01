import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IAssessment, IAssessmentImportPreview } from '@models/assessment/assessment.model';
import { IClo } from '@models/course/clo.model';
import { ISyllabusChapter } from '@models/course/syllabus.model';
import { AssessmentService } from '@services/assessment/assessment.service';
import { ToastrService } from 'ngx-toastr';
import { of } from 'rxjs';
import { AssessmentImportModalComponent } from './assessment-import-modal.component';

describe('AssessmentImportModalComponent', () => {
  let fixture: ComponentFixture<AssessmentImportModalComponent>;
  let component: AssessmentImportModalComponent;

  const chapters: ISyllabusChapter[] = [
    {
      id: 'ch1',
      syllabusId: 'syl1',
      code: 'CH1',
      title: 'Chương 1',
      orderIndex: 1,
      cloIds: ['clo1', 'clo2'],
      clos: [
        { id: 'clo1', code: 'CLO1', contentOriginal: 'Mô tả 1', bloomLevel: 2 },
        { id: 'clo2', code: 'CLO2', contentOriginal: 'Mô tả 2', bloomLevel: 3 },
      ],
    },
  ];
  const clos: IClo[] = [
    { id: 'clo1', syllabusId: 'syl1', courseId: 'c1', code: 'CLO1', bloomLevel: 2 },
    { id: 'clo2', syllabusId: 'syl1', courseId: 'c1', code: 'CLO2', bloomLevel: 3 },
  ];

  const previewWithWarning: IAssessmentImportPreview = {
    syllabusId: 'syl1',
    sectionId: 'sec1',
    scope: 'SECTION',
    code: 'KT1',
    name: 'Kiểm tra chương 1',
    chapterIds: ['ch1'],
    items: [{ code: 'C1', bloomLevel: 2, outcomeMappings: [{ cloId: 'clo1', maxScore: 5 }] }],
    cloWeights: [{ cloId: 'clo1', weight: 0.5 }],
    coverageSummary: {
      totalItemsSum: 5,
      byClo: [{ cloId: 'clo1', cloCode: 'CLO1', points: 5, percentage: 100 }],
      byBloom: [{ bloomLevel: 2, questionCount: 1, points: 5, percentage: 100 }],
    },
    chapterCoverage: {
      chapters: [{ id: 'ch1', code: 'CH1', title: 'Chương 1', cloIds: ['clo1', 'clo2'], cloCodes: ['CLO1', 'CLO2'] }],
      requiredCloIds: ['clo1', 'clo2'],
      requiredCloCodes: ['CLO1', 'CLO2'],
      coveredCloIds: ['clo1'],
      coveredCloCodes: ['CLO1'],
      missingCloIds: ['clo2'],
      missingCloCodes: ['CLO2'],
      covered: false,
      warnings: ['Bài đánh giá gắn với chương [CH1] nhưng chưa bao phủ các CLO: CLO2.'],
    },
    warnings: ['Bài đánh giá gắn với chương [CH1] nhưng chưa bao phủ các CLO: CLO2.'],
  };

  const savedAssessment: IAssessment = {
    id: 'a1',
    syllabusId: 'syl1',
    sectionId: 'sec1',
    code: 'KT1',
    name: 'Kiểm tra chương 1',
    scope: 'SECTION',
    status: 'DRAFT',
    locked: false,
    chapterIds: ['ch1'],
    chapterCoverage: previewWithWarning.chapterCoverage,
    cloWeights: [{ cloId: 'clo1', weight: 0.5 }],
    items: previewWithWarning.items,
  };

  const assessmentSvc = {
    downloadImportTemplate: vi.fn(() => of(new Blob(['csv']))),
    previewSectionImport: vi.fn(() => of(previewWithWarning)),
    importSectionAssessment: vi.fn(() => of(savedAssessment)),
  };
  const alertSvc = { success: vi.fn(), error: vi.fn(), warning: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    await TestBed.configureTestingModule({
      imports: [AssessmentImportModalComponent],
      providers: [
        { provide: AssessmentService, useValue: assessmentSvc },
        { provide: ToastrService, useValue: alertSvc },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AssessmentImportModalComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('isVisible', true);
    fixture.componentRef.setInput('mode', 'SECTION');
    fixture.componentRef.setInput('sectionId', 'sec1');
    fixture.componentRef.setInput('syllabusId', 'syl1');
    fixture.componentRef.setInput('chapters', chapters);
    fixture.componentRef.setInput('clos', clos);
    fixture.detectChanges();
  });

  it('preview tệp thiếu CLO của chương: hiển thị cảnh báo nhưng vẫn cho phép lưu kèm cảnh báo', () => {
    const file = new File(['itemCode,bloomLevel,cloCode,maxScore\nC1,2,CLO1,5'], 'kt1.csv', { type: 'text/csv' });
    component.form.patchValue({ code: 'KT1', name: 'Kiểm tra chương 1', chapterIds: ['ch1'] });
    component.selectedFile.set(file);

    component.runPreview();

    expect(assessmentSvc.previewSectionImport).toHaveBeenCalled();
    expect(component.step()).toBe(2);
    expect(component.hasChapterMissingWarning()).toBe(true);

    const emitted: IAssessment[] = [];
    component.imported.subscribe(a => emitted.push(a));

    component.confirmSave();

    expect(assessmentSvc.importSectionAssessment).toHaveBeenCalled();
    expect(alertSvc.warning).toHaveBeenCalledWith(expect.stringContaining('CLO2'));
    expect(emitted).toHaveLength(1);
    expect(emitted[0].code).toBe('KT1');
  });
});
