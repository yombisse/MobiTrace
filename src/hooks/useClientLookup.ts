import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import ClientService from '../services/ClientService';

export function useClientLookup(telephone: string) {
  const [debouncedTelephone, setDebouncedTelephone] = useState('');

  useEffect(() => {
    console.log('🔍 useClientLookup telephone changed:', telephone);
    const timer = setTimeout(() => {
      setDebouncedTelephone(telephone);
    }, 500);

    return () => clearTimeout(timer);
  }, [telephone]);

  // Nettoyer le numéro: enlever espaces et caractères non-numériques
  const cleanTelephone = debouncedTelephone.replace(/\D/g, '');
  console.log('🔍 Clean telephone:', cleanTelephone, 'Length:', cleanTelephone.length);

  return useQuery({
    queryKey: ['clientLookup', cleanTelephone],
    queryFn: () => {
      console.log('🔍 Calling lookupClient with:', cleanTelephone);
      return ClientService.lookupClient(cleanTelephone);
    },
    enabled: cleanTelephone.length >= 8,
    refetchOnWindowFocus: false,
  });
}
