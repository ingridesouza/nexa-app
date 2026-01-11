import type { User } from '../types/user';
import { api } from './api';

export type UpdateMePayload = {
  full_name?: string;
  nickname?: string;
  phone_number?: string;
  country?: string;
  bio?: string;
  avatar_url?: string;
  birth_date?: string | null;
  timezone?: string;
};

export async function fetchMe(): Promise<User> {
  const response = await api.get<User>('/api/v1/me');
  return response.data;
}

export async function updateMe(payload: UpdateMePayload): Promise<User> {
  const response = await api.patch<User>('/api/v1/me', payload);
  return response.data;
}
