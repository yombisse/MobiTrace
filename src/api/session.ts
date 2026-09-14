import apiClient from './client';
import { Agent } from '../store/useSessionStore';

export async function getCurrentAgent(): Promise<Agent> {
  const response = await apiClient.get<Agent>('/api/user');
  return response.data;
}
