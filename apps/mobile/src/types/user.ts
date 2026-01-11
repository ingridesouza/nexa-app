export type User = {
  id: string;
  email: string;
  full_name?: string | null;
  nickname?: string | null;
  phone_number?: string | null;
  country?: string | null;
  bio?: string | null;
  avatar_url?: string | null;
  birth_date?: string | null;
  timezone?: string | null;
  created_at: string;
  updated_at: string;
};
