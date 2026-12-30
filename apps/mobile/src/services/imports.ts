import { Platform } from 'react-native';
import type { DocumentPickerAsset } from 'expo-document-picker';

import type { Import, ImportFormats, ImportTransaction } from '../types/imports';
import { api } from './api';

export async function fetchImports(): Promise<Import[]> {
  const response = await api.get<Import[]>('/api/v1/imports');
  return response.data;
}

export async function fetchImportTransactions(importId: string): Promise<ImportTransaction[]> {
  const response = await api.get<ImportTransaction[]>(
    `/api/v1/imports/${importId}/transactions`,
  );
  return response.data;
}

export async function fetchImportFormats(): Promise<ImportFormats> {
  const response = await api.get<ImportFormats>('/api/v1/imports/formats');
  return response.data;
}

// Reading a long statement takes far longer than an ordinary request.
export const UPLOAD_TIMEOUT_MS = 5 * 60 * 1000;

export function appendFile(formData: FormData, asset: DocumentPickerAsset) {
  if (Platform.OS === 'web' && asset.file) {
    formData.append('file', asset.file);
  } else {
    // React Native's FormData accepts this uri/name/type shape instead of
    // a real Blob - axios and the RN networking layer both understand it.
    formData.append('file', {
      uri: asset.uri,
      name: asset.name,
      type: asset.mimeType ?? 'application/octet-stream',
    } as unknown as Blob);
  }
}

export async function uploadStatement(asset: DocumentPickerAsset): Promise<Import> {
  const formData = new FormData();
  appendFile(formData, asset);

  const response = await api.post<Import>('/api/v1/imports', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: UPLOAD_TIMEOUT_MS,
  });
  return response.data;
}
