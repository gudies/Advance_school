import { Printable } from '../../../components/data-display/Printable';
import { useSort } from '../../../hooks/useSort';
import { getSettings, classOptions, defaultClass } from '../../../services/settings';
import { useState } from 'react';
import { gradebook } from '../hooks/useAcademics';
import { useScoreSheet } from '../hooks/useScoreSheet';
import { PageWrapper } from '../../../components/layout/PageWrapper';
import { Card, CardHeader, CardTitle, CardBody } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { Badge } from '../../../components/ui/Badge';
import { ClassLevel, Term, TERMS } from '../../../types/common';
import { Subject } from '../../../types/academic';
import { useNotificationStore } from '../../../stores/notificationStore';
import { Save } from 'lucide-react';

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

export default function ExamResultsPage() {
    const addToast = useNotificationStore((state) => state.addToast);

  const [classLevel, setClassLevel] = useState<ClassLevel>(defaultClass);
  const [subject, setSubject] = useState<Subject>('English Language');
  const [term, setTerm] = useState<Term>(() => getSettings().activeTerm);
  
  const sheet = useScoreSheet(classLevel, subject, { test: 100, exam: 100 }, term);
  const studentsInClass = sheet.pupils;

  const handleSaveGrades = () => {
    const changed = sheet.save();
    addToast(changed
      ? { type: 'success', message: `${changed} mark${changed === 1 ? '' : 's'} saved.` }
      : { type: 'info', message: 'No marks were changed.' });
  };

  // Positions are worked out from saved marks
  const gradebookData = gradebook(classLevel, subject, term);

  const breadcrumbs = [
    { label: 'Dashboard', path: '/dashboard' },
    { label: 'Academics' },
    { label: 'Gradebook' }
  ];

  const { sorted, th } = useSort(studentsInClass, {
    name: (s) => `${s.firstName} ${s.lastName}`,
    total: (s) => gradebookData.find((g) => g.studentId === s.id)?.totalScore ?? 0,
    rank: (s) => gradebookData.find((g) => g.studentId === s.id)?.position ?? 0,
  });

  return (
    <PageWrapper 
      title="Institutional Gradebook & Marks Entry" 
      subtitle="Select active class channels, record WAEC-aligned test scores, and compile student grades."
      breadcrumbs={breadcrumbs}
      action={
        <Button variant="primary" onClick={handleSaveGrades} leftIcon={<Save size={18} />}>
          Save Grades
        </Button>
      }
    >
      <div className="space-y-6">
        {/* Filters */}
        <Card>
          <CardBody className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Select
              label="Class Level"
              value={classLevel}
              onChange={(e) => setClassLevel(e.target.value as ClassLevel)}
              options={classOptions()}
            />
            <Select
              label="Subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value as Subject)}
              options={SUBJECT_OPTIONS}
            />
            <Select
              label="Term"
              value={term}
              onChange={(e) => setTerm(e.target.value as Term)}
              options={TERMS.map((t) => ({ value: t, label: t }))}
            />
          </CardBody>
        </Card>

        {/* Grades Table */}
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle>Continuous Assessment Grades & Positions</CardTitle>
              <span className="text-xs text-slate-400 font-mono">Academic Cycle: {getSettings().academicYear}</span>
            </div>
          </CardHeader>
          <CardBody>
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <Printable>
              <table className="w-full text-sm text-left border-collapse">
                <thead className="bg-slate-50 dark:bg-slate-800/50 font-semibold text-slate-700 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    {th('name', 'Student Name', 'px-6 py-4')}
                    <th className="px-6 py-4">Class Work (Out of {sheet.max.test})</th>
                    <th className="px-6 py-4">End of Term Exam (Out of {sheet.max.exam})</th>
                    {th('total', 'Weighted Total (30% + 70%)', 'px-6 py-4')}
                    <th className="px-6 py-4">WAEC Grade</th>
                    <th className="px-6 py-4">Remark</th>
                    {th('rank', 'Rank', 'px-6 py-4 text-center')}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                  {studentsInClass.length > 0 ? (
                    sorted.map((student) => {
                      const compiled = gradebookData.find((g) => g.studentId === student.id && g.hasResult);

                      return (
                        <tr key={student.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/10">
                          <td className="px-6 py-4 font-semibold text-slate-800 dark:text-slate-200">
                            {student.firstName} {student.lastName}
                          </td>
                          <td className="px-6 py-3">
                            <div className="w-24">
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
                            <div className="w-24">
                              <Input
                                type="number"
                                value={sheet.value(student.id, 'exam')}
                                  onChange={(e) => sheet.setScore(student.id, 'exam', e.target.value)}
                                className="h-8 py-1 px-2 text-xs"
                                placeholder="0"
                              />
                            </div>
                          </td>
                          <td className="px-6 py-4 font-bold text-primary-600 dark:text-primary-400">
                            {compiled ? `${compiled.totalScore}%` : '-'}
                          </td>
                          <td className="px-6 py-4">
                            <Badge variant={compiled && Number(compiled.grade) <= 3 ? 'success' : compiled && Number(compiled.grade) <= 6 ? 'primary' : 'danger'}>
                              {compiled ? compiled.grade : '-'}
                            </Badge>
                          </td>
                          <td className="px-6 py-4 text-slate-500 font-light">
                            {compiled ? compiled.remark : 'Not marked'}
                          </td>
                          <td className="px-6 py-4 text-center font-bold font-heading text-slate-800 dark:text-slate-200">
                            {compiled ? compiled.position : '-'}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                        No active students enrolled in {classLevel} found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
              </Printable>
            </div>
          </CardBody>
        </Card>
      </div>
    </PageWrapper>
  );
}
