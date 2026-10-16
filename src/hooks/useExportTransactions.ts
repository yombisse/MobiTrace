import { useState } from 'react';
import { Platform } from 'react-native';
import { exportTransactionsPdf, ExportPdfError } from '../api/transactions';
import RNFS from 'react-native-blob-util';
import * as Keychain from 'react-native-keychain';

export function useExportTransactions() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const exportPdf = async (params: { debut: string; fin: string; reseau_id?: string }) => {
    if (loading) return; // Empêcher les doubles appuis

    setLoading(true);
    setError(null);

    try {
      // 1. Télécharger le PDF
      const tempFilePath = await exportTransactionsPdf(params);

      // 2. Déterminer le nom de fichier final
      const fileName = `releve-transactions_${params.debut}_${params.fin}.pdf`;

      // 3. Copier vers le stockage approprié selon la plateforme
      let finalPath: string;

      if (Platform.OS === 'android') {
        // Android : copier vers Téléchargements
        const downloadDir = RNFS.fs.dirs.DownloadDir;
        finalPath = `${downloadDir}/${fileName}`;
        await RNFS.fs.cp(tempFilePath, finalPath);
      } else {
        // iOS : copier vers Documents
        const documentsDir = RNFS.fs.dirs.DocumentDir;
        finalPath = `${documentsDir}/${fileName}`;
        await RNFS.fs.cp(tempFilePath, finalPath);
      }

      // 4. Ouvrir le PDF
      if (Platform.OS === 'android') {
        await RNFS.android.actionViewIntent(finalPath, 'application/pdf');
      } else {
        await RNFS.ios.openDocument(finalPath);
      }

      // 5. Supprimer le fichier temporaire si possible
      try {
        await RNFS.fs.unlink(tempFilePath);
      } catch (e) {
        // Ignorer l'erreur de suppression
      }

      return { success: true, filePath: finalPath };
    } catch (err) {
      // Gestion des erreurs par statut HTTP
      if (err && typeof err === 'object' && 'status' in err) {
        const exportError = err as ExportPdfError;

        switch (exportError.status) {
          case 401:
            // Même comportement que les intercepteurs d'apiClient
            await Keychain.resetGenericPassword();
            setError('Session expirée. Veuillez vous reconnecter.');
            break;
          case 422:
            setError(exportError.message);
            break;
          case 404:
            setError('Service d\'export indisponible. Veuillez réessayer plus tard.');
            break;
          case 500:
            setError('Une erreur serveur est survenue. Veuillez réessayer.');
            break;
          default:
            setError('Une erreur inattendue est survenue.');
        }
      } else {
        // Erreur réseau ou timeout
        setError('Vérifiez votre connexion internet et réessayez.');
      }

      throw err;
    } finally {
      setLoading(false);
    }
  };

  return { exportPdf, loading, error };
}
