import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator, Alert, TouchableOpacity, Platform } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useTheme } from '../../theme';
import { Button } from '../../components/ui/Button';
import { useQuery } from '@tanstack/react-query';
import CaisseSessionsService, { SessionBilanData } from '../../services/CaisseSessionsService';
import { FileDown, ChevronLeft } from 'lucide-react-native';
import dayjs from 'dayjs';
import 'dayjs/locale/fr';
import RNFS from 'react-native-blob-util';
import * as Keychain from 'react-native-keychain';

dayjs.locale('fr');

export function SessionDetailScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { colors, spacing, typography } = useTheme();
  
  const params = route.params as any;
  const sessionId = params?.sessionId;

  const [isExporting, setIsExporting] = useState(false);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['session-bilan', sessionId],
    queryFn: () => CaisseSessionsService.getBilan(sessionId),
    enabled: !!sessionId,
  });

  const formatAmount = (amount: number | null): string => {
    if (amount === null) return '0';
    return Math.abs(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  };

  const formatDate = (dateString: string): string => {
    return dayjs(dateString).format('DD MMM YYYY');
  };

  const formatDateTime = (dateString: string): string => {
    const formatted = dayjs(dateString).format('dddd D MMMM YYYY [à] HH:mm');
    return formatted.charAt(0).toUpperCase() + formatted.slice(1);
  };

  const handleExportPdf = async () => {
    if (!sessionId) return;

    setIsExporting(true);
    try {
      // 1. Télécharger le PDF
      const tempFilePath = await CaisseSessionsService.exportSessionPdf(sessionId);

      // 2. Déterminer le nom de fichier final
      const fileName = `bilan-session-${sessionId}.pdf`;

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

      Alert.alert(
        'Export réussi',
        'Le PDF a été téléchargé et ouvert avec succès.',
        [
          { text: 'OK', onPress: () => {} }
        ]
      );
    } catch (error: any) {
      console.error('Erreur export PDF:', error);
      
      // Gestion des erreurs par statut HTTP
      if (error && typeof error === 'object' && 'status' in error) {
        const exportError = error as { status: number; message: string };

        switch (exportError.status) {
          case 401:
            await Keychain.resetGenericPassword();
            Alert.alert('Session expirée', 'Veuillez vous reconnecter.');
            break;
          case 403:
            Alert.alert('Erreur', exportError.message || 'Cette session ne vous appartient pas.');
            break;
          case 404:
            Alert.alert('Erreur', 'Service d\'export indisponible. Veuillez réessayer plus tard.');
            break;
          case 500:
            Alert.alert('Erreur', 'Une erreur serveur est survenue. Veuillez réessayer.');
            break;
          default:
            Alert.alert('Erreur', exportError.message || 'Une erreur inattendue est survenue.');
        }
      } else {
        Alert.alert('Erreur', 'Vérifiez votre connexion internet et réessayez.');
      }
    } finally {
      setIsExporting(false);
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.forest} />
      </View>
    );
  }

  if (isError || !data) {
    return (
      <View style={[styles.errorContainer, { backgroundColor: colors.background }]}>
        <Text style={[typography.body, { color: colors.inkFaint }]}>Impossible de charger le bilan</Text>
        <Button
          variant="primary"
          label="Réessayer"
          onPress={() => refetch()}
          style={{ marginTop: spacing.md }}
        />
      </View>
    );
  }

  const { session, resume } = data;
  const hasEcartFloat = session.ecart_float !== 0;
  const hasEcartCash = session.ecart_cash !== 0;
  const hasEcart = hasEcartFloat || hasEcartCash;
  const hasEcartOuvertureFloat = session.ecart_float_ouverture !== null && session.ecart_float_ouverture !== 0;
  const hasEcartOuvertureCash = session.ecart_cash_ouverture !== null && session.ecart_cash_ouverture !== 0;
  const hasEcartOuverture = hasEcartOuvertureFloat || hasEcartOuvertureCash;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <ChevronLeft size={24} color={colors.ink} />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={[typography.h1, { color: colors.ink, fontWeight: '700', fontSize: 24 }]}>
            Bilan de session
          </Text>
          <Text style={[typography.caption, { color: colors.inkSoft, marginTop: 4 }]}>
            {session.reseau.nom} · {formatDate(session.date)}
          </Text>
        </View>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Horaires */}
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          <Text style={[typography.h2, { color: colors.ink, fontWeight: '700', marginBottom: 12 }]}>
            Horaires
          </Text>
          <View style={styles.row}>
            <Text style={[typography.caption, { color: colors.inkSoft }]}>Ouverture</Text>
            <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
              {formatDateTime(session.ouverte_at)}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={[typography.caption, { color: colors.inkSoft }]}>Clôture</Text>
            <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
              {session.cloturee_at ? formatDateTime(session.cloturee_at) : '-'}
            </Text>
          </View>
        </View>

        {/* Écart d'ouverture */}
        {hasEcartOuverture && (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
            <Text style={[typography.h2, { color: colors.ink, fontWeight: '700', marginBottom: 12 }]}>
              Écart avec la dernière clôture
            </Text>
            <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: 8 }]}>
              (déclaré − dernier solde compté)
            </Text>
            {hasEcartOuvertureFloat && (
              <View style={styles.row}>
                <Text style={[typography.caption, { color: colors.inkSoft }]}>Float</Text>
                <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
                  {(session.ecart_float_ouverture || 0) > 0 ? '+' : ''}{formatAmount(session.ecart_float_ouverture || 0)} FCFA
                </Text>
              </View>
            )}
            {hasEcartOuvertureCash && (
              <View style={styles.row}>
                <Text style={[typography.caption, { color: colors.inkSoft }]}>Cash</Text>
                <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
                  {(session.ecart_cash_ouverture || 0) > 0 ? '+' : ''}{formatAmount(session.ecart_cash_ouverture || 0)} FCFA
                </Text>
              </View>
            )}
            {session.justification_ouverture && (
              <View style={[styles.justificationBox, { backgroundColor: colors.brickSoft, borderColor: colors.brick, marginTop: 8 }]}>
                <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: 4 }]}>Justification</Text>
                <Text style={[typography.body, { color: colors.ink }]}>
                  {session.justification_ouverture}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Résumé */}
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          <Text style={[typography.h2, { color: colors.ink, fontWeight: '700', marginBottom: 12 }]}>
            Résumé
          </Text>
          <View style={styles.row}>
            <Text style={[typography.caption, { color: colors.inkSoft }]}>Transactions</Text>
            <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
              {resume.nombre_transactions}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={[typography.caption, { color: colors.inkSoft }]}>Dépôts</Text>
            <Text style={[typography.body, { color: colors.forestDeep, fontWeight: '600' }]}>
              + {formatAmount(resume.total_depots)} FCFA
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={[typography.caption, { color: colors.inkSoft }]}>Retraits</Text>
            <Text style={[typography.body, { color: colors.brick, fontWeight: '600' }]}>
              - {formatAmount(resume.total_retraits)} FCFA
            </Text>
          </View>
          {resume.nombre_ajustements > 0 && (
            <>
              <View style={styles.row}>
                <Text style={[typography.caption, { color: colors.inkSoft }]}>Ajustements</Text>
                <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
                  {resume.nombre_ajustements}
                </Text>
              </View>
              {resume.total_ajustements_float !== 0 && (
                <View style={styles.row}>
                  <Text style={[typography.caption, { color: colors.inkSoft }]}>Ajustements Float</Text>
                  <Text style={[typography.body, { color: colors.amber, fontWeight: '600' }]}>
                    {resume.total_ajustements_float > 0 ? '+' : ''}{formatAmount(resume.total_ajustements_float)} FCFA
                  </Text>
                </View>
              )}
              {resume.total_ajustements_cash !== 0 && (
                <View style={styles.row}>
                  <Text style={[typography.caption, { color: colors.inkSoft }]}>Ajustements Cash</Text>
                  <Text style={[typography.body, { color: colors.amber, fontWeight: '600' }]}>
                    {resume.total_ajustements_cash > 0 ? '+' : ''}{formatAmount(resume.total_ajustements_cash)} FCFA
                  </Text>
                </View>
              )}
            </>
          )}
        </View>

        {/* Float */}
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          <Text style={[typography.h2, { color: colors.ink, fontWeight: '700', marginBottom: 12 }]}>
            Float
          </Text>
          <View style={styles.row}>
            <Text style={[typography.caption, { color: colors.inkSoft }]}>Solde ouverture</Text>
            <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
              {formatAmount(session.solde_float_ouverture)} FCFA
            </Text>
          </View>
          {session.solde_float_theorique !== null && (
            <View style={styles.row}>
              <Text style={[typography.caption, { color: colors.inkSoft }]}>Attendu (théorique)</Text>
              <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
                {formatAmount(session.solde_float_theorique)} FCFA
              </Text>
            </View>
          )}
          {session.solde_float_reel !== null && (
            <View style={styles.row}>
              <Text style={[typography.caption, { color: colors.inkSoft }]}>Compté (réel)</Text>
              <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
                {formatAmount(session.solde_float_reel)} FCFA
              </Text>
            </View>
          )}
          {hasEcartFloat && session.ecart_float !== null && (
            <View style={[styles.ecartBox, { backgroundColor: session.ecart_float > 0 ? colors.brickSoft : colors.mint, marginTop: 8 }]}>
              <Text style={[typography.caption, { color: session.ecart_float > 0 ? colors.brick : colors.forestDeep, fontWeight: '600' }]}>
                Écart : {session.ecart_float > 0 ? '+' : ''}{formatAmount(session.ecart_float)} FCFA
              </Text>
            </View>
          )}
        </View>

        {/* Cash */}
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          <Text style={[typography.h2, { color: colors.ink, fontWeight: '700', marginBottom: 12 }]}>
            Cash
          </Text>
          <View style={styles.row}>
            <Text style={[typography.caption, { color: colors.inkSoft }]}>Solde ouverture</Text>
            <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
              {formatAmount(session.solde_cash_ouverture)} FCFA
            </Text>
          </View>
          {session.solde_cash_theorique !== null && (
            <View style={styles.row}>
              <Text style={[typography.caption, { color: colors.inkSoft }]}>Attendu (théorique)</Text>
              <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
                {formatAmount(session.solde_cash_theorique)} FCFA
              </Text>
            </View>
          )}
          {session.solde_cash_reel !== null && (
            <View style={styles.row}>
              <Text style={[typography.caption, { color: colors.inkSoft }]}>Compté (réel)</Text>
              <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
                {formatAmount(session.solde_cash_reel)} FCFA
              </Text>
            </View>
          )}
          {hasEcartCash && session.ecart_cash !== null && (
            <View style={[styles.ecartBox, { backgroundColor: session.ecart_cash > 0 ? colors.brickSoft : colors.mint, marginTop: 8 }]}>
              <Text style={[typography.caption, { color: session.ecart_cash > 0 ? colors.brick : colors.forestDeep, fontWeight: '600' }]}>
                Écart : {session.ecart_cash > 0 ? '+' : ''}{formatAmount(session.ecart_cash)} FCFA
              </Text>
            </View>
          )}
        </View>

        {/* Justification si écart */}
        {hasEcart && session.justification && (
          <View style={[styles.justificationBox, { backgroundColor: colors.brickSoft, borderColor: colors.brick }]}>
            <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: 4 }]}>Justification</Text>
            <Text style={[typography.body, { color: colors.ink }]}>
              {session.justification}
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Bouton export sticky */}
      <View style={[styles.footer, { backgroundColor: colors.surface, borderTopColor: colors.line }]}>
        <Button
          variant="primary"
          label="Exporter en PDF"
          iconLeft={<FileDown size={20} color={colors.surface} />}
          onPress={handleExportPdf}
          disabled={isExporting}
          iconRight={isExporting ? <ActivityIndicator size="small" color={colors.surface} /> : undefined}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  backButton: {
    marginRight: 12,
  },
  headerContent: {
    flex: 1,
  },
  scrollView: { flex: 1 },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  card: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  ecartBox: {
    borderRadius: 8,
    padding: 8,
    marginTop: 8,
  },
  justificationBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  footer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
});
