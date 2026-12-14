import { Printable } from '../../../../components/data-display/Printable';
import { useSort } from '../../../../hooks/useSort';
import { classOptions, defaultClass } from '../../../../services/settings';
import { useState } from 'react';
import { useScoreSheet } from '../../../academics/hooks/useScoreSheet';
import { gradeFor } from '../../../../services/grades';
import { PageWrapper } from '../../../../components/layout/PageWrapper';
import { Card, CardHeader, CardTitle, CardBody } from '../../../../components/ui/Card';
import { Button } from '../../../../components/ui/Button';
import { Input } from '../../../../components/ui/Input';
import { Select } from '../../../../components/ui/Select';
import { ClassLevel } from '../../../../types/common';
import { Subject } from '../../../../types/academic';
import { useNotificationStore } from '../../../../stores/notificationStore';
import { Save, ClipboardList } from 'lucide-react';

const SUBJECT_OPTIONS: { value: Subject; label: string }[] = [
  { value: 'English Language', label: 'English Language' },
  { value: 'Mathematics', label: 'Mathematics' },
  { value: 'Integrated Science', label: 'Integrated Science' },
  { value: 'Social Studies', label: 'Social Studies' },
  { value: 'ICT', label: 'ICT' },
  { value: 'French', label: 'French' },
  { value: 'Ghanaian Language', label: 'Ghanaian Language' },
  { value: 'RME', label: 'Religious & Moral Education (RME)' }
];


export default function GradeEntryPage() {
  const addToast = useNotificationStore((state) => state.addToast);

  const [selectedClass, setSelectedClass] = useState<ClassLevel>(defaultClass);
  const [selectedSubject, setSelectedSubject] = useState<Subject>('Mathematics');
  
  // A teacher's sheet is normally marked out of 30 and 70
  const sheet = useScoreSheet(selectedClass, selectedSubject, { test: 30, exam: 70 });
  const students = sheet.pupils;

  const handleSaveGrades = (e: React.FormEvent) => {
    e.preventDefault();
    const changed = sheet.save();
    addToast(changed
      ? { type: 'success', message: `${changed} mark${changed === 1 ? '' : 's'} saved.` }
      : { type: 'info', message: 'No marks were changed.' });
  };

  const breadcrumbs = [
    { label: 'Teacher Portal', path: '/teacher' },
    { label: 'Grade Entry Book' }
  ];

  const { sorted, th } = useSort(students, {
    name: (s) => `${s.firstName} ${s.lastName}`,
  });

  return (
    <PageWrapper
      title="Grade Entry Book"
      subtitle="Input student continuous assessment (30%) and final term examination (70%) scores."
      breadcrumbs={breadcrumbs}
    >
      <div className="space-y-6">
        {/* Filters */}
        <div className="p-4 bg-surface-primary rounded-xl border border-border-secondary grid grid-cols-1 md:grid-cols-2 gap-4">
          <Select
            label="Class Level"
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value as ClassLevel)}
            options={classOptions()}
          />
          <Select
            label="Academic Subject"
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value as Subject)}
            options={SUBJECT_OPTIONS}
          />
        </div>

        {/* Grade Entry Form */}
        <form onSubmit={handleSaveGrades}>
          <Card>
            <CardHeader className="flex flex-row flex-wrap gap-3 justify-between items-center">
              <CardTitle className="flex items-center gap-2">
                <ClipboardList className="text-primary-500" size={18} />
                Student Grade Register — {selectedSubject} ({selectedClass})
              </CardTitle>
              <Button
                type="submit"
                variant="primary"
                leftIcon={<Save size={14} />}
              >
                Save All Grades
              </Button>
            </CardHeader>
            <CardBody className="overflow-x-auto">
              <Printable>
              <table className="w-full text-xs text-left text-slate-500 dark:text-slate-400">
                <thead className="text-[10px] text-slate-400 uppercase bg-slate-50 dark:bg-slate-900 border-b border-border-secondary">
                  <tr>
                    {th('name', 'Student Name', 'px-6 py-3')}
                    <th className="px-6 py-3">Class Work (Max {sheet.max.test})</th>
                    <th className="px-6 py-3">Exam Score (Max {sheet.max.exam})</th>
                    <th className="px-6 py-3">Weighted Total (100%)</th>
                    <th className="px-6 py-3">Grade Point</th>
                    <th className="px-6 py-3">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-secondary">
                  {students.length > 0 ? (
                    sorted.map((student) => {
                      const total = sheet.total(student.id);
                        const grading = total === null ? null : gradeFor(total);

                      return (
                        <tr key={student.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/10">
                          <td className="px-6 py-4 font-bold text-slate-800 dark:text-slate-200">
                            {student.firstName} {student.lastName}
                          </td>
                          <td className="px-6 py-3">
                            <div className="w-20">
                              <Input
                                type="number"
                                value={sheet.value(student.id, 'test')}
                                  onChange={(e) => sheet.setScore(student.id, 'test', e.target.value)}
                                className="h-8 py-1 px-2 text-xs"
                                placeholder="0"
                              />
                            </div>
                          </td>
                          <td className="px-6 py-3">
                            <div className="w-20">
                              <Input
                                type="number"
                                value={sheet.value(student.id, 'exam')}
                                  onChange={(e) => sheet.setScore(student.id, 'exam', e.target.value)}
                                className="h-8 py-1 px-2 text-xs"
                                placeholder="0"
                              />
                            </div>
                          </td>
                          <td className="px-6 py-4 font-extrabold text-primary-600">
                            {total === null ? '-' : `${total}%`}
                          </td>
                          <td className="px-6 py-4 font-bold">
                            {grading ? `Grade ${grading.grade}` : '-'}
                          </td>
                          <td className="px-6 py-4 text-slate-400">
                            {grading?.remark ?? 'Not marked'}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-slate-400">
                        No active students found in {selectedClass}.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
              </Printable>
            </CardBody>
          </Card>
        </form>
      </div>
    </PageWrapper>
  );
}
