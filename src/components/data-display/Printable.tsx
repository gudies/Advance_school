import React, { useRef } from 'react';
import { flushSync } from 'react-dom';
import { Printer } from 'lucide-react';
import { Button } from '../ui/Button';
import { printTable } from '../../services/print';

interface PrintableProps {
  children: React.ReactNode;
  title?: string;
  /** Lets a paged table show every row while it is being printed. */
  showAll?: (all: boolean) => void;
}

/** Adds a Print button above the table inside it. */
export const Printable: React.FC<PrintableProps> = ({ children, title, showAll }) => {
  const ref = useRef<HTMLDivElement>(null);

  const print = () => {
    if (showAll) flushSync(() => showAll(true));
    const table = ref.current?.querySelector('table');
    if (table) printTable(table, title ?? document.querySelector('h1')?.textContent ?? 'Records');
    showAll?.(false);
  };

  return (
    <div className="w-full">
      <div className="flex justify-end p-2" data-html2canvas-ignore>
        <Button variant="outline" size="sm" onClick={print}>
          <Printer className="h-4 w-4 mr-1.5" /> Print
        </Button>
      </div>
      <div ref={ref}>{children}</div>
    </div>
  );
};
