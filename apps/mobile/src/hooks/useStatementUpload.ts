import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as DocumentPicker from 'expo-document-picker';
import { useState } from 'react';
import { Platform } from 'react-native';

import { fetchImportFormats, uploadStatement } from '../services/imports';
import type { Import } from '../types/imports';

type ApiError = {
  code?: string;
  response?: { status?: number; data?: { file?: string[] } };
};

const describeError = (error: ApiError) => {
  if (error.response?.status === 429) {
    return 'Muitos arquivos em pouco tempo. Tente de novo daqui a pouco.';
  }
  if (error.code === 'ECONNABORTED') {
    return 'A leitura está demorando. Volte em alguns minutos e confira a lista de arquivos.';
  }
  return error.response?.data?.file?.[0] ?? 'Não foi possível importar o arquivo.';
};

/** Everything that changes once new movements arrive. */
const STALE_AFTER_IMPORT = [
  'imports',
  'summary',
  'transactions',
  'accounts',
  'budgets-progress',
];

export function useStatementUpload() {
  const queryClient = useQueryClient();
  const formats = useQuery({ queryKey: ['import-formats'], queryFn: fetchImportFormats });
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<Import | null>(null);

  const pickAndUpload = async () => {
    if (!formats.data) {
      return;
    }
    const { extensions, mime_types: mimeTypes } = formats.data;
    setError('');
    setResult(null);

    const picked = await DocumentPicker.getDocumentAsync({
      copyToCacheDirectory: true,
      // Browsers filter by extension; phones only understand file types.
      type: Platform.OS === 'web' ? extensions : mimeTypes,
    });
    const asset = picked.canceled ? undefined : picked.assets?.[0];
    if (!asset) {
      return;
    }
    // Pickers can be talked out of their filter, so check the name too.
    if (!extensions.some((extension) => asset.name.toLowerCase().endsWith(extension))) {
      setError(`Esse tipo de arquivo não é aceito. Envie ${extensions.join(', ')}.`);
      return;
    }

    setIsUploading(true);
    try {
      setResult(await uploadStatement(asset));
      await Promise.all(
        STALE_AFTER_IMPORT.map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
      );
    } catch (err) {
      setError(describeError(err as ApiError));
    } finally {
      setIsUploading(false);
    }
  };

  return { formats, pickAndUpload, isUploading, error, result };
}
