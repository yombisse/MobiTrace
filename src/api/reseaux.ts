import apiClient from './client';

export interface Reseau {
  id: string;
  nom: string;
  code: string;
  logo: string | null;
}

export async function getReseaux(): Promise<Reseau[]> {
  const response = await apiClient.get<{ data: Reseau[] }>('/reseaux');
  return response.data.data;
}
