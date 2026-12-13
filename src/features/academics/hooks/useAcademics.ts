import { useState, useCallback, useMemo } from 'react';
import { LocalStorageAdapter } from '../../../services/adapters/localStorageAdapter';
import { getSettings } from '../../../services/settings';
import { SUBJECTS, gradeFor, inPeriod, currentPeriod } from '../../../services/grades';
import { Assessment, ExamResult, SubjectResult, ReportCard, Subject } from '../../../types/academic';
import { Student, AttendanceRecord, isCurrent } from '../../../types/student';
import { Term, ClassLevel } from '../../../types/common';

const assessmentAdapter = new LocalStorageAdapter<Assessment>('advance_assessments');
const resultAdapter = new LocalStorageAdapter<ExamResult>('advance_exam_results');
const studentAdapter = new LocalStorageAdapter<Student>('advance_students');

/** Positions with ties sharing a place: 1, 1, 3. */
function ranked<T extends { totalScore: number; hasResult: boolean }>(rows: T[]) {
  const sorted = [...rows].sort((a, b) => Number(b.hasResult) - Number(a.hasResult) || b.totalScore - a.totalScore);
  return sorted.map((row) => ({
    ...row,
    position: row.hasResult ? sorted.findIndex((other) => other.hasResult && other.totalScore === row.totalScore) + 1 : 0,
  }));
}

/** Weighted marks for one subject: class tests 30%, end of term exam 70%. */
export function gradebook(classLevel: ClassLevel, subject: Subject, term?: Term) {
  const period = currentPeriod(term);
  const pupils = studentAdapter.getAll().filter((s) => s.classLevel === classLevel && isCurrent(s.status));
  const results = resultAdapter.getAll();
  const score = (assessment: Assessment, studentId: string) =>
    results.find((r) => r.assessmentId === assessment.id && r.studentId === studentId);
  // A test nobody has a mark for yet must not count against the class
  const marked = assessmentAdapter.getAll().filter(
    (a) => a.classLevel === classLevel && a.subject === subject && inPeriod(a, period) && pupils.some((p) => score(a, p.id))
  );
  const tests = marked.filter((a) => a.type === 'class_test');
  const exam = marked.find((a) => a.type === 'end_of_term');

  return ranked(pupils.map((student) => {
    const testShare = tests.length
      ? tests.reduce((sum, a) => sum + (score(a, student.id)?.score ?? 0) / a.maxScore, 0) / tests.length
      : 0;
    const examResult = exam ? score(exam, student.id) : undefined;
    const classWorkScore = Math.round(testShare * 300) / 10;
    const examScore = examResult && exam ? Math.round((examResult.score / exam.maxScore) * 700) / 10 : 0;
    const totalScore = Math.round(classWorkScore + examScore);
    const { grade, remark } = gradeFor(totalScore);
    return {
      studentId: student.id,
      studentName: `${student.firstName} ${student.lastName}`,
      classWorkScore,
      examScore,
      totalScore,
      grade,
      remark,
      hasResult: !!examResult || tests.some((a) => score(a, student.id)),
    };
  }));
}

export function reportCardFor(studentId: string, term: Term, academicYear = getSettings().academicYear): ReportCard | null {
  const student = studentAdapter.getById(studentId);
  if (!student) return null;

  const books = SUBJECTS.map((subject) => ({ subject, rows: gradebook(student.classLevel, subject, term) }));
  const resultsSummary: SubjectResult[] = books.flatMap(({ subject, rows }) => {
    const row = rows.find((r) => r.studentId === studentId && r.hasResult);
    return row
      ? [{ subject, classWorkScore: row.classWorkScore, examScore: row.examScore, totalScore: row.totalScore, grade: row.grade, remark: row.remark, positionInSubject: row.position }]
      : [];
  });
  if (resultsSummary.length === 0) return null;

  const totalScore = resultsSummary.reduce((sum, r) => sum + r.totalScore, 0);
  const averageScore = Math.round((totalScore / resultsSummary.length) * 100) / 100;

  const totals = new Map<string, number>();
  books.forEach(({ rows }) => rows.filter((r) => r.hasResult).forEach((r) => totals.set(r.studentId, (totals.get(r.studentId) ?? 0) + r.totalScore)));
  const overallPosition = [...totals.values()].filter((t) => t > totalScore).length + 1;

  // Days actually marked, not a made-up figure
  const days = new LocalStorageAdapter<AttendanceRecord>('advance_student_attendance').getWhere((a) => a.studentId === studentId);
  const daysAbsent = days.filter((a) => a.status === 'absent' || a.status === 'excused').length;

  return {
    id: `rep_${studentId}_${term.replace(' ', '')}`,
    studentId,
    studentName: `${student.firstName} ${student.lastName}`,
    classLevel: student.classLevel,
    term,
    academicYear,
    results: resultsSummary,
    totalScore,
    averageScore,
    overallPosition,
    classSize: totals.size,
    attendanceSummary: { totalDays: days.length, daysPresent: days.length - daysAbsent, daysAbsent },
    teacherComment:
      averageScore >= 80 ? 'Excellent work. Maintain this standard.'
      : averageScore < 50 ? 'Needs to put in more effort next term.'
      : 'A good performance. Keep it up.',
    headTeacherComment: averageScore >= 70 ? 'A very promising result. Outstanding!' : 'Satisfactory progress. Put in more work.',
    nextTermBegins: '',
    dateIssued: new Date().toISOString().split('T')[0],
  };
}

export function useAcademics() {
  const [assessments, setAssessments] = useState<Assessment[]>(() => assessmentAdapter.getAll());

  const createAssessment = useCallback((newAssess: Assessment) => {
    assessmentAdapter.create(newAssess);
    setAssessments(assessmentAdapter.getAll());
  }, []);

  return useMemo(() => ({ assessments, createAssessment }), [assessments, createAssessment]);
}
