export type FinancialGoal = 'save' | 'debt' | 'organize' | 'invest' | 'other';

export type ReminderFrequency = 'daily' | 'weekly' | 'monthly';

export type User = {
  id: string;
  email: string;
  full_name?: string | null;
  nickname?: string | null;
  phone_number?: string | null;
  country?: string | null;
  state?: string | null;
  city?: string | null;
  language?: string | null;
  bio?: string | null;
  avatar_url?: string | null;
  birth_date?: string | null;
  timezone?: string | null;
  monthly_income?: string | null;
  financial_goals?: FinancialGoal[];
  reminder_frequency?: ReminderFrequency | '' | null;
  briefing_completed_at?: string | null;
  created_at: string;
  updated_at: string;
};
