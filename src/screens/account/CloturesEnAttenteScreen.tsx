import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, Text, ActivityIndicator, RefreshControl } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useTheme } from '../../theme';
import { AppHeader } from '../../components/layout/AppHeader';
import { CloturerCaisseBottomSheet } from '../../components/modals';
import { useCaisseDashboard } from '../../hooks/useCaisseDashboard';
import { Clock, AlertTriangle } from 'lucide-react-native';
import dayjs from 'dayjs';
import 'dayjs/locale/fr';

dayjs.locale('fr');

interface CaisseSession {
  reseau: {
    id: string;
    nom: string;
    code: string;
  };
  statut: 'ouverte' | 'cloturee' | 'inexistante';
  session_id: string | null;
  created_at?: string;
}

export function CloturesEnAttenteScreen() {
  const navigation = useNavigation();
  const { colors, spacing, typography } = useTheme();
  const { data: caisseData, sessionsEnAttente, isLoading, refetch } = useCaisseDashboard();
  const [selectedSession, setSelectedSession] = useState<CaisseSession | null>(null);
  const [showClotureSheet, setShowClotureSheet] = useState(false);
  const [soldeTheorique, setSoldeTheorique] = useState({ solde_float: 0, solde_cash: 0 });

  const handleRefresh = () => {
    refetch();
  };

  const handleSessionPress = (session: CaisseSession) => {
    // Trouver le solde correspondant à ce réseau dans caisseData
    const reseauData = caisseData?.find((item) => item.reseau.id === session.reseau.id);
    if (reseauData) {
      setSoldeTheorique({
        solde_float: reseauData.solde_float,
        solde_cash: reseauData.solde_cash,
      });
    }
    setSelectedSession(session);
    setShowClotureSheet(true);
  };

  const handleCloturee = () => {
    setShowClotureSheet(false);
    setSelectedSession(null);
    refetch();
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    return dayjs(dateString).format('DD MMMM YYYY');
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.forest} />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AppHeader
        title="Clôtures en attente"
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={handleRefresh}
            tintColor={colors.forest}
            colors={[colors.forest]}
          />
        }
      >
        {sessionsEnAttente.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={[styles.emptyIcon, { backgroundColor: colors.mint }]}>
              <Clock size={32} color={colors.forestDeep} />
            </View>
            <Text style={[typography.h2, { color: colors.ink, fontWeight: '700', marginTop: 16 }]}>
              Aucune clôture en attente
            </Text>
            <Text style={[typography.caption, { color: colors.inkSoft, marginTop: 8, textAlign: 'center' }]}>
              Toutes les sessions sont à jour
            </Text>
          </View>
        ) : (
          <View style={styles.sessionList}>
            {sessionsEnAttente.map((session) => (
              <View
                key={session.session_id || session.reseau.id}
                style={[styles.sessionCard, { backgroundColor: colors.surface, borderColor: colors.line }]}
              >
                <View style={styles.sessionHeader}>
                  <View style={styles.sessionInfo}>
                    <Text style={[typography.h2, { color: colors.ink, fontWeight: '700' }]}>
                      {session.reseau.nom}
                    </Text>
                    <Text style={[typography.caption, { color: colors.inkSoft, marginTop: 4 }]}>
                      {formatDate(session.created_at)}
                    </Text>
                  </View>
                  <View style={[
                    styles.statusBadge,
                    { backgroundColor: session.statut === 'ouverte' ? colors.amberSoft : colors.brickSoft }
                  ]}>
                    <AlertTriangle size={16} color={session.statut === 'ouverte' ? colors.amber : colors.brick} />
                    <Text style={[
                      typography.micro,
                      { color: session.statut === 'ouverte' ? colors.amber : colors.brick, fontWeight: '600', marginLeft: 4 }
                    ]}>
                      {session.statut === 'ouverte' ? 'Ouverte' : 'Clôturée'}
                    </Text>
                  </View>
                </View>

                <View style={styles.sessionFooter}>
                  <Text style={[typography.caption, { color: colors.inkSoft }]}>
                    Session ID: {session.session_id?.slice(0, 8)}...
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {selectedSession && (
        <CloturerCaisseBottomSheet
          session={selectedSession}
          soldeTheorique={soldeTheorique}
          visible={showClotureSheet}
          onClose={() => {
            setShowClotureSheet(false);
            setSelectedSession(null);
          }}
          onCloturee={handleCloturee}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 24,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 64,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sessionList: {
    gap: 12,
  },
  sessionCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
  },
  sessionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  sessionInfo: {
    flex: 1,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  sessionFooter: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
});
