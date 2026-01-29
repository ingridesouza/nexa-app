import React, { createContext, useContext, useMemo, useState } from 'react';

type RegisterFlowState = {
  fullName: string;
  email: string;
  password: string;
};

type RegisterFlowContextValue = {
  state: RegisterFlowState;
  setFullName: (fullName: string) => void;
  setEmail: (email: string) => void;
  setPassword: (password: string) => void;
  reset: () => void;
};

const RegisterFlowContext = createContext<RegisterFlowContextValue | undefined>(undefined);

type RegisterFlowProviderProps = {
  children: React.ReactNode;
};

export function RegisterFlowProvider({ children }: RegisterFlowProviderProps) {
  const [state, setState] = useState<RegisterFlowState>({
    fullName: '',
    email: '',
    password: '',
  });

  const value = useMemo(
    () => ({
      state,
      setFullName: (fullName: string) => setState((prev) => ({ ...prev, fullName })),
      setEmail: (email: string) => setState((prev) => ({ ...prev, email })),
      setPassword: (password: string) => setState((prev) => ({ ...prev, password })),
      reset: () =>
        setState({
          fullName: '',
          email: '',
          password: '',
        }),
    }),
    [state],
  );

  return <RegisterFlowContext.Provider value={value}>{children}</RegisterFlowContext.Provider>;
}

export function useRegisterFlow() {
  const context = useContext(RegisterFlowContext);
  if (!context) {
    throw new Error('useRegisterFlow must be used within RegisterFlowProvider');
  }
  return context;
}
