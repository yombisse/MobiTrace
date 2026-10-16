import apiClient from './client';
import { Reseau, CreateReseauRequest, UpdateReseauRequest } from './types';

export async function getReseaux(): Promise<Reseau[]> {
  const response = await apiClient.get<{ success: boolean; data: Reseau[] }>('/reseaux');
  return response.data.data;
}

export async function createReseau(data: CreateReseauRequest): Promise<Reseau> {
  const response = await apiClient.post<{ data: Reseau }>('/reseaux', data);
  return response.data.data;
}

export async function updateReseau(id: string, data: UpdateReseauRequest): Promise<Reseau> {
  const response = await apiClient.patch<{ data: Reseau }>(`/reseaux/${id}`, data);
  return response.data.data;
}

export type { Reseau, CreateReseauRequest, UpdateReseauRequest };
