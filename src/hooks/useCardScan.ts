import { useState } from 'react';
import { Platform } from 'react-native';
import RNFS from 'react-native-blob-util';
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
  processImage: (uri: string, face: ScanFace, scanId?: string, typeHint?: 'CNIB' | 'CIB-AES' | null) => Promise<CardScanOutcome>;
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
    typeHint?: 'CNIB' | 'CIB-AES' | null,
  ): Promise<CardScanOutcome> => {
    setState('analysing');
    setError(null);

    let preparedUri: string | null = null;
    let thumbnailUri: string | null = null;
    let ocrStarted = false;
    try {
      // Log input URI and check if file exists
      if (__DEV__) {
        console.log(`[CNIB-DIAG] ${scanId} processImage input URI: ${uri}`);
        const path = uri.startsWith('file://') ? uri.substring(7) : uri;
        try {
          const stat = await RNFS.fs.stat(path);
          console.log(`[CNIB-DIAG] ${scanId} processImage file exists: true, size: ${stat.size} bytes`);
        } catch (error) {
          console.log(`[CNIB-DIAG] ${scanId} processImage file exists: false, error: ${error instanceof Error ? error.message : String(error)}`);
        }
      }

      // Prepare image for OCR
      await logCnibImageMetadata(scanId, 'input', uri);
      if (Platform.OS === 'android') {
        // Check if file exists before prepareCnibImage
        const path = uri.startsWith('file://') ? uri.substring(7) : uri;
        try {
          const exists = await RNFS.fs.exists(path);
          if (!exists) {
            throw new Error('Image introuvable : le fichier a été supprimé avant le traitement');
          }
        } catch (error) {
          throw new Error(`Impossible de vérifier l'existence du fichier : ${error instanceof Error ? error.message : String(error)}`);
        }

        const prepared = await runCnibDiagnosticStage(scanId, 'prepare_image', () => prepareCnibImage(uri));
        preparedUri = prepared.uri;
        thumbnailUri = prepared.thumbnailUri;
        if (uri !== preparedUri) {
          await deleteCnibFile(uri, 'after prepareCnibImage');
        }
      } else {
        preparedUri = await runCnibDiagnosticStage(scanId, 'prepare_image', () => prepareForOcr(uri));
      }
      if (!preparedUri) throw new Error('Image non préparée');
      const readyUri = preparedUri;
      await logCnibImageMetadata(scanId, 'prepared', readyUri);

      // Extract data
      ocrStarted = true;
      const result = await runCnibDiagnosticStage(scanId, 'ocr_and_parse', () =>
        CNIBExtractionService.extractFromCard({
          rectoUri: face === 'recto' ? readyUri : undefined,
          versoUri: face === 'verso' ? readyUri : undefined,
          scanId,
          typeHint: face === 'verso' ? typeHint : undefined,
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
      if (__DEV__) {
        console.error('[CNIB-OCR] Card scan failed:', err instanceof Error
          ? { name: err.name, message: err.message, code: 'code' in err ? err.code : undefined }
          : err);
      }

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
      return {
        result: null,
        error: userMessage,
        thumbnailUri: thumbnailUri ?? (!ocrStarted ? uri : undefined),
      };
    } finally {
      if (Platform.OS === 'android') {
        await deletePreparedCnibImage(preparedUri);
        if (ocrStarted) {
          await deleteCnibFile(uri, 'after OCR completed');
        }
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
