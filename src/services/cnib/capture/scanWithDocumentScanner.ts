import { launchScanner, ScanResult } from '@dariyd/react-native-document-scanner';
import { deleteCnibFile } from '../../../utils/cnibFiles';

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
export async function scanWithDocumentScanner(): Promise<ScanDocumentResult> {
  try {
    const result: ScanResult = await launchScanner({
      quality: 0.85,
      pageLimit: 1,
      galleryImportAllowed: false,
      scannerMode: 'full',
      maxWidth: 2000,
      maxHeight: 2000,
    });

    if (result.didCancel) {
      return {
        uri: '',
        width: 0,
        height: 0,
        cancelled: true,
      };
    }

    if (result.error) {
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
