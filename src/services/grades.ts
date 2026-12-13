import { getSettings } from './settings';
import { Assessment, ExamType, Subject, GHANA_GRADING_SCALE } from '../types/academic';
import { ClassLevel, Term } from '../types/common';

export const SUBJECTS: Subject[] = [
  'English Language', 'Mathematics', 'Integrated Science', 'Social Studies',
  'ICT', 'French', 'Ghanaian Language', 'RME',
];

/** Grade for a percentage. Uses the lower bounds only, so 79.5 does not fall between two grades. */
export const gradeFor = (percent: number) =>
  GHANA_GRADING_SCALE.find((s) => percent >= s.minScore) ?? GHANA_GRADING_SCALE[GHANA_GRADING_SCALE.length - 1];

export const percentOf = (score: number, max: number) => (max > 0 ? Math.round((score / max) * 1000) / 10 : 0);

export interface Period { term: Term; year: string }
export const currentPeriod = (term?: Term): Period => ({ term: term ?? getSettings().activeTerm, year: getSettings().academicYear });

/** Assessments saved without a term belong to the current one. */
export function inPeriod(a: Assessment, period: Period): boolean {
  const now = currentPeriod();
  return (a.term ?? now.term) === period.term && (a.academicYear ?? now.year) === period.year;
}

export const findAssessment = (list: Assessment[], classLevel: ClassLevel, subject: Subject, type: ExamType, period: Period) =>
  list.find((a) => a.classLevel === classLevel && a.subject === subject && a.type === type && inPeriod(a, period));

/** The same class, subject and term always give the same id, on any device. */
export const assessmentId = (classLevel: ClassLevel, subject: Subject, type: ExamType, period: Period) =>
  ['assess', type, classLevel, subject, period.term, period.year].join('_').replace(/[^A-Za-z0-9_]/g, '');
