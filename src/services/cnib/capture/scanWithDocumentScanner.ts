import { launchScanner, ScanResult } from '@dariyd/react-native-document-scanner';
import { CNIB_MAX_LONG_SIDE } from './boundedImage';
import {
  createCnibScanId,
  logCnibDiagnosticEvent,
  logCnibImageMetadata,
  runCnibDiagnosticStage,
} from '../diagnostics';

export interface ScanDocumentResult {
  uri: string;
  width: number;
  height: number;
  cancelled: boolean;
  error?: string;
}

/**
 * Lance le scanner de document ML Kit pour capturer une carte d'identité.
 * Options configurées pour une seule page et qualité optimale pour l'OCR.
 */
export async function scanWithDocumentScanner(scanId = createCnibScanId()): Promise<ScanDocumentResult> {
  try {
    const result: ScanResult = await runCnibDiagnosticStage(scanId, 'document_scanner', () =>
      launchScanner({
        quality: 0.85,
        pageLimit: 1,
        galleryImportAllowed: false,
        scannerMode: 'full',
        maxWidth: CNIB_MAX_LONG_SIDE,
        maxHeight: CNIB_MAX_LONG_SIDE,
      })
    );

    if (result.didCancel) {
      logCnibDiagnosticEvent(scanId, 'scan_cancelled', { stage: 'document_scanner' });
      return {
        uri: '',
        width: 0,
        height: 0,
        cancelled: true,
      };
    }

    if (result.error) {
      logCnibDiagnosticEvent(scanId, 'scan_error', { stage: 'document_scanner', errorType: 'ScannerError' });
      return {
        uri: '',
        width: 0,
        height: 0,
        cancelled: false,
        error: result.errorMessage || 'Erreur inconnue du scanner',
      };
    }

    if (!result.images || result.images.length === 0) {
      return {
        uri: '',
        width: 0,
        height: 0,
        cancelled: false,
        error: 'Aucune image scannée',
      };
    }

    const image = result.images[0];
    await logCnibImageMetadata(scanId, 'document_scanner_result', image.uri);
    return {
      uri: image.uri,
      width: image.width,
      height: image.height,
      cancelled: false,
    };
  } catch (error) {
    return {
      uri: '',
      width: 0,
      height: 0,
      cancelled: false,
      error: error instanceof Error ? error.message : 'Erreur lors du lancement du scanner',
    };
  }
}
