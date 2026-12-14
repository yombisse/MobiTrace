import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Linking,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '../../theme';
import { Avatar } from '../../components/ui/Avatar';
import { EmptyState } from '../../components/feature/EmptyState';
import { TransactionListItem } from '../../components/feature/TransactionListItem';
import { EditClientModal } from '../../components/modals';
import ClientService from '../../services/ClientService';
import { Client, Transaction } from '../../api/types';
import { formatPhoneNumber, formatPhoneForDisplay } from '../../utils/phone';
import { ArrowLeft, Phone, Edit, Plus } from 'lucide-react-native';

type ClientsStackParamList = {
  ClientsList: undefined;
  ClientDetail: { clientId: string };
  EditClient: { client: Client };
};

type RootStackParamList = {
  NewTransaction: { client?: Client };
};

type ClientDetailRouteProp = RouteProp<ClientsStackParamList, 'ClientDetail'>;
type ClientsStackNavigationProp = NativeStackNavigationProp<ClientsStackParamList>;
type RootStackNavigationProp = NativeStackNavigationProp<RootStackParamList>;

export function ClientDetailScreen() {
  const navigation = useNavigation<ClientsStackNavigationProp | RootStackNavigationProp>();
  const route = useRoute<ClientDetailRouteProp>();
  const { colors, typography } = useTheme();
  const { clientId } = route.params;

  const [client, setClient] = useState<Client | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  const formatAmount = (amount: number | string) => {
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    return numAmount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  };

  const getInitials = (client: Client) => {
    const first = client.prenoms?.charAt(0) || '';
    const last = client.nom?.charAt(0) || '';
    return (first + last).toUpperCase() || 'CL';
  };

  const getFullName = (client: Client) => {
    if (client.prenoms && client.nom) {
      return `${client.prenoms} ${client.nom}`;
    }
    return client.prenoms || client.nom || 'Client';
  };

  const calculateAggregates = () => {
    if (!transactions.length) {
      return {
        totalDeposits: 0,
        totalWithdrawals: 0,
        transactionCount: client?.nombre_transactions || 0,
      };
    }

    const totalDeposits = transactions
      .filter(t => t.type_operation === 'depot')
      .reduce((sum, t) => sum + (typeof t.montant === 'string' ? parseFloat(t.montant) : t.montant), 0);

    const totalWithdrawals = transactions
      .filter(t => t.type_operation === 'retrait')
      .reduce((sum, t) => sum + (typeof t.montant === 'string' ? parseFloat(t.montant) : t.montant), 0);

    return {
      totalDeposits,
      totalWithdrawals,
      transactionCount: client?.nombre_transactions || transactions.length,
    };
  };

  const fetchClientDetails = useCallback(async (refresh: boolean = false) => {
    try {
      if (refresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      const clientData = await ClientService.getClientDetails(clientId);
      setClient(clientData);
    } catch (error) {
      console.error('Error fetching client details:', error);
      Alert.alert('Erreur', 'Impossible de charger les informations du client');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [clientId]);

  const fetchClientTransactions = useCallback(async (pageNum: number = 1, refresh: boolean = false) => {
    try {
      if (!refresh) setIsLoadingMore(true);

      const response = await ClientService.getClientTransactions(clientId, 20, pageNum);

      if (pageNum === 1 || refresh) {
        setTransactions(response.transactions);
        setPage(1);
      } else {
        setTransactions((prev) => [...prev, ...response.transactions]);
      }

      setHasNextPage(response.meta.current_page < response.meta.last_page);
      setPage(pageNum);
    } catch (error) {
      console.error('Error fetching client transactions:', error);
    } finally {
      setIsLoadingMore(false);
    }
  }, [clientId]);

  const handleRefresh = useCallback(() => {
    fetchClientDetails(true);
    fetchClientTransactions(1, true);
  }, [fetchClientDetails, fetchClientTransactions]);

  const handleLoadMore = useCallback(() => {
    if (!isLoadingMore && hasNextPage) {
      fetchClientTransactions(page + 1, false);
    }
  }, [page, hasNextPage, isLoadingMore, fetchClientTransactions]);

  const handleCallPress = () => {
    if (client?.telephone) {
      Linking.openURL(`tel:${formatPhoneNumber(client.telephone)}`).catch(err => {
        console.error('Error opening phone:', err);
        Alert.alert('Erreur', 'Impossible d\'ouvrir l\'application téléphone');
      });
    }
  };

  const handleNewTransactionPress = () => {
    if (client) {
      (navigation as any).navigate('Transactions', { screen: 'NewTransaction', params: { client } });
    }
  };

  const handleEditPress = () => {
    if (client) {
      setShowEditModal(true);
    }
  };

  const handleTransactionPress = (transaction: Transaction) => {
    // TODO: Navigate to TransactionDetailScreen
    console.log('Navigate to transaction:', transaction.id);
  };

  useEffect(() => {
    fetchClientDetails();
    fetchClientTransactions(1);
  }, [fetchClientDetails, fetchClientTransactions]);

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.forest} />
        </View>
      </View>
    );
  }

  if (!client) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <EmptyState message="Client introuvable" />
      </View>
    );
  }

  const aggregates = calculateAggregates();
  const fullName = getFullName(client);

  const hasIdentityInfo = !!(
    client.date_naissance ||
    client.nationalite ||
    client.type_piece ||
    client.numero_piece ||
    client.date_expiration_piece
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.surface }]}>
        <Pressable
          style={[styles.backButton, { backgroundColor: colors.mint }]}
          onPress={() => navigation.goBack()}
        >
          <ArrowLeft size={20} color={colors.forestDeep} />
        </Pressable>
        <Text style={[typography.h1, { color: colors.ink, fontWeight: '700', flex: 1, marginLeft: 12 }]} numberOfLines={1}>
          {fullName}
        </Text>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={colors.forest}
            colors={[colors.forest]}
          />
        }
      >
        {/* Identity Block */}
        <View style={styles.identityBlock}>
          <View style={styles.avatarContainer}>
            <Avatar
              size={72}
              initials={getInitials(client)}
            />
          </View>
          <Text style={[typography.h1, { color: colors.ink, fontWeight: '700', marginTop: 16 }]}>
            {fullName}
          </Text>
          <View style={styles.phoneRow}>
            <Text style={[typography.body, { color: colors.inkSoft }]}>
              {formatPhoneForDisplay(client.telephone)}
            </Text>
            <Pressable
              style={[styles.callButton, { backgroundColor: colors.mint }]}
              onPress={handleCallPress}
            >
              <Phone size={18} color={colors.forestDeep} />
            </Pressable>
          </View>
        </View>

        {/* Activity Section */}
        <View style={styles.section}>
          <Text style={[typography.h2, { color: colors.ink, fontWeight: '700', marginBottom: 16 }]}>
            Activité
          </Text>
          <View style={styles.activityCards}>
            <View style={[styles.activityCard, { backgroundColor: colors.surface }]}>
              <Text style={[typography.micro, { color: colors.inkSoft, marginBottom: 4 }]}>
                Transactions
              </Text>
              <Text style={[typography.h2, { color: colors.ink, fontWeight: '700' }]}>
                {aggregates.transactionCount}
              </Text>
            </View>
            <View style={[styles.activityCard, { backgroundColor: colors.surface }]}>
              <Text style={[typography.micro, { color: colors.inkSoft, marginBottom: 4 }]}>
                Total dépôts
              </Text>
              <Text style={[typography.h2, { color: colors.forestDeep, fontWeight: '700' }]}>
                {formatAmount(aggregates.totalDeposits)}
              </Text>
            </View>
            <View style={[styles.activityCard, { backgroundColor: colors.surface }]}>
              <Text style={[typography.micro, { color: colors.inkSoft, marginBottom: 4 }]}>
                Total retraits
              </Text>
              <Text style={[typography.h2, { color: colors.brick, fontWeight: '700' }]}>
                {formatAmount(aggregates.totalWithdrawals)}
              </Text>
            </View>
          </View>
        </View>

        {/* Personal Information Section */}
        <View style={styles.section}>
          <Text style={[typography.h2, { color: colors.ink, fontWeight: '700', marginBottom: 16 }]}>
            Informations personnelles
          </Text>
          <View style={[styles.infoCard, { backgroundColor: colors.surface }]}>
            {client.telephone && (
              <>
                <View style={styles.infoRow}>
                  <Text style={[typography.caption, { color: colors.inkSoft }]}>
                    Téléphone
                  </Text>
                  <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
                    {formatPhoneForDisplay(client.telephone)}
                  </Text>
                </View>
                <View style={[styles.infoDivider, { backgroundColor: colors.line }]} />
              </>
            )}
            {client.date_naissance && (
              <>
                <View style={styles.infoRow}>
                  <Text style={[typography.caption, { color: colors.inkSoft }]}>
                    Date de naissance
                  </Text>
                  <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
                    {client.date_naissance}
                  </Text>
                </View>
                <View style={[styles.infoDivider, { backgroundColor: colors.line }]} />
              </>
            )}
            {client.nationalite && (
              <>
                <View style={styles.infoRow}>
                  <Text style={[typography.caption, { color: colors.inkSoft }]}>
                    Nationalité
                  </Text>
                  <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
                    {client.nationalite}
                  </Text>
                </View>
                <View style={[styles.infoDivider, { backgroundColor: colors.line }]} />
              </>
            )}
            {client.type_piece && (
              <>
                <View style={styles.infoRow}>
                  <Text style={[typography.caption, { color: colors.inkSoft }]}>
                    Type de pièce
                  </Text>
                  <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
                    {client.type_piece}
                  </Text>
                </View>
                <View style={[styles.infoDivider, { backgroundColor: colors.line }]} />
              </>
            )}
            {client.numero_piece && (
              <>
                <View style={styles.infoRow}>
                  <Text style={[typography.caption, { color: colors.inkSoft }]}>
                    Numéro de pièce
                  </Text>
                  <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
                    {client.numero_piece}
                  </Text>
                </View>
                <View style={[styles.infoDivider, { backgroundColor: colors.line }]} />
              </>
            )}
            {client.date_expiration_piece && (
              <>
                <View style={styles.infoRow}>
                  <Text style={[typography.caption, { color: colors.inkSoft }]}>
                    Date d'expiration
                  </Text>
                  <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
                    {client.date_expiration_piece}
                  </Text>
                </View>
              </>
            )}
            {!hasIdentityInfo && (
              <View style={styles.noInfo}>
                <Text style={[typography.caption, { color: colors.inkSoft, textAlign: 'center' }]}>
                  Aucune information d'identité enregistrée
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Transaction History Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[typography.h2, { color: colors.ink, fontWeight: '700' }]}>
              Historique des transactions
            </Text>
            <Text style={[typography.caption, { color: colors.inkFaint }]}>
              {transactions.length} transaction{transactions.length !== 1 ? 's' : ''}
            </Text>
          </View>

          {transactions.length === 0 ? (
            <View style={styles.emptyHistory}>
              <EmptyState message="Aucune transaction enregistrée pour ce client" />
              <Pressable
                style={[styles.newTransactionButton, { backgroundColor: colors.mint, borderColor: colors.mintStrong }]}
                onPress={handleNewTransactionPress}
              >
                <Plus size={20} color={colors.forestDeep} />
                <Text style={[typography.body, { color: colors.forestDeep, fontWeight: '600', marginLeft: 8 }]}>
                  Nouvelle transaction
                </Text>
              </Pressable>
            </View>
          ) : (
            <>
              <View style={styles.transactionsList}>
                {transactions.map((transaction) => (
                  <View key={transaction.id} style={styles.transactionItem}>
                    <TransactionListItem
                      transaction={transaction}
                      onPress={() => handleTransactionPress(transaction)}
                    />
                  </View>
                ))}
              </View>

              {isLoadingMore && (
                <View style={styles.loadingMore}>
                  <ActivityIndicator size="small" color={colors.forest} />
                </View>
              )}

              {hasNextPage && !isLoadingMore && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Charger plus de transactions"
                  style={[styles.newTransactionButton, { backgroundColor: colors.surface, borderColor: colors.line }]}
                  onPress={handleLoadMore}
                >
                  <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
                    Charger plus de transactions
                  </Text>
                </Pressable>
              )}

              <Pressable
                style={[styles.newTransactionButton, { backgroundColor: colors.mint, borderColor: colors.mintStrong }]}
                onPress={handleNewTransactionPress}
              >
                <Plus size={20} color={colors.forestDeep} />
                <Text style={[typography.body, { color: colors.forestDeep, fontWeight: '600', marginLeft: 8 }]}>
                  Nouvelle transaction pour ce client
                </Text>
              </Pressable>
            </>
          )}
        </View>

        {/* Edit Button */}
        <View style={styles.section}>
          <Pressable
            style={[styles.editButton, { backgroundColor: colors.surface, borderColor: colors.line }]}
            onPress={handleEditPress}
          >
            <Edit size={18} color={colors.ink} />
            <Text style={[typography.body, { color: colors.ink, fontWeight: '600', marginLeft: 8 }]}>
              Modifier les informations du client
            </Text>
          </Pressable>
        </View>
      </ScrollView>

      {client && (
        <EditClientModal
          visible={showEditModal}
          client={client}
          onClose={() => setShowEditModal(false)}
          onSuccess={() => {
            fetchClientDetails(true);
          }}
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  identityBlock: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 24,
  },
  avatarContainer: {
    marginBottom: 8,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  callButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  section: {
    paddingHorizontal: 24,
    marginTop: 24,
  },
  activityCards: {
    flexDirection: 'row',
    gap: 12,
  },
  activityCard: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  infoCard: {
    borderRadius: 16,
    padding: 16,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  infoDivider: {
    height: 1,
    marginHorizontal: 16,
  },
  noInfo: {
    paddingVertical: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  transactionsList: {
    gap: 12,
  },
  transactionItem: {
    marginBottom: 4,
  },
  emptyHistory: {
    paddingVertical: 24,
  },
  loadingMore: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  newTransactionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    marginTop: 16,
    borderWidth: 1,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    borderWidth: 1,
  },
});