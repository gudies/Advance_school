import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

type Value = string | number;

/** Click-to-sort for hand-built tables. */
export function useSort<T>(rows: T[], values: Record<string, (row: T) => Value>) {
  const [sort, setSort] = useState<{ key: string; up: boolean } | null>(null);

  const sorted = sort
    ? [...rows].sort((a, b) => {
        const result = String(values[sort.key](a)).localeCompare(String(values[sort.key](b)), undefined, { numeric: true });
        return sort.up ? result : -result;
      })
    : rows;

  const th = (key: string, label: string, className = '') => (
    <th
      className={`${className} cursor-pointer select-none`}
      onClick={() => setSort({ key, up: sort?.key === key ? !sort.up : true })}
    >
      {label}
      {sort?.key === key && (sort.up ? <ChevronUp className="inline h-3 w-3" /> : <ChevronDown className="inline h-3 w-3" />)}
    </th>
  );

  return { sorted, th };
}
