export type ImportSourceType =
  | 'CSV'
  | 'OFX'
  | 'PDF_NUBANK_EXTRATO'
  | 'PDF_NUBANK_FATURA'
  | 'PDF_ITAU_EXTRATO';

export type ImportStatus = 'RECEIVED' | 'PROCESSING' | 'DONE' | 'FAILED';

export type Import = {
  id: string;
  account_id: string;
  source_type: ImportSourceType;
  status: ImportStatus;
  period_start: string | null;
  period_end: string | null;
  new_count: number;
  duplicate_count: number;
  transfer_count: number;
  review_count: number;
  needs_review: boolean;
  error_code: string;
  error_message: string;
  created_at: string;
};

export type ImportTransaction = {
  id: string;
  kind: 'INCOME' | 'EXPENSE';
  amount: string;
  occurred_at: string;
  original_description: string;
  nature: 'NORMAL' | 'TRANSFER' | 'BILL_PAYMENT';
  category: string | null;
  created_at: string;
};
