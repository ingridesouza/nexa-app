import React, { createContext, useContext, useMemo, useState } from 'react';

import type { Category } from '../types/finance';

type TransactionKind = 'INCOME' | 'EXPENSE';

type CreateTransactionFlowState = {
  kind: TransactionKind;
  amountCents: number;
  category: Category | null;
  dateText: string;
  note: string;
};

type CreateTransactionFlowContextValue = {
  state: CreateTransactionFlowState;
  setKind: (kind: TransactionKind) => void;
  setAmountCents: (amountCents: number) => void;
  setCategory: (category: Category | null) => void;
  setDateText: (dateText: string) => void;
  setNote: (note: string) => void;
  reset: () => void;
};

const CreateTransactionFlowContext = createContext<CreateTransactionFlowContextValue | undefined>(undefined);

type CreateTransactionFlowProviderProps = {
  children: React.ReactNode;
  initialKind?: TransactionKind;
};

export function CreateTransactionFlowProvider({
  children,
  initialKind = 'EXPENSE',
}: CreateTransactionFlowProviderProps) {
  const [state, setState] = useState<CreateTransactionFlowState>({
    kind: initialKind,
    amountCents: 0,
    category: null,
    dateText: '',
    note: '',
  });

  const value = useMemo(
    () => ({
      state,
      setKind: (kind: TransactionKind) => setState((prev) => ({ ...prev, kind })),
      setAmountCents: (amountCents: number) => setState((prev) => ({ ...prev, amountCents })),
      setCategory: (category: Category | null) => setState((prev) => ({ ...prev, category })),
      setDateText: (dateText: string) => setState((prev) => ({ ...prev, dateText })),
      setNote: (note: string) => setState((prev) => ({ ...prev, note })),
      reset: () =>
        setState({
          kind: initialKind,
          amountCents: 0,
          category: null,
          dateText: '',
          note: '',
        }),
    }),
    [initialKind, state],
  );

  return (
    <CreateTransactionFlowContext.Provider value={value}>
      {children}
    </CreateTransactionFlowContext.Provider>
  );
}

export function useCreateTransactionFlow() {
  const context = useContext(CreateTransactionFlowContext);
  if (!context) {
    throw new Error('useCreateTransactionFlow must be used within CreateTransactionFlowProvider');
  }
  return context;
}
