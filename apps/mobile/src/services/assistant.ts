import type { DocumentPickerAsset } from 'expo-document-picker';

import type { ActionStatus, AssistantState, ChatItem } from '../types/assistant';
import { api } from './api';
import { appendFile, UPLOAD_TIMEOUT_MS } from './imports';

export type OutgoingMessage = {
  text: string;
  assets?: DocumentPickerAsset[];
};

/** The server refuses more than this in one message. */
export const MAX_FILES = 10;

export async function fetchAssistant(): Promise<AssistantState> {
  const response = await api.get<AssistantState>('/api/v1/assistant');
  return response.data;
}

export async function sendMessage({ text, assets = [] }: OutgoingMessage): Promise<ChatItem[]> {
  const formData = new FormData();
  formData.append('text', text);
  assets.forEach((asset) => appendFile(formData, asset, 'files'));
  const response = await api.post<{ items: ChatItem[] }>('/api/v1/assistant/messages', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    // Several files are read one after the other.
    timeout: UPLOAD_TIMEOUT_MS * Math.min(3, Math.max(1, assets.length)),
  });
  return response.data.items;
}

export async function fetchProgress(): Promise<string[]> {
  const response = await api.get<{ steps: string[] }>('/api/v1/assistant/progress');
  return response.data.steps;
}

export async function setAssistantConsent(granted: boolean): Promise<AssistantState> {
  const response = await api.post<AssistantState>('/api/v1/assistant/consent', { granted });
  return response.data;
}

export async function decideAction(
  id: string,
  approve: boolean,
): Promise<{ status: ActionStatus }> {
  const response = await api.post<{ status: ActionStatus }>(
    `/api/v1/assistant/actions/${id}/${approve ? 'confirm' : 'reject'}`,
  );
  return response.data;
}

export async function clearConversation(): Promise<void> {
  await api.delete('/api/v1/assistant/conversation');
}
