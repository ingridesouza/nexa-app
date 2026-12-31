import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useToast } from '../contexts/ToastContext';
import { changeWealth, fetchBank, fetchInvestment, fetchWealth, type WealthChange } from '../services/wealth';
import type { Wealth } from '../types/wealth';

export function useWealth(month?: string) {
  return useQuery({
    queryKey: ['wealth', month ?? 'latest'],
    queryFn: () => fetchWealth(month),
    placeholderData: keepPreviousData,
  });
}

export function useBank(name: string, month?: string) {
  return useQuery({
    queryKey: ['bank', name, month ?? 'latest'],
    queryFn: () => fetchBank(name, month),
    placeholderData: keepPreviousData,
  });
}

export function useInvestment(id: string) {
  return useQuery({ queryKey: ['investment', id], queryFn: () => fetchInvestment(id) });
}

type ApiError = { response?: { data?: Record<string, unknown> } };

/** The server already explains refusals in plain Portuguese. */
function describeError(error: ApiError | null) {
  if (!error) {
    return '';
  }
  const data = error.response?.data ?? {};
  const first = [data.amount, data.goal_on, data.detail]
    .flat()
    .find((value) => typeof value === 'string');
  return (first as string | undefined) ?? 'Não foi possível salvar. Tente de novo.';
}

/** What the notice says after each change. */
function confirmation(change: WealthChange, result: Wealth): [string, 'success' | 'info'] {
  const moved = change.type === 'move' || change.type === 'line';
  if (moved && result.applied === false) {
    return ['Registrado no histórico. O saldo informado já incluía esse valor.', 'info'];
  }
  const messages: Record<WealthChange['type'], string> = {
    create: 'Cadastrado.',
    update: 'Atualizado.',
    remove: 'Excluído.',
    move: change.type === 'move' && change.kind === 'WITHDRAWAL' ? 'Resgate registrado.' : 'Valor guardado.',
    undo: 'Registro desfeito.',
    line: 'Anotado.',
    goal: 'Meta atualizada.',
  };
  return [messages[change.type], 'success'];
}

export function useWealthChange() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const mutation = useMutation({
    mutationFn: changeWealth,
    onSuccess: async (result, change) => {
      await Promise.all(
        ['wealth', 'bank', 'investment'].map((key) =>
          // A removed one would only answer "not found".
          change.type === 'remove' && key === 'investment'
            ? queryClient.removeQueries({ queryKey: [key, change.id] })
            : queryClient.invalidateQueries({ queryKey: [key] }),
        ),
      );
      toast(...confirmation(change, result));
    },
  });
  return { ...mutation, message: describeError(mutation.error as ApiError | null) };
}
