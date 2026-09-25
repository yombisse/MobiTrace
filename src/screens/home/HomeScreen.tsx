import React, { useRef, useState } from 'react';
import { View, ScrollView, StyleSheet, Text, ActivityIndicator, Pressable, RefreshControl } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../theme';
import { Button } from '../../components/ui/Button';
import { TransactionListItem } from '../../components/feature/TransactionListItem';
import { useDashboardSummary } from '../../hooks/useDashboardSummary';
import { useSessionStore } from '../../store/useSessionStore';
import { Plus, History, Clock, Eye, EyeOff, Calendar, TrendingUp, TrendingDown, BarChart3, ChevronRight, AlertCircle, Camera } from 'lucide-react-native';
import dayjs from 'dayjs';
import 'dayjs/locale/fr';

dayjs.locale('fr');

export function HomeScreen() {
  const navigation = useNavigation();
  const { colors, spacing, radius, typography } = useTheme();
  const agent = useSessionStore((state) => state.agent);
  const { data: dashboardData, isLoading, refetch } = useDashboardSummary();
  const scrollViewRef = useRef<any>(null);
  const [showBalances, setShowBalances] = useState(true);

  console.log('🏠 HomeScreen rendered, dashboardData:', dashboardData, 'isLoading:', isLoading);

  const formatAmount = (amount: number | string | null | undefined) => {
    if (amount === null || amount === undefined) return '0';
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(numAmount)) return '0';
    return Math.abs(numAmount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  };

  const recentTransactions = dashboardData?.dernieres_transactions?.slice(0, 5) || [];
  const hasTransactions = recentTransactions.length > 0;
  const networkBalances = dashboardData?.derniers_soldes || [];

  const getNetworkBalance = (networkCode: string) => {
    const networkData = networkBalances.find((item: any) => item.reseau?.code === networkCode);
    return networkData?.solde ? formatAmount(networkData.solde) : '—';
  };

  const handleRefresh = () => {
    refetch();
  };

  const renderHeader = () => (
    <View style={[styles.headerContainer, { backgroundColor: colors.forest }]}>
      <View style={[styles.headerContent, { paddingHorizontal: 24 }]}>
        <View style={styles.headerTop}>
          <View style={styles.welcomeSection}>
            <Text style={[typography.caption, { color: 'rgba(255, 255, 255, 0.7)', marginBottom: 4 }]}>
              Bienvenue, Agent
            </Text>
            <Text style={[typography.h1, { color: '#FFFFFF', fontWeight: '700', fontSize: 24 }]}>
              {agent?.nom || 'Agent'}
            </Text>
          </View>
          <View style={[styles.iconButton, { backgroundColor: 'rgba(255, 255, 255, 0.15)' }]}>
            <Clock size={20} color="#FFFFFF" />
          </View>
        </View>

        <View style={styles.balanceHeader}>
          <View style={styles.balanceTitle}>
            <TrendingUp size={16} color="rgba(255, 255, 255, 0.8)" />
            <Text style={[typography.body, { color: 'rgba(255, 255, 255, 0.9)', fontWeight: '600', marginLeft: 8 }]}>
              Derniers soldes
            </Text>
          </View>
          <Pressable onPress={() => setShowBalances(!showBalances)} style={styles.eyeButton}>
            {showBalances ? <EyeOff size={18} color="rgba(255, 255, 255, 0.8)" /> : <Eye size={18} color="rgba(255, 255, 255, 0.8)" />}
          </Pressable>
        </View>

        <View style={styles.networkGrid}>
          <View style={[styles.networkCard, { backgroundColor: 'rgba(255, 255, 255, 0.12)' }]}>
            <Text style={[typography.micro, { color: 'rgba(255, 255, 255, 0.7)', fontWeight: '600', textTransform: 'uppercase' }]}>
              Orange Money
            </Text>
            <Text style={[typography.h2, { color: '#FFFFFF', fontWeight: '700', marginTop: 4 }]}>
              {showBalances ? `${getNetworkBalance('OM')} FCFA` : '••• FCFA'}
            </Text>
          </View>
          <View style={[styles.networkCard, { backgroundColor: 'rgba(255, 255, 255, 0.12)' }]}>
            <Text style={[typography.micro, { color: 'rgba(255, 255, 255, 0.7)', fontWeight: '600', textTransform: 'uppercase' }]}>
              Moov Money
            </Text>
            <Text style={[typography.h2, { color: '#FFFFFF', fontWeight: '700', marginTop: 4 }]}>
              {showBalances ? `${getNetworkBalance('MV')} FCFA` : '••• FCFA'}
            </Text>
          </View>
          <View style={[styles.networkCard, { backgroundColor: 'rgba(255, 255, 255, 0.12)' }]}>
            <Text style={[typography.micro, { color: 'rgba(255, 255, 255, 0.7)', fontWeight: '600', textTransform: 'uppercase' }]}>
              Telecel Money
            </Text>
            <Text style={[typography.h2, { color: '#FFFFFF', fontWeight: '700', marginTop: 4 }]}>
              {showBalances ? `${getNetworkBalance('TM')} FCFA` : '••• FCFA'}
            </Text>
          </View>
          <View style={[styles.networkCard, { backgroundColor: 'rgba(255, 255, 255, 0.12)' }]}>
            <Text style={[typography.micro, { color: 'rgba(255, 255, 255, 0.7)', fontWeight: '600', textTransform: 'uppercase' }]}>
              Sank Money
            </Text>
            <Text style={[typography.h2, { color: '#FFFFFF', fontWeight: '700', marginTop: 4 }]}>
              {showBalances ? `${getNetworkBalance('SM')} FCFA` : '••• FCFA'}
            </Text>
          </View>
        </View>

        <View style={styles.volumeSection}>
          <View style={styles.volumeItem}>
            <Text style={[typography.caption, { color: 'rgba(255, 255, 255, 0.7)' }]}>
              Volume Jour
            </Text>
            <Text style={[typography.h2, { color: '#FFFFFF', fontWeight: '700', marginTop: 2 }]}>
              {formatAmount(dashboardData?.total_depots && dashboardData?.total_retraits 
                ? String(parseFloat(String(dashboardData.total_depots)) + parseFloat(String(dashboardData.total_retraits))) 
                : '0')} FCFA
            </Text>
          </View>
          <View style={[styles.volumeSeparator, { backgroundColor: 'rgba(255, 255, 255, 0.2)' }]} />
          <View style={styles.volumeItem}>
            <Text style={[typography.caption, { color: 'rgba(255, 255, 255, 0.7)' }]}>
              Opérations
            </Text>
            <Text style={[typography.h2, { color: '#FFFFFF', fontWeight: '700', marginTop: 2 }]}>
              {dashboardData?.nombre_transactions || 0}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );

  const renderActionButtons = () => (
    <View style={[styles.actionButtonsContainer, { paddingHorizontal: 24 }]}>
      <View style={styles.actionButtonsRow}>
        <Pressable
          style={[styles.actionButtonPrimary, { backgroundColor: colors.amber }]}
          onPress={() => (navigation as any).navigate('Transactions', { screen: 'NewTransaction' })}
        >
          <View style={styles.actionButtonIcon}>
            <Plus size={24} color={colors.surface} />
          </View>
          <Text style={[typography.body, { color: colors.surface, fontWeight: '600', marginTop: 8 }]}>
            Nouvelle Transaction
          </Text>
        </Pressable>
        <Pressable
          style={[styles.actionButtonSecondary, { backgroundColor: colors.surface, borderColor: colors.line }]}
          onPress={() => (navigation as any).navigate('Transactions', { screen: 'TransactionsList' })}
        >
          <View style={styles.actionButtonIcon}>
            <BarChart3 size={24} color={colors.ink} />
          </View>
          <Text style={[typography.body, { color: colors.ink, fontWeight: '600', marginTop: 8 }]}>
            Historique Journalier
          </Text>
        </Pressable>
      </View>
      <Pressable
        style={[styles.actionButtonScan, { backgroundColor: colors.forest }]}
        onPress={() => (navigation as any).navigate('Transactions', { screen: 'CNIBScannerTest' })}
      >
        <View style={styles.actionButtonIcon}>
          <Camera size={24} color={colors.surface} />
        </View>
        <Text style={[typography.body, { color: colors.surface, fontWeight: '600', marginTop: 8 }]}>
          Scanner CNIB
        </Text>
      </Pressable>
    </View>
  );

  const renderDailySummary = () => (
    <View style={{ paddingHorizontal: 24, marginTop: 24 }}>
      <View style={styles.sectionHeader}>
        <Text style={[typography.h2, { color: colors.ink, fontWeight: '700' }]}>
          Résumé du jour
        </Text>
        <View style={styles.dateBadge}>
          <Calendar size={14} color={colors.inkSoft} />
          <Text style={[typography.caption, { color: colors.inkSoft, marginLeft: 4 }]}>
            {dayjs().format('D MMMM')}
          </Text>
        </View>
      </View>

      <View style={styles.summaryCards}>
        <View style={[styles.summaryCardItem, { backgroundColor: colors.surface }]}>
          <View style={[styles.summaryIcon, { backgroundColor: colors.mint }]}>
            <TrendingUp size={18} color={colors.forestDeep} />
          </View>
          <Text style={[typography.caption, { color: colors.inkSoft, marginTop: 8 }]}>
            Dépôts totaux
          </Text>
          <Text style={[typography.h2, { color: colors.forestDeep, fontWeight: '700', marginTop: 2 }]}>
            +{formatAmount(dashboardData?.total_depots)} FCFA
          </Text>
        </View>
        <View style={[styles.summaryCardItem, { backgroundColor: colors.surface }]}>
          <View style={[styles.summaryIcon, { backgroundColor: colors.brickSoft }]}>
            <TrendingDown size={18} color={colors.brick} />
          </View>
          <Text style={[typography.caption, { color: colors.inkSoft, marginTop: 8 }]}>
            Retraits totaux
          </Text>
          <Text style={[typography.h2, { color: colors.brick, fontWeight: '700', marginTop: 2 }]}>
            -{formatAmount(dashboardData?.total_retraits)} FCFA
          </Text>
        </View>
        <View style={[styles.summaryCardItem, { backgroundColor: colors.surface }]}>
          <View style={[styles.summaryIcon, { backgroundColor: colors.mint }]}>
            <BarChart3 size={18} color={colors.forestDeep} />
          </View>
          <Text style={[typography.caption, { color: colors.inkSoft, marginTop: 8 }]}>
            Trans...
          </Text>
          <Text style={[typography.h2, { color: colors.forestDeep, fontWeight: '700', marginTop: 2 }]}>
            {dashboardData?.nombre_transactions || 0} op
          </Text>
        </View>
      </View>
    </View>
  );

  const renderRecentTransactions = () => {
    if (!hasTransactions) {
      return (
        <View style={[styles.emptyState, { paddingHorizontal: 24 }]}>
          <View style={[styles.emptyStateIcon, { backgroundColor: colors.mint }]}>
            <Plus size={32} color={colors.forestDeep} />
          </View>
          <Text style={[typography.h2, { color: colors.ink, fontWeight: '700', marginTop: 16 }]}>
            Aucune transaction
          </Text>
          <Text style={[typography.caption, { color: colors.inkSoft, marginTop: 8, textAlign: 'center' }]}>
            Commencez par créer votre première transaction
          </Text>
          <View style={{ marginTop: 24 }}>
            <Button
              variant="primary"
              label="Nouvelle Transaction"
              onPress={() => (navigation as any).navigate('Transactions', { screen: 'NewTransaction' })}
              iconLeft={<Plus size={20} color={colors.surface} />}
            />
          </View>
        </View>
      );
    }

    return (
      <View style={{ paddingHorizontal: 24, marginTop: 24 }}>
        <View style={styles.sectionHeader}>
          <Text style={[typography.h2, { color: colors.ink, fontWeight: '700' }]}>
            Transactions récentes
          </Text>
          <Pressable onPress={() => (navigation as any).navigate('Transactions', { screen: 'TransactionsList' })}>
            <View style={styles.seeAllButton}>
              <Text style={[typography.caption, { color: colors.forest, fontWeight: '600' }]}>
                Voir tout
              </Text>
              <ChevronRight size={16} color={colors.forest} />
            </View>
          </Pressable>
        </View>

        <View style={styles.transactionsList}>
          {recentTransactions.map((transaction) => (
            <View key={transaction.id} style={styles.transactionItem}>
              <TransactionListItem
                transaction={transaction}
                showBalance={true}
                onPress={() => (navigation as any).navigate('Transactions', { screen: 'TransactionDetail', params: { transactionId: transaction.id, transaction } })}
              />
            </View>
          ))}
        </View>
      </View>
    );
  };

  const renderAgentTip = () => (
    <View style={[styles.agentTipCard, { backgroundColor: colors.ink, paddingHorizontal: 24, marginTop: 24 }]}>
      <View style={styles.tipBadge}>
        <AlertCircle size={12} color={colors.amber} />
        <Text style={[typography.micro, { color: colors.amber, fontWeight: '600', marginLeft: 4 }]}>
          ASTUCE AGENT
        </Text>
      </View>
      <Text style={[typography.h2, { color: colors.surface, fontWeight: '700', marginTop: 12 }]}>
        Sécurisez votre compte
      </Text>
      <Text style={[typography.body, { color: 'rgba(255, 255, 255, 0.7)', marginTop: 8 }]}>
        Ne partagez jamais votre code secret PIN avec qui que ce soit, même le service client.
      </Text>
      <Pressable style={styles.tipButton}>
        <Text style={[typography.caption, { color: colors.surface, fontWeight: '600' }]}>
          En savoir plus →
        </Text>
      </Pressable>
    </View>
  );

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.forest} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        ref={scrollViewRef}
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
        {renderHeader()}
        {renderActionButtons()}
        {renderDailySummary()}
        {renderRecentTransactions()}
        {renderAgentTip()}
        <View style={{ height: 100 }} />
      </ScrollView>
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
  scrollContent: {
    paddingBottom: 0,
  },
  headerContainer: {
    paddingTop: 48,
    paddingBottom: 32,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerContent: {
    marginTop: 12,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  welcomeSection: {
    flex: 1,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  balanceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  balanceTitle: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  eyeButton: {
    padding: 4,
  },
  networkGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  networkCard: {
    width: '48%',
    borderRadius: 12,
    padding: 12,
  },
  volumeSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.15)',
  },
  volumeItem: {
    flex: 1,
  },
  volumeSeparator: {
    width: 1,
    height: 30,
  },
  actionButtonsContainer: {
    marginTop: -20,
    marginBottom: 24,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButtonPrimary: {
    flex: 1,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  actionButtonSecondary: {
    flex: 1,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  actionButtonScan: {
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    marginTop: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  actionButtonIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  dateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F6F7F4',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  summaryCards: {
    flexDirection: 'row',
    gap: 8,
  },
  summaryCardItem: {
    flex: 1,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  summaryIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  seeAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  transactionsList: {
    gap: 8,
  },
  transactionItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E7EBE6',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyStateIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  agentTipCard: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
  },
  tipBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(198, 138, 26, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  tipButton: {
    alignSelf: 'flex-start',
    marginTop: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
});

