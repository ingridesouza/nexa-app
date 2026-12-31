import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { changeWealth, fetchBank, fetchWealth } from '../services/wealth';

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

type ApiError = { response?: { data?: Record<string, unknown> } };

/** The server already explains refusals in plain Portuguese. */
function describeError(error: ApiError | null) {
  if (!error) {
    return '';
  }
  const data = error.response?.data ?? {};
  const first = [data.amount, data.detail].flat().find((value) => typeof value === 'string');
  return (first as string | undefined) ?? 'Não foi possível salvar. Tente de novo.';
}

export function useWealthChange() {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: changeWealth,
    onSuccess: () =>
      Promise.all(
        ['wealth', 'bank'].map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
      ),
  });
  return { ...mutation, message: describeError(mutation.error as ApiError | null) };
}
