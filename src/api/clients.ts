import { apiClient } from './client';

export interface ClientLookupResult {
  found: boolean;
  client: {
    id: string;
    telephone: string;
    nom: string;
    prenoms: string;
  } | null;
}

export async function lookupClient(telephone: string): Promise<ClientLookupResult> {
  const response = await apiClient.get('/clients/lookup', {
    params: { telephone },
  });
  return response.data.data;
}