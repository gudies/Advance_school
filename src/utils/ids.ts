/** Ids must never repeat: the database refuses, or overwrites, a record that reuses one. */
export const newId = (prefix: string) => `${prefix}_${crypto.randomUUID()}`;

/** Next free number after the highest in use, so a deleted record's number is not handed out twice. */
export function nextNumber(codes: string[], prefix: string): string {
  const used = codes.filter((c) => c.startsWith(prefix)).map((c) => Number(/(\d+)$/.exec(c)?.[1] ?? 0));
  return String(Math.max(0, ...used) + 1).padStart(3, '0');
}
