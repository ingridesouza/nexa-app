import { useCallback, useEffect, useRef, useState } from 'react';

import { COUNTRIES } from '../data/countries';
import type { FinancialGoal, ReminderFrequency } from '../types/user';
import { useUpdateMeMutation } from './useMe';

export const BRIEFING_STEPS = ['goal', 'income', 'frequency', 'location', 'summary'] as const;

export type BriefingStep = (typeof BRIEFING_STEPS)[number];

// Long enough to see the tapped card light up before the question changes.
const AUTO_ADVANCE_MS = 280;

export function useBriefingFlow() {
  const updateMutation = useUpdateMeMutation();
  const [stepIndex, setStepIndex] = useState(0);
  const [goals, setGoals] = useState<FinancialGoal[]>([]);
  const [income, setIncome] = useState<number | null>(null);
  const [frequency, setFrequency] = useState<ReminderFrequency | null>(null);
  const [countryCode, setCountryCode] = useState('br');
  const [state, setState] = useState('');
  const [city, setCity] = useState('');
  const [language, setLanguage] = useState('pt-BR');
  const [error, setError] = useState('');
  const reachedSummary = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const step: BriefingStep = BRIEFING_STEPS[stepIndex];

  const clearTimer = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  useEffect(() => {
    if (step === 'summary') {
      reachedSummary.current = true;
    }
  }, [step]);

  // After editing an answer from the summary, go straight back to it.
  const advance = useCallback(() => {
    clearTimer();
    const summaryIndex = BRIEFING_STEPS.length - 1;
    setStepIndex((index) => (reachedSummary.current ? summaryIndex : Math.min(index + 1, summaryIndex)));
  }, [clearTimer]);

  const advanceSoon = () => {
    clearTimer();
    timer.current = setTimeout(advance, AUTO_ADVANCE_MS);
  };

  const back = () => {
    clearTimer();
    setStepIndex((index) => Math.max(index - 1, 0));
  };

  const goTo = (target: BriefingStep) => {
    clearTimer();
    setStepIndex(BRIEFING_STEPS.indexOf(target));
  };

  const submit = () => {
    if (goals.length === 0) {
      goTo('goal');
      return;
    }
    setError('');
    updateMutation.mutate(
      {
        financial_goals: goals,
        monthly_income: income === null ? null : income.toFixed(2),
        reminder_frequency: frequency ?? '',
        country: COUNTRIES.find((item) => item.code === countryCode)?.name,
        state: countryCode === 'br' ? state : '',
        city: city.trim(),
        language,
        complete_briefing: true,
      },
      { onError: () => setError('Não consegui salvar agora. Tente de novo.') },
    );
  };

  return {
    step,
    stepIndex,
    goals,
    income,
    frequency,
    countryCode,
    state,
    city,
    language,
    error,
    isSaving: updateMutation.isPending,
    toggleGoal: (value: FinancialGoal) => {
      setGoals((current) =>
        current.includes(value) ? current.filter((item) => item !== value) : [...current, value],
      );
    },
    selectFrequency: (value: ReminderFrequency) => {
      setFrequency(value);
      advanceSoon();
    },
    setIncome,
    setCity,
    setLanguage,
    // A state or city only makes sense inside the previously chosen parent.
    setCountry: (code: string) => {
      if (code !== countryCode) {
        setCountryCode(code);
        setState('');
        setCity('');
      }
    },
    setState: (uf: string) => {
      if (uf !== state) {
        setState(uf);
        setCity('');
      }
    },
    skipIncome: () => {
      setIncome(null);
      advance();
    },
    skipFrequency: () => {
      setFrequency(null);
      advance();
    },
    skipLocation: () => {
      setState('');
      setCity('');
      advance();
    },
    advance,
    back,
    goTo,
    submit,
  };
}

export type BriefingFlow = ReturnType<typeof useBriefingFlow>;
