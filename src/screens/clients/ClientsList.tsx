import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '../../theme';
import { SearchHeader } from '../../components/ui/SearchHeader';
import { Avatar } from '../../components/ui/Avatar';
import { EmptyState } from '../../components/feature/EmptyState';
import ClientService from '../../services/ClientService';
import { Client } from '../../api/types';
import { Phone, ChevronRight, UserPlus } from 'lucide-react-native';

type ClientsStackParamList = {
  ClientsList: undefined;
  ClientDetail: { clientId: string };
};

type ClientsStackNavigationProp = NativeStackNavigationProp<ClientsStackParamList>;

export function ClientsList() {
  const navigation = useNavigation<ClientsStackNavigationProp>();
  const { colors, typography, spacing } = useTheme();
  const [clients, setClients] = useState<Client[]>([]);
  const [filteredClients, setFilteredClients] = useState<Client[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const fetchClients = async (pageNum: number = 1, refresh: boolean = false) => {
    try {
      if (refresh) {
        setIsRefreshing(true);
      } else if (pageNum === 1) {
        setIsLoading(true);
      } else {
        setIsLoadingMore(true);
      }

      const response = await ClientService.listClients(pageNum, 20);

      if (pageNum === 1 || refresh) {
        setClients(response.clients);
        setPage(1);
      } else {
        setClients((prev) => [...prev, ...response.clients]);
      }

      setHasNextPage(response.meta.current_page < response.meta.last_page);
      setPage(pageNum);
    } catch (error) {
      console.error('Error fetching clients:', error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
      setIsLoadingMore(false);
    }
  };

  const handleRefresh = useCallback(() => {
    fetchClients(1, true);
  }, []);

  const handleLoadMore = useCallback(() => {
    if (!isLoadingMore && hasNextPage) {
      fetchClients(page + 1, false);
    }
  }, [page, hasNextPage, isLoadingMore]);

  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
    if (query.trim() === '') {
      setFilteredClients(clients);
    } else {
      const filtered = clients.filter((client) => {
        const fullName = `${client.prenoms || ''} ${client.nom || ''}`.toLowerCase();
        const phone = client.telephone.toLowerCase();
        const searchLower = query.toLowerCase();
        return fullName.includes(searchLower) || phone.includes(searchLower);
      });
      setFilteredClients(filtered);
    }
  }, [clients]);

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

  const formatRelativeDate = (dateString: string | null | undefined) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return "Aujourd'hui";
    if (diffDays === 1) return 'Hier';
    if (diffDays < 7) return `Il y a ${diffDays} jours`;
    if (diffDays < 30) return `Il y a ${Math.floor(diffDays / 7)} semaines`;
    if (diffDays < 365) return `Il y a ${Math.floor(diffDays / 30)} mois`;
    return `Il y a ${Math.floor(diffDays / 365)} ans`;
  };

  const handleClientPress = (client: Client) => {
    navigation.navigate('ClientDetail', { clientId: client.id });
  };

  React.useEffect(() => {
    fetchClients(1);
  }, []);

  React.useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredClients(clients);
    } else {
      handleSearch(searchQuery);
    }
  }, [clients, searchQuery, handleSearch]);

  const renderClientItem = ({ item }: { item: Client }) => (
    <Pressable
      style={[styles.clientCard, { backgroundColor: colors.surface, borderColor: colors.line }]}
      onPress={() => handleClientPress(item)}
    >
      <View style={styles.clientAvatar}>
        <Avatar
          size={48}
          initials={getInitials(item)}
        />
      </View>
      <View style={styles.clientInfo}>
        <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
          {getFullName(item)}
        </Text>
        <View style={styles.clientPhone}>
          <Phone size={14} color={colors.inkSoft} />
          <Text style={[typography.caption, { color: colors.inkSoft, marginLeft: 4 }]}>
            {item.telephone}
          </Text>
        </View>
        {(item.nombre_transactions !== undefined || item.derniere_transaction_at) && (
          <View style={styles.clientStats}>
            {item.nombre_transactions !== undefined && item.nombre_transactions > 0 && (
              <View style={[styles.statBadge, { backgroundColor: colors.mint }]}>
                <Text style={[typography.micro, { color: colors.forestDeep, fontWeight: '600' }]}>
                  {item.nombre_transactions} trans.
                </Text>
              </View>
            )}
            {item.derniere_transaction_at && (
              <Text style={[typography.micro, { color: colors.inkSoft }]}>
                Dernière : {formatRelativeDate(item.derniere_transaction_at)}
              </Text>
            )}
          </View>
        )}
      </View>
      <ChevronRight size={20} color={colors.inkFaint} />
    </Pressable>
  );

  const renderEmptyState = () => {
    if (isLoading) return null;

    if (searchQuery.trim() !== '') {
      return (
        <EmptyState
          message="Aucun client ne correspond à votre recherche"
        />
      );
    }

    return (
      <View style={styles.emptyContainer}>
        <EmptyState
          message="Vous n'avez pas encore de clients"
        />
      </View>
    );
  };

  const renderFooter = () => {
    if (!isLoadingMore) return null;
    return (
      <View style={styles.loadingFooter}>
        <ActivityIndicator size="small" color={colors.forest} />
      </View>
    );
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.header}>
          <Text style={[typography.h1, { color: colors.ink, fontWeight: '700' }]}>
            Clients
          </Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.forest} />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[typography.h1, { color: colors.ink, fontWeight: '700' }]}>
          Clients
        </Text>
      </View>

      <View style={styles.searchSection}>
        <SearchHeader
          placeholder="Rechercher un nom ou un numéro..."
          value={searchQuery}
          onChangeText={handleSearch}
        />
      </View>

      <View style={styles.counterSection}>
        <Text style={[typography.caption, { color: colors.inkFaint, fontWeight: '600' }]}>
          {filteredClients.length} client{filteredClients.length !== 1 ? 's' : ''} trouvé{filteredClients.length !== 1 ? 's' : ''}
        </Text>
      </View>

      <FlatList
        data={filteredClients}
        renderItem={renderClientItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={renderEmptyState}
        ListFooterComponent={renderFooter}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={colors.forest}
            colors={[colors.forest]}
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 8,
  },
  searchSection: {
    paddingHorizontal: 24,
    paddingVertical: 8,
  },
  newClientButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    marginHorizontal: 24,
    marginTop: 16,
    borderWidth: 1,
  },
  counterSection: {
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  listContent: {
    paddingHorizontal: 24,
    paddingBottom: 24,
    flexGrow: 1,
  },
  clientCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
  },
  clientAvatar: {
    marginRight: 12,
  },
  clientInfo: {
    flex: 1,
  },
  clientPhone: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  clientStats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 8,
  },
  statBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingFooter: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
});
