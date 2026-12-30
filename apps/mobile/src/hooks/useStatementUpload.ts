import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { fetchImportFormats, uploadStatement } from '../services/imports';
import type { Import } from '../types/imports';
import { pickAttachment } from '../utils/pickAttachment';
import { STALE_AFTER_IMPORT } from '../utils/staleAfterImport';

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
    setError('');
    setResult(null);

    const { asset, error: pickError } = await pickAttachment(formats.data);
    if (pickError) {
      setError(pickError);
    }
    if (!asset) {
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
