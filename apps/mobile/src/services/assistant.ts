import type { DocumentPickerAsset } from 'expo-document-picker';

import type { ActionStatus, AssistantState, ChatItem } from '../types/assistant';
import { api } from './api';
import { appendFile, UPLOAD_TIMEOUT_MS } from './imports';

export type OutgoingMessage = {
  text: string;
  asset?: DocumentPickerAsset;
};

export async function fetchAssistant(): Promise<AssistantState> {
  const response = await api.get<AssistantState>('/api/v1/assistant');
  return response.data;
}

export async function sendMessage({ text, asset }: OutgoingMessage): Promise<ChatItem[]> {
  const formData = new FormData();
  formData.append('text', text);
  if (asset) {
    appendFile(formData, asset);
  }
  const response = await api.post<{ items: ChatItem[] }>('/api/v1/assistant/messages', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: UPLOAD_TIMEOUT_MS,
  });
  return response.data.items;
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
