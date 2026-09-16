import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { lookupClient } from '../api/clients';

export function useClientLookup(telephone: string) {
  const [debouncedTelephone, setDebouncedTelephone] = useState(telephone);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedTelephone(telephone);
    }, 400);

    return () => clearTimeout(timer);
  }, [telephone]);

  return useQuery({
    queryKey: ['clientLookup', debouncedTelephone],
    queryFn: () => lookupClient(debouncedTelephone),
    enabled: debouncedTelephone.length >= 8,
  });
}
