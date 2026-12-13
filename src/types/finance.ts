/** Records only: the app does not take or send money. */
export interface FeeEntry {
  id: string;
  studentId: string;
  kind: 'charge' | 'payment';
  description: string;
  amount: number;
  date: string;
  term: string;
  academicYear: string;
  method?: string;
  reference?: string;
  createdAt: string;
  recordedBy: string;
}

export interface StaffPayment {
  id: string;
  staffId: string;
  description: string;
  amount: number;
  date: string;
  method: string;
  reference?: string;
  createdAt: string;
  recordedBy: string;
}

export const PAYMENT_METHODS = ['Cash', 'Mobile Money', 'Bank Transfer', 'Cheque'];

export const money = (value: number) =>
  `GH₵ ${value.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
