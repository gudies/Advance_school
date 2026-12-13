export type ID = string;
export type DateString = string; // ISO 8601

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface SortConfig {
  key: string;
  direction: 'asc' | 'desc';
}

export interface FilterConfig {
  key: string;
  value: string | number | boolean;
  operator: 'eq' | 'ne' | 'gt' | 'lt' | 'gte' | 'lte' | 'contains' | 'startsWith';
}

export interface SelectOption {
  value: string;
  label: string;
}

export type Status = 'active' | 'inactive' | 'pending' | 'suspended';


export const TERMS = ['Term 1', 'Term 2', 'Term 3'] as const;
export type Term = typeof TERMS[number];

export const CLASS_LEVELS = [
  'Nursery 1', 'Nursery 2',
  'KG 1', 'KG 2',
  'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6',
  'Grade 7', 'Grade 8', 'Grade 9',
  'SS 1', 'SS 2', 'SS 3'
] as const;
export type ClassLevel = typeof CLASS_LEVELS[number];

export const ACADEMIC_YEAR = '2025/2026';

/** Records saved before Primary and JHS were renamed to Grade 1-9. */
export function renameClass(name: string): string {
  const old = /^(Primary|JHS) ?([1-6])$/.exec(name);
  return old ? `Grade ${Number(old[2]) + (old[1] === 'JHS' ? 6 : 0)}` : name;
}
