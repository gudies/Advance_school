import { useState } from 'react';
import { LocalStorageAdapter } from '../../../services/adapters/localStorageAdapter';
import { findAssessment, assessmentId, currentPeriod } from '../../../services/grades';
import { useAuthStore } from '../../../stores/authStore';
import { Assessment, ExamResult, ExamType, Subject } from '../../../types/academic';
import { Student, isCurrent } from '../../../types/student';
import { ClassLevel, Term } from '../../../types/common';

const assessments = new LocalStorageAdapter<Assessment>('advance_assessments');
const results = new LocalStorageAdapter<ExamResult>('advance_exam_results');
const students = new LocalStorageAdapter<Student>('advance_students');

export type Field = 'test' | 'exam';
const TYPES: Record<Field, ExamType> = { test: 'class_test', exam: 'end_of_term' };

/**
 * Marks entry for one class and subject. Only the boxes the user changes are written,
 * so opening the page and pressing Save cannot replace saved marks with zeros.
 */
export function useScoreSheet(classLevel: ClassLevel, subject: Subject, newMax: Record<Field, number>, term?: Term) {
  const userId = useAuthStore((s) => s.user?.id ?? '');
  const period = currentPeriod(term);
  const sheet = `${classLevel}|${subject}|${period.term}`;
  const [draft, setDraft] = useState<{ sheet: string; values: Record<string, Partial<Record<Field, string>>> }>({ sheet, values: {} });
  const values = draft.sheet === sheet ? draft.values : {};

  const pupils = students.getAll().filter((s) => s.classLevel === classLevel && isCurrent(s.status));
  const all = assessments.getAll();
  const found = {
    test: findAssessment(all, classLevel, subject, 'class_test', period),
    exam: findAssessment(all, classLevel, subject, 'end_of_term', period),
  };
  const max = { test: found.test?.maxScore ?? newMax.test, exam: found.exam?.maxScore ?? newMax.exam };
  const savedRows = results.getAll();
  const saved = (studentId: string, field: Field) =>
    savedRows.find((r) => r.assessmentId === found[field]?.id && r.studentId === studentId);

  const value = (studentId: string, field: Field) => values[studentId]?.[field] ?? String(saved(studentId, field)?.score ?? '');

  const setScore = (studentId: string, field: Field, text: string) => {
    const clean = text === '' ? '' : String(Math.min(Math.max(Number(text) || 0, 0), max[field]));
    setDraft({ sheet, values: { ...values, [studentId]: { ...values[studentId], [field]: clean } } });
  };

  /** Weighted total out of 100, or null when nothing has been entered. */
  const total = (studentId: string) => {
    const test = value(studentId, 'test');
    const exam = value(studentId, 'exam');
    if (test === '' && exam === '') return null;
    return Math.round((Number(test) / max.test) * 30 + (Number(exam) / max.exam) * 70);
  };

  /** Returns how many marks changed. */
  const save = () => {
    let rows = results.getAll();
    let changed = 0;
    (['test', 'exam'] as Field[]).forEach((field) => {
      const edited = pupils.filter((p) => values[p.id]?.[field] !== undefined);
      if (edited.length === 0) return;
      let assessment = found[field];
      if (!assessment) {
        if (edited.every((p) => values[p.id][field] === '')) return;
        assessment = assessments.create({
          id: assessmentId(classLevel, subject, TYPES[field], period),
          title: `${subject} ${field === 'test' ? 'Class Work' : 'End of Term Exam'} (${period.term})`,
          classLevel,
          subject,
          type: TYPES[field],
          maxScore: newMax[field],
          date: new Date().toISOString().split('T')[0],
          teacherId: userId,
          term: period.term,
          academicYear: period.year,
        } as Assessment);
      }
      edited.forEach((p) => {
        const text = values[p.id][field]!;
        const old = rows.find((r) => r.assessmentId === assessment.id && r.studentId === p.id);
        if (text === String(old?.score ?? '')) return;
        rows = rows.filter((r) => r !== old);
        if (text !== '') {
          rows.push({ ...old, id: old?.id ?? `res_${assessment.id}_${p.id}`, assessmentId: assessment.id, studentId: p.id, score: Number(text) });
        }
        changed += 1;
      });
    });
    if (changed) results.replaceAll(rows);
    setDraft({ sheet, values: {} });
    return changed;
  };

  return { pupils, max, value, setScore, total, save };
}
