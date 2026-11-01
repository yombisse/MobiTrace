import { useState } from 'react';
import { Platform } from 'react-native';
import { prepareForOcr } from '../services/cnib/capture/prepareImage';
import { prepareCnibImage, deletePreparedCnibImage } from '../services/cnib/capture/boundedImage';
import { CNIBExtractionService } from '../services/cnib/CNIBExtractionService';
import { CNIBExtractionResult, ExtractionError } from '../services/cnib/types';
import { deleteCnibFile } from '../utils/cnibFiles';
import {
  createCnibScanId,
  logCnibImageMetadata,
  runCnibDiagnosticStage,
} from '../services/cnib/diagnostics';

type ScanFace = 'recto' | 'verso';

type ScanState = 'idle' | 'capturing' | 'analysing' | 'done' | 'error';

interface UseCardScanReturn {
  state: ScanState;
  error: string | null;
  processImage: (uri: string, face: ScanFace, scanId?: string) => Promise<CardScanOutcome>;
  reset: () => void;
}

export interface CardScanOutcome {
  result: CNIBExtractionResult | null;
  error: string | null;
  thumbnailUri?: string;
}

export function useCardScan(): UseCardScanReturn {
  const [state, setState] = useState<ScanState>('idle');
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setState('idle');
    setError(null);
  };

  const processImage = async (
    uri: string,
    face: ScanFace,
    scanId = createCnibScanId(),
  ): Promise<CardScanOutcome> => {
    setState('analysing');
    setError(null);

    let preparedUri: string | null = null;
    let thumbnailUri: string | null = null;
    try {
      // Prepare image for OCR
      await logCnibImageMetadata(scanId, 'input', uri);
      if (Platform.OS === 'android') {
        const prepared = await runCnibDiagnosticStage(scanId, 'prepare_image', () => prepareCnibImage(uri));
        preparedUri = prepared.uri;
        thumbnailUri = prepared.thumbnailUri;
        if (uri !== preparedUri) await deleteCnibFile(uri);
      } else {
        preparedUri = await runCnibDiagnosticStage(scanId, 'prepare_image', () => prepareForOcr(uri));
      }
      if (!preparedUri) throw new Error('Image non préparée');
      const readyUri = preparedUri;
      await logCnibImageMetadata(scanId, 'prepared', readyUri);

      // Extract data
      const result = await runCnibDiagnosticStage(scanId, 'ocr_and_parse', () =>
        CNIBExtractionService.extractFromCard({
          rectoUri: face === 'recto' ? readyUri : undefined,
          versoUri: face === 'verso' ? readyUri : undefined,
          scanId,
          // This workflow currently scans the AES verso independently of the recto.
          typeHint: face === 'verso' ? 'CIB-AES' : undefined,
        })
      );

      // Check if any field was found
      const hasAnyData =
        result.nom.value ||
        result.prenoms.value ||
        result.dateNaissance.value ||
        result.nationalite.value ||
        result.numeroPiece.value ||
        result.dateDelivrance.value ||
        result.dateExpiration.value;

      if (!hasAnyData) {
        const message = `Aucune information exploitable n'a été extraite du ${face}. Vérifiez la face scannée et réessayez.`;
        setState('error');
        setError(message);
        return { result: null, error: message, thumbnailUri: thumbnailUri ?? undefined };
      }

      setState('done');
      return { result, error: null, thumbnailUri: thumbnailUri ?? undefined };
    } catch (err) {
      if (__DEV__) console.error('[CNIB-OCR] Card scan failed:', err instanceof Error ? err.name : 'UnknownError');

      const nativeMessage = err instanceof Error ? err.message.toLowerCase() : '';
      const userMessage = err instanceof ExtractionError
        ? 'Le moteur OCR n’a pas pu analyser cette image. Reprenez la photo et réessayez.'
        : nativeMessage.includes('format')
          ? 'Ce format d’image n’est pas pris en charge. Choisissez une autre image ou utilisez le scanner.'
          : nativeMessage.includes('illisible')
            ? 'Image illisible. Choisissez une autre image ou utilisez le scanner.'
            : nativeMessage.includes('mémoire')
              ? 'Mémoire insuffisante pour lire cette image. Essayez une image plus petite ou utilisez le scanner.'
              : 'Échec de lecture de l’image. Réessayez ou utilisez le scanner.';
      setState('error');
      setError(userMessage);
      return { result: null, error: userMessage, thumbnailUri: thumbnailUri ?? undefined };
    } finally {
      if (Platform.OS === 'android') {
        await deletePreparedCnibImage(preparedUri);
        await deleteCnibFile(uri);
      }
    }
  };

  return {
    state,
    error,
    processImage,
    reset,
  };
}
