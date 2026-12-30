import type { Import, ImportFormats } from './imports';

export type ActionStatus = 'PENDING' | 'DONE' | 'REJECTED' | 'EXPIRED' | 'FAILED';

/** A change the assistant suggests. Only the user's tap applies it. */
export type AssistantAction = {
  id: string;
  kind: string;
  title: string;
  lines: string[];
  status: ActionStatus;
};

export type ChatItem = {
  id: string;
  role: 'USER' | 'ASSISTANT' | 'NOTICE';
  text: string;
  attachment_name: string;
  statement: Import | null;
  actions: AssistantAction[];
  created_at: string;
};

export type AssistantState = {
  configured: boolean;
  consented: boolean;
  /** What is sent and to whom, written by the server. */
  consent_text: string | null;
  formats: ImportFormats;
  items: ChatItem[];
};
