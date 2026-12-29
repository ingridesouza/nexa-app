export type ImportSourceType =
  | 'CSV'
  | 'OFX'
  | 'PDF_NUBANK_EXTRATO'
  | 'PDF_NUBANK_FATURA'
  | 'PDF_ITAU_EXTRATO'
  | 'AI_DOCUMENT';

export type ImportStatus = 'RECEIVED' | 'PROCESSING' | 'DONE' | 'FAILED';

export type Import = {
  id: string;
  account_id: string;
  account_name: string;
  bank_name: string;
  holder_name: string;
  /** Always masked by the server. */
  holder_document: string;
  agency: string;
  account_suffix: string;
  holder_matches_user: boolean | null;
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

export type ImportFormats = {
  extensions: string[];
  mime_types: string[];
  description: string;
  uses_ai: boolean;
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
