import { Platform } from 'react-native';
import type { DocumentPickerAsset } from 'expo-document-picker';

import type { Import, ImportSourceType, ImportTransaction } from '../types/imports';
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

export async function uploadImport(
  accountId: string,
  sourceType: ImportSourceType,
  asset: DocumentPickerAsset,
): Promise<Import> {
  const formData = new FormData();
  formData.append('account_id', accountId);
  formData.append('source_type', sourceType);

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

  const response = await api.post<Import>('/api/v1/imports', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
}
