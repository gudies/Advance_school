import { gradeFor, percentOf } from '../../../../services/grades';
import { useState, useCallback, useMemo } from 'react';
import { LocalStorageAdapter } from '../../../../services/adapters/localStorageAdapter';
import { Student, AttendanceRecord } from '../../../../types/student';
import { ExamResult, Assessment } from '../../../../types/academic';

export function useParent(parentEmail: string) {
  const studentAdapter = useMemo(() => new LocalStorageAdapter<Student>('advance_students'), []);
  const attendanceAdapter = useMemo(() => new LocalStorageAdapter<AttendanceRecord>('advance_student_attendance'), []);
  const resultAdapter = useMemo(() => new LocalStorageAdapter<ExamResult>('advance_exam_results'), []);
  const assessmentAdapter = useMemo(() => new LocalStorageAdapter<Assessment>('advance_assessments'), []);

  // Fetch children whose guardian email matches parent email
  const children = useMemo(() => {
    return studentAdapter.getAll().filter(
      (s) => s.guardian && s.guardian.email && s.guardian.email.toLowerCase() === parentEmail.toLowerCase()
    );
  }, [studentAdapter, parentEmail]);

  const [attendance, setAttendance] = useState<AttendanceRecord[]>(() => attendanceAdapter.getAll());

  const refreshAttendance = useCallback(() => {
    setAttendance(attendanceAdapter.getAll());
  }, [attendanceAdapter]);

  const getAttendanceForChild = useCallback((childId: string) => {
    return attendance.filter((a) => a.studentId === childId);
  }, [attendance]);

  const getResultsForChild = useCallback((childId: string) => {
    const allResults = resultAdapter.getAll();
    const allAssessments = assessmentAdapter.getAll();

    return allResults
      .filter((r) => r.studentId === childId)
      .map((r) => {
        const assess = allAssessments.find((a) => a.id === r.assessmentId);
        const maxScore = assess?.maxScore || 100;
        const percent = percentOf(r.score, maxScore);
        const scale = gradeFor(percent);
        return {
          ...r,
          assessmentName: assess ? assess.title : 'Unknown Assessment',
          subject: assess ? assess.subject : 'General',
          type: assess ? assess.type : 'class_test',
          maxScore,
          percent,
          grade: scale.grade,
          remark: r.comments || scale.remark
        };
      });
  }, [resultAdapter, assessmentAdapter]);

  return {
    children,
    getAttendanceForChild,
    getResultsForChild,
    refreshAttendance,
  };
}
