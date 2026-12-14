import React, { useState, useMemo, useEffect } from 'react';
import { View, Text, SectionList, ActivityIndicator, StyleSheet, TextInput, Pressable, Alert, Linking, BackHandler, RefreshControl } from 'react-native';
import { CommonActions, useNavigation, useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../../theme';
import { Button } from '../../components/ui/Button';
import { ListItem } from '../../components/ui/ListItem';
import { Bell, Filter, Search, ArrowUp, ArrowDown, Plus, FileDown, RefreshCw, RotateCcw } from 'lucide-react-native';
import { useTransactionsList } from '../../hooks/useTransactionsList';
import { FloatingActionButton } from '../../components/ui/FloatingActionButton';
import { FilterPopover } from '../../components/feature';
import { TransactionDetailModal, ExportModal } from '../../components/modals';
import { useTransactionFilters } from '../../hooks/useTransactionFilters';
import { useReseaux } from '../../hooks/useReseaux';
import { SegmentedToggle } from '../../components/ui/SegmentedToggle';
import { SessionsList } from './SessionsList';
import dayjs from 'dayjs';
import 'dayjs/locale/fr';
import { Transaction } from '../../api/types';
import { ModifierTransactionBottomSheet } from '../../components/ModifierTransactionBottomSheet';
import { TransactionChoiceModal } from '../../components/feature/TransactionChoiceModal';
import type { TransactionEntryMode } from '../../components/feature/TransactionChoiceModal';

dayjs.locale('fr');

interface TransactionSection {
  title: string;
  data: Transaction[];
  count: number;
  total: number;
}

interface TransactionsListProps {
  route?: {
    params?: {
      successToastKey?: number;
      successToastMessage?: string;
    };
  };
}

export function TransactionsList({ route }: TransactionsListProps) {
  const navigation = useNavigation();
  const { colors, spacing, typography } = useTheme();
  const [telephone, setTelephone] = useState('');
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showModifySheet, setShowModifySheet] = useState(false);
  const [showTransactionChoice, setShowTransactionChoice] = useState(false);
  const [viewMode, setViewMode] = useState<'transactions' | 'sessions'>('transactions');
  const [successToast, setSuccessToast] = useState('');
  
  const {
    appliedFilters,
    draftFilters,
    setDraftFilters,
    showFilterModal,
    openFilterMenu,
    closeFilterMenu,
    applyFilters,
    resetDraftFilters,
    resetAllFilters,
    removeFilter,
    activeFilterCount,
    toApiParams,
    getFilterLabel,
  } = useTransactionFilters();

  const { data: reseaux } = useReseaux();
  const successToastKey = route?.params?.successToastKey;
  const successToastMessage = route?.params?.successToastMessage;

  useEffect(() => {
    if (!successToastKey) return;
    setSuccessToast(successToastMessage || 'Transaction enregistrée');
    const timeout = setTimeout(() => {
      setSuccessToast('');
      navigation.dispatch(CommonActions.setParams({
        successToastKey: undefined,
        successToastMessage: undefined,
      }));
    }, 2500);
    return () => clearTimeout(timeout);
  }, [navigation, successToastKey, successToastMessage]);

  const apiParams = toApiParams();

  const { data, isLoading, isError, fetchNextPage, hasNextPage, isFetchingNextPage, refetch, isRefetching, summary } = useTransactionsList(apiParams);

  const flatTransactions = useMemo(() => {
    return data?.pages.flatMap((page) => page.transactions) || [];
  }, [data]);

  // Recherche locale sur les transactions déjà chargées
  const filteredTransactions = useMemo(() => {
    if (!telephone.trim()) {
      return flatTransactions;
    }

    const searchTerm = telephone.toLowerCase().trim();
    return flatTransactions.filter((transaction) => {
      const clientPhone = transaction.client?.telephone || '';
      const clientName = [transaction.client?.prenoms, transaction.client?.nom]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      const reference = transaction.reference?.toLowerCase() || '';

      return (
        clientPhone.includes(searchTerm) ||
        clientName.includes(searchTerm) ||
        reference.includes(searchTerm)
      );
    });
  }, [flatTransactions, telephone]);

  // Gestion du bouton retour Android pour fermer le menu
  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      if (showFilterModal) {
        closeFilterMenu();
        return true;
      }
      return false;
    });
    return () => backHandler.remove();
  }, [showFilterModal, closeFilterMenu]);

  // Recharger les transactions quand les filtres changent
  useEffect(() => {
    refetch();
  }, [appliedFilters, refetch]);

  // Recharger les transactions quand l'écran reçoit le focus
  useFocusEffect(
    React.useCallback(() => {
      refetch();
    }, [refetch])
  );

  const formatAmount = (amount: number | string | null | undefined) => {
    if (amount === null || amount === undefined) return '0';
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(numAmount)) return '0';
    return Math.abs(numAmount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  };

  const groupedTransactions = useMemo(() => {
    const groups: Record<string, Transaction[]> = {};

    filteredTransactions.forEach((transaction) => {
      const dateKey = dayjs(transaction.created_at).format('YYYY-MM-DD');
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(transaction);
    });

    const sections: TransactionSection[] = Object.entries(groups)
      .map(([dateKey, transactions]) => {
        const isToday = dayjs(dateKey).isSame(dayjs(), 'day');
        const title = isToday ? "Aujourd'hui" : dayjs(dateKey).format('DD MMM');

        const count = transactions.length;
        const total = transactions.reduce((sum, t) => {
          const montant = typeof t.montant === 'string' ? parseFloat(t.montant) : t.montant;
          const amount = t.type_operation === 'depot' ? montant : -montant;
          return sum + amount;
        }, 0);

        return {
          title,
          data: transactions,
          count,
          total: Math.abs(total),
        };
      })
      .sort((a, b) => {
        const dateA = dayjs(a.data[0].created_at);
        const dateB = dayjs(b.data[0].created_at);
        return dateB.diff(dateA);
      });

    return sections;
  }, [flatTransactions]);

  const getTransactionColors = (type: 'depot' | 'retrait') =>
    type === 'depot'
      ? { iconBg: colors.mint, accent: colors.forestDeep }
      : { iconBg: colors.brickSoft, accent: colors.brick };

  const getStatusStyle = (statut: string) => {
    switch (statut) {
      case 'ENREGISTREE':
        return { bg: colors.mint, text: colors.forestDeep, label: 'Validée' };
      case 'MODIFIEE':
        return { bg: colors.amberSoft, text: colors.amber, label: 'Modifiée' };
      case 'ANNULEE':
        return { bg: colors.brickSoft, text: colors.brick, label: 'Annulée' };
      default:
        return { bg: colors.mint, text: colors.forestDeep, label: 'Validée' };
    }
  };

  const renderSummaryCards = () => {
    if (!summary) return null;

    return (
      <View style={styles.summaryRow}>
        <View style={[styles.summaryCard, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          <Text style={[typography.caption, { color: colors.inkFaint }]}>Total dépôts</Text>
          <Text style={[typography.h2, { color: colors.forestDeep, fontWeight: '700', marginTop: 3 }]}>
            + {formatAmount(summary.total_depots)} F
          </Text>
        </View>
        <View style={[styles.summaryCard, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          <Text style={[typography.caption, { color: colors.inkFaint }]}>Total retraits</Text>
          <Text style={[typography.h2, { color: colors.brick, fontWeight: '700', marginTop: 3 }]}>
            {summary.total_retraits > 0 ? `- ${formatAmount(summary.total_retraits)} F` : '0 F'}
          </Text>
        </View>
      </View>
    );
  };

  const renderSectionHeader = ({ section }: { section: TransactionSection }) => (
    <View style={[styles.sectionHeaderContainer, { backgroundColor: colors.surface }]}>
      <Text style={[typography.h2, { color: colors.ink, fontWeight: '700' }]}>{section.title}</Text>
      <Text style={[typography.caption, { color: colors.inkFaint }]}>
        {section.count} transaction{section.count > 1 ? 's' : ''} · {formatAmount(section.total)} FCFA
      </Text>
    </View>
  );

  const renderItem = ({ item, index, section }: { item: Transaction; index: number; section: TransactionSection }) => {
    const isDeposit = item.type_operation === 'depot';
    const { iconBg, accent } = getTransactionColors(item.type_operation as 'depot' | 'retrait');
    const statusStyle = getStatusStyle(item.statut);
    const clientName =
      [item.client?.prenoms, item.client?.nom].filter(Boolean).join(' ') ||
      item.client?.telephone ||
      'Client inconnu';

    return (
      <ListItem
        title={clientName}
        subtitle={`${isDeposit ? 'Dépôt' : 'Retrait'} · ${dayjs(item.created_at).format('HH:mm')} · ${item.reseau?.nom}`}
        trailingTop={`${isDeposit ? '+' : '-'} ${formatAmount(typeof item.montant === 'string' ? parseFloat(item.montant) : item.montant)} F`}
        trailingBottom={
          <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}>
            <Text style={[typography.micro, { color: statusStyle.text, fontWeight: '600' }]}>
              {statusStyle.label}
            </Text>
          </View>
        }
        leading={
          <View style={[styles.iconContainer, { backgroundColor: iconBg }]}>
            {isDeposit ? <ArrowUp size={19} color={accent} /> : <ArrowDown size={19} color={accent} />}
          </View>
        }
        onPress={() => setSelectedTransaction(item)}
      />
    );
  };

  const renderListFooter = () => {
    if (filteredTransactions.length === 0 || !hasNextPage) return null;
    return (
      <View style={styles.footerContainer}>
        {isFetchingNextPage ? (
          <ActivityIndicator size="small" color={colors.forest} />
        ) : (
          <Button variant="text" label="Charger plus de transactions →" onPress={() => fetchNextPage()} disabled={isFetchingNextPage} />
        )}
      </View>
    );
  };

  const handleRefresh = () => {
    refetch();
  };

  const handleTransactionModeSelect = (mode: TransactionEntryMode) => {
    setShowTransactionChoice(false);
    (navigation.navigate as any)('NewTransaction', { mode });
  };

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.forest} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.headerContainer, { backgroundColor: colors.surface, borderBottomColor: colors.line }]}>
        <View style={styles.headerTitleRow}>
          <Text style={[typography.h1, { color: colors.ink, fontWeight: '700', fontSize: 24 }]}>Historique</Text>
          <View style={styles.headerActions}>
            {viewMode === 'transactions' ? (
              <>
                {activeFilterCount > 0 ? (
                  <Pressable
                    onPress={resetAllFilters}
                    style={[styles.iconButton, { borderColor: colors.line }]}
                    accessibilityLabel="Réinitialiser les filtres"
                  >
                    <RotateCcw size={22} color={colors.inkSoft} />
                  </Pressable>
                ) : (
                  <Pressable
                    onPress={() => {
                      console.log('Refresh button pressed');
                      refetch();
                    }}
                    style={[styles.iconButton, { borderColor: colors.line }]}
                  >
                    <RefreshCw size={22} color={colors.inkSoft} />
                  </Pressable>
                )}
                <Pressable
                  onPress={() => {
                    setShowExportModal(true);
                  }}
                  style={[styles.iconButton, { borderColor: colors.line }]}
                >
                  <FileDown size={22} color={colors.inkSoft} />
                </Pressable>
                <View style={[styles.iconButton, { borderColor: colors.line }]}>
                  <Bell size={22} color={colors.inkSoft} />
                </View>
                <Pressable
                  onPress={openFilterMenu}
                  style={[styles.iconButton, { borderColor: colors.line }]}
                  accessibilityLabel={`Filtres ${activeFilterCount > 0 ? `(${activeFilterCount} actifs)` : ''}`}
                >
                  <Filter size={22} color={colors.inkSoft} />
                  {activeFilterCount > 0 && (
                    <View style={[styles.filterBadge, { backgroundColor: colors.brick }]}>
                      <Text style={[styles.filterBadgeText, { color: 'white', fontSize: 10, fontWeight: '700' }]}>
                        {activeFilterCount}
                      </Text>
                    </View>
                  )}
                </Pressable>
              </>
            ) : (
              <Pressable
                onPress={() => {
                  console.log('Refresh button pressed');
                  refetch();
                }}
                style={[styles.iconButton, { borderColor: colors.line }]}
              >
                <RefreshCw size={22} color={colors.inkSoft} />
              </Pressable>
            )}
          </View>
        </View>
      </View>

      {/* Onglets bien visibles */}
      <View style={[styles.tabsContainer, { backgroundColor: colors.background }]}>
        <SegmentedToggle
          options={['Transactions', 'Sessions']}
          selectedIndex={viewMode === 'transactions' ? 0 : 1}
          onChange={(index) => setViewMode(index === 0 ? 'transactions' : 'sessions')}
          variant="outline"
        />
      </View>

      {/* Barre de recherche */}
      <View style={[styles.searchContainer, { backgroundColor: colors.background, borderColor: colors.line }]}>
        <Search size={18} color={colors.inkFaint} />
        <TextInput
          style={[typography.body, { color: colors.ink, marginLeft: spacing.sm, flex: 1 }]}
          placeholder={viewMode === 'transactions' ? "Rechercher par nom ou téléphone…" : "Rechercher par réseau…"}
          placeholderTextColor={colors.inkFaint}
          value={telephone}
          onChangeText={setTelephone}
        />
      </View>

      {viewMode === 'transactions' ? (
        <>
          {/* Résumé */}
          <View style={[styles.summaryContainer, { backgroundColor: colors.background, borderBottomColor: colors.line }]}>
            <Text style={[typography.caption, { color: colors.inkFaint }]}>
              {filteredTransactions.length} transaction{filteredTransactions.length > 1 ? 's' : ''} · {formatAmount(
                filteredTransactions.reduce((sum, t) => {
                  const montant = typeof t.montant === 'string' ? parseFloat(t.montant) : t.montant;
                  return sum + montant;
                }, 0)
              )} FCFA
            </Text>
          </View>

          {isError && (
            <View style={styles.errorContainer}>
              <Text style={[typography.body, { color: colors.inkFaint }]}>Impossible de charger les transactions</Text>
            </View>
          )}

          {filteredTransactions.length === 0 && !isLoading ? (
            <View style={styles.emptyState}>
              <Text style={[typography.h2, { color: colors.ink, fontWeight: '700' }]}>
                Aucune transaction ne correspond à ces filtres
              </Text>
              <Button
                variant="text"
                label="Réinitialiser les filtres"
                onPress={resetAllFilters}
                style={{ marginTop: spacing.md }}
              />
            </View>
          ) : (
            <SectionList
              sections={groupedTransactions}
              renderItem={renderItem}
              renderSectionHeader={renderSectionHeader}
              ListHeaderComponent={renderSummaryCards}
              ListFooterComponent={renderListFooter}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listContent}
              stickySectionHeadersEnabled={true}
              showsVerticalScrollIndicator={false}
              style={{ backgroundColor: colors.surface }}
              refreshControl={
                <RefreshControl
                  refreshing={isRefetching}
                  onRefresh={handleRefresh}
                  tintColor={colors.forest}
                  colors={[colors.forest]}
                />
              }
            />
          )}
        </>
      ) : (
        <SessionsList searchQuery={telephone} />
      )}

      <FilterPopover
        visible={showFilterModal}
        onClose={closeFilterMenu}
        draftFilters={draftFilters}
        onDraftChange={setDraftFilters}
        onApply={applyFilters}
        onReset={resetDraftFilters}
      />

      {viewMode === 'transactions' && (
        <FloatingActionButton
          onPress={() => setShowTransactionChoice(true)}
          icon={<Plus size={24} color={colors.surface} />}
        />
      )}

      <TransactionChoiceModal
        visible={showTransactionChoice}
        onClose={() => setShowTransactionChoice(false)}
        onSelect={handleTransactionModeSelect}
      />

      {selectedTransaction && (
        <TransactionDetailModal
          visible={!!selectedTransaction}
          transaction={selectedTransaction}
          onClose={() => setSelectedTransaction(null)}
          onModify={() => {
            setShowModifySheet(true);
          }}
          onModifySuccess={(updatedTransaction) => {
            setSelectedTransaction(updatedTransaction);
          }}
        />
      )}

      {selectedTransaction && (
        <ModifierTransactionBottomSheet
          transaction={selectedTransaction}
          visible={showModifySheet}
          onClose={() => setShowModifySheet(false)}
          onSuccess={(updatedTransaction) => {
            setShowModifySheet(false);
            setSelectedTransaction(updatedTransaction);
          }}
        />
      )}

      <ExportModal
        visible={showExportModal}
        onClose={() => setShowExportModal(false)}
      />

      {successToast ? (
        <View
          accessibilityRole="alert"
          style={[styles.successToast, { backgroundColor: colors.forestDeep }]}
        >
          <Text style={[typography.body, { color: colors.surface, fontWeight: '600' }]}>
            {successToast}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  headerContainer: { borderBottomWidth: 1 },
  headerTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  pressableIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    marginHorizontal: 16,
    marginTop: 8,
    height: 48,
  },
  summaryContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  segmentedContainer: {
    flexDirection: 'row',
    borderRadius: 13,
    padding: 3,
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 14,
    borderWidth: 1,
  },
  tabsContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  segmentedOption: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 10,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    marginBottom: 4,
  },
  summaryCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 16,
    padding: 12,
  },
  sectionHeaderContainer: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 8,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusBadge: { borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 },
  errorContainer: { paddingHorizontal: 16, paddingVertical: 16 },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 48 },
  listContent: { paddingBottom: 100 },
  footerContainer: { alignItems: 'center', paddingVertical: 16 },
  successToast: {
    position: 'absolute',
    bottom: 88,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14,
    elevation: 5,
  },
});