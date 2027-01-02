import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  clearConversation,
  decideAction,
  fetchAssistant,
  fetchProgress,
  sendMessage,
  setAssistantConsent,
  type OutgoingMessage,
} from '../services/assistant';
import type { AssistantState } from '../types/assistant';
import { STALE_AFTER_IMPORT } from '../utils/staleAfterImport';

const KEY = ['assistant'];

type ApiError = {
  code?: string;
  response?: { status?: number; data?: { files?: string[]; detail?: string } };
};

const describeError = (error: ApiError) => {
  if (error.response?.status === 429) {
    return 'Muitas mensagens em pouco tempo. Tente de novo daqui a pouco.';
  }
  if (error.response?.status === 409) {
    return 'Ainda estou respondendo a mensagem anterior.';
  }
  if (error.code === 'ECONNABORTED') {
    return 'Está demorando. Volte em alguns minutos para ver a resposta.';
  }
  return error.response?.data?.files?.[0] ?? 'Não foi possível enviar. Tente de novo.';
};

export function useAssistant() {
  const queryClient = useQueryClient();
  const state = useQuery({ queryKey: KEY, queryFn: fetchAssistant });

  const invalidate = (keys: string[]) => {
    keys.forEach((key) => void queryClient.invalidateQueries({ queryKey: [key] }));
  };

  const send = useMutation({
    mutationFn: (message: OutgoingMessage) => sendMessage(message),
    // The phrases of the previous reply must not show for this one.
    onMutate: () => queryClient.removeQueries({ queryKey: ['assistant-progress'] }),
    onSuccess: (items, message) => {
      // Appended at once so the typed bubble never disappears and comes back.
      queryClient.setQueryData<AssistantState>(KEY, (current) =>
        current ? { ...current, items: [...current.items, ...items] } : current,
      );
      if (message.assets?.length) {
        invalidate(STALE_AFTER_IMPORT);
      }
    },
    // The server may have kept part of it, so ask what really happened.
    onError: () => invalidate(['assistant', ...STALE_AFTER_IMPORT]),
  });

  // Asked for only while a reply is on its way.
  const progress = useQuery({
    queryKey: ['assistant-progress'],
    queryFn: fetchProgress,
    enabled: send.isPending,
    refetchInterval: 800,
    gcTime: 0,
  });

  const decide = useMutation({
    mutationFn: ({ id, approve }: { id: string; approve: boolean }) => decideAction(id, approve),
    onSettled: () => invalidate(['assistant', 'me', ...STALE_AFTER_IMPORT]),
  });

  const consent = useMutation({
    mutationFn: setAssistantConsent,
    onSuccess: (data) => {
      queryClient.setQueryData(KEY, data);
      invalidate(['import-formats']);
    },
  });

  const clear = useMutation({
    mutationFn: clearConversation,
    onSuccess: () => invalidate(['assistant']),
  });

  return {
    state,
    send,
    steps: send.isPending ? (progress.data ?? []) : [],
    decide,
    consent,
    clear,
    sendError: send.error ? describeError(send.error as ApiError) : '',
    // A tap that did nothing must say so.
    choiceError:
      consent.isError || decide.isError
        ? 'Não foi possível registrar sua escolha. Tente de novo.'
        : '',
  };
}
