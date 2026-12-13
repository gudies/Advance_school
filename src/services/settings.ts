import { CLASS_LEVELS, ClassLevel, Term, ACADEMIC_YEAR, renameClass } from '../types/common';

export interface SchoolSettings {
  id: string;
  schoolName: string;
  motto: string;
  address: string;
  academicYear: string;
  activeTerm: Term;
  classLevels: Record<ClassLevel, boolean>;
}

export const DEFAULT_SETTINGS: SchoolSettings = {
  id: 'global',
  schoolName: 'Camied Behills International School',
  motto: 'Scientia Potestas Est',
  address: 'Camied Hills, Accra, Ghana',
  academicYear: ACADEMIC_YEAR,
  activeTerm: 'Term 2',
  classLevels: Object.fromEntries(CLASS_LEVELS.map((c) => [c, true])) as Record<ClassLevel, boolean>,
};

export function getSettings(): SchoolSettings {
  const saved: Partial<SchoolSettings> = JSON.parse(localStorage.getItem('advance_settings') || '[]')[0] ?? {};
  const classLevels = { ...DEFAULT_SETTINGS.classLevels };
  Object.entries(saved.classLevels ?? {}).forEach(([name, on]) => { classLevels[renameClass(name) as ClassLevel] = on; });
  return { ...DEFAULT_SETTINGS, ...saved, classLevels };
}

/** Classes switched on in Settings. `keep` stays listed so an existing record can still show its class. */
export function activeClasses(keep?: string): ClassLevel[] {
  const { classLevels } = getSettings();
  return CLASS_LEVELS.filter((c) => classLevels[c] !== false || c === keep);
}

export const classOptions = (keep?: string) => activeClasses(keep).map((c) => ({ value: c, label: c }));

export function defaultClass(): ClassLevel {
  const list = activeClasses();
  return list.includes('Grade 7') ? 'Grade 7' : list[0] ?? 'Grade 7';
}
