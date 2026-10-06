import { useState } from 'react';
import { Alert } from 'react-native';
import { prepareForOcr } from '../services/cnib/capture/prepareImage';
import { CNIBExtractionService } from '../services/cnib/CNIBExtractionService';
import { CNIBExtractionResult, ExtractionError } from '../services/cnib/types';

type ScanState = 'idle' | 'capturing' | 'analysing' | 'done' | 'error';

interface UseCardScanReturn {
  state: ScanState;
  error: string | null;
  processImage: (uri: string) => Promise<CNIBExtractionResult | null>;
  reset: () => void;
}

export function useCardScan(): UseCardScanReturn {
  const [state, setState] = useState<ScanState>('idle');
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setState('idle');
    setError(null);
  };

  const processImage = async (uri: string): Promise<CNIBExtractionResult | null> => {
    setState('analysing');
    setError(null);

    try {
      // Prepare image for OCR
      const preparedUri = await prepareForOcr(uri);

      // Extract data
      const result = await CNIBExtractionService.extractFromCard({
        rectoUri: preparedUri,
      });

      // Check if any field was found
      const hasAnyData =
        result.nom.value ||
        result.prenoms.value ||
        result.dateNaissance.value ||
        result.numeroPiece.value ||
        result.dateDelivrance.value ||
        result.dateExpiration.value;

      if (!hasAnyData) {
        Alert.alert('Erreur', 'Aucun champ n\'a pu être extrait de la pièce. Veuillez réessayer.');
        setState('error');
        setError('Aucun champ extrait');
        return null;
      }

      setState('done');
      return result;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur inconnue';
      console.error('Card scan error:', err);

      if (err instanceof ExtractionError) {
        Alert.alert('Erreur', `Échec de l'OCR: ${message}`);
      } else {
        Alert.alert('Erreur', 'Une erreur est survenue lors de l\'analyse de la pièce.');
      }

      setState('error');
      setError(message);
      return null;
    }
  };

  return {
    state,
    error,
    processImage,
    reset,
  };
}
