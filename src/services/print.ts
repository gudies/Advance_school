import { getSettings } from './settings';

/** Prints one table on its own, without menus, buttons or action columns. */
export function printTable(table: HTMLTableElement, title: string) {
  const clone = table.cloneNode(true) as HTMLTableElement;

  // Print what each box currently holds, not an empty control
  const originals = table.querySelectorAll('input, select, textarea');
  clone.querySelectorAll('input, select, textarea').forEach((control, i) => {
    const source = originals[i] as HTMLInputElement | HTMLSelectElement;
    const value = source instanceof HTMLSelectElement ? source.selectedOptions[0]?.text ?? '' : source.value;
    control.replaceWith(value);
  });
  clone.querySelectorAll('[data-print-value]').forEach((cell) => { cell.textContent = cell.getAttribute('data-print-value'); });

  const skip = Array.from(clone.querySelectorAll('thead th'))
    .map((th, i) => (th.hasAttribute('data-noprint') ? i : -1))
    .filter((i) => i >= 0)
    .reverse();
  clone.querySelectorAll('tr').forEach((row) => skip.forEach((i) => row.children[i]?.remove()));
  clone.querySelectorAll('svg, button').forEach((el) => el.remove());
  clone.querySelectorAll('.rounded-full').forEach((el) => { if ((el.textContent ?? '').trim().length <= 2) el.remove(); });

  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0';
  document.body.appendChild(frame);
  const doc = frame.contentDocument!;

  const style = doc.createElement('style');
  style.textContent = 'body{font:12px Arial,sans-serif;color:#000;margin:24px}h1{font-size:18px;margin:0}p{margin:4px 0 14px;color:#444}table{width:100%;border-collapse:collapse}th,td{border:1px solid #999;padding:5px 7px;text-align:left;vertical-align:top}';
  const heading = doc.createElement('h1');
  heading.textContent = getSettings().schoolName;
  const sub = doc.createElement('p');
  sub.textContent = `${title} · printed ${new Date().toLocaleDateString('en-GB')}`;
  doc.head.appendChild(style);
  doc.body.append(heading, sub, doc.importNode(clone, true));

  frame.contentWindow!.focus();
  frame.contentWindow!.print();
  setTimeout(() => frame.remove(), 60000);
}
