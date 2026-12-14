import React, { useMemo } from 'react';
import { View, Text, SectionList, ActivityIndicator, StyleSheet, RefreshControl } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../theme';
import { ListItem } from '../../components/ui/ListItem';
import { useSessionsHistory } from '../../hooks/useSessionsHistory';
import { SessionHistorique } from '../../services/CaisseSessionsService';
import dayjs from 'dayjs';
import 'dayjs/locale/fr';
import { Clock } from 'lucide-react-native';

dayjs.locale('fr');

interface SessionSection {
  title: string;
  data: SessionHistorique[];
}

interface SessionsListProps {
  searchQuery?: string;
}

export function SessionsList({ searchQuery = '' }: SessionsListProps) {
  const navigation = useNavigation();
  const { colors, typography } = useTheme();
  
  const {
    data,
    isLoading,
    isError,
    refetch,
    isRefetching,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useSessionsHistory({ limit: 20 });

  const flatSessions = useMemo(() => {
    return data?.pages.flatMap((page) => page.sessions) || [];
  }, [data]);

  // Filtrer par nom de réseau
  const filteredSessions = useMemo(() => {
    if (!searchQuery.trim()) {
      return flatSessions;
    }
    const searchTerm = searchQuery.toLowerCase().trim();
    return flatSessions.filter((session) => {
      return session.reseau.nom.toLowerCase().includes(searchTerm);
    });
  }, [flatSessions, searchQuery]);

  const groupedSessions = useMemo(() => {
    const groups: Record<string, SessionHistorique[]> = {};

    filteredSessions.forEach((session) => {
      const dateKey = dayjs(session.date).format('YYYY-MM-DD');
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(session);
    });

    const sections: SessionSection[] = Object.entries(groups)
      .map(([dateKey, sessions]) => {
        const isToday = dayjs(dateKey).isSame(dayjs(), 'day');
        const title = isToday ? "Aujourd'hui" : dayjs(dateKey).format('DD MMM YYYY');

        return {
          title,
          data: sessions,
        };
      })
      .sort((a, b) => {
        const dateA = dayjs(a.data[0].date);
        const dateB = dayjs(b.data[0].date);
        return dateB.diff(dateA);
      });

    return sections;
  }, [filteredSessions]);

  const formatAmount = (amount: number | null | undefined): string => {
    if (amount === null || amount === undefined || isNaN(amount)) return '0';
    return Math.abs(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  };

  const formatTime = (dateString: string): string => {
    return dayjs(dateString).format('HH:mm');
  };

  const getEcartTotal = (session: SessionHistorique): number => {
    return session.ecart_float + session.ecart_cash;
  };

  const renderSectionHeader = ({ section }: { section: SessionSection }) => (
    <View style={[styles.sectionHeaderContainer, { backgroundColor: colors.surface }]}>
      <Text style={[typography.h2, { color: colors.ink, fontWeight: '700' }]}>{section.title}</Text>
      <Text style={[typography.caption, { color: colors.inkFaint }]}>
        {section.data.length} session{section.data.length > 1 ? 's' : ''}
      </Text>
    </View>
  );

  const renderItem = ({ item }: { item: SessionHistorique }) => {
    const ecartTotal = getEcartTotal(item);
    const hasEcart = ecartTotal !== 0;
    
    return (
      <ListItem
        title={item.reseau.nom}
        subtitle={`${formatTime(item.ouverte_at)} → ${formatTime(item.cloturee_at)}`}
        trailingTop={
          <View style={[styles.statusBadge, { backgroundColor: item.statut === 'cloturee' ? colors.brickSoft : colors.mint }]}>
            <Text style={[typography.micro, { color: item.statut === 'cloturee' ? colors.brick : colors.forestDeep, fontWeight: '600' }]}>
              {item.statut === 'cloturee' ? 'Clôturée' : 'Ouverte'}
            </Text>
          </View>
        }
        trailingBottom={
          hasEcart ? (
            <View style={[styles.ecartBadge, { backgroundColor: ecartTotal > 0 ? colors.brickSoft : colors.mint }]}>
              <Text style={[typography.micro, { color: ecartTotal > 0 ? colors.brick : colors.forestDeep, fontWeight: '600' }]}>
                {ecartTotal > 0 ? '+' : ''}{formatAmount(ecartTotal)} FCFA
              </Text>
            </View>
          ) : null
        }
        leading={<Clock size={20} color={colors.inkSoft} />}
        onPress={() => {
          (navigation.navigate as any)('SessionDetail', { sessionId: item.id });
        }}
      />
    );
  };

  const handleRefresh = () => {
    refetch();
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
      {isError && (
        <View style={styles.errorContainer}>
          <Text style={[typography.body, { color: colors.inkFaint }]}>Impossible de charger les sessions</Text>
        </View>
      )}

      {filteredSessions.length === 0 && !isLoading ? (
        <View style={styles.emptyState}>
          <Text style={[typography.h2, { color: colors.ink, fontWeight: '700' }]}>
            {searchQuery.trim() ? 'Aucune session ne correspond à la recherche' : 'Aucune session clôturée'}
          </Text>
        </View>
      ) : (
        <SectionList
          sections={groupedSessions}
          renderItem={renderItem}
          renderSectionHeader={renderSectionHeader}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          stickySectionHeadersEnabled={true}
          showsVerticalScrollIndicator={false}
          style={{ backgroundColor: colors.surface }}
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage) {
              fetchNextPage();
            }
          }}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            isFetchingNextPage
              ? <ActivityIndicator style={styles.footerLoader} color={colors.forest} />
              : undefined
          }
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  sectionHeaderContainer: {
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 8,
  },
  statusBadge: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  ecartBadge: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  errorContainer: { paddingHorizontal: 16, paddingVertical: 16 },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 48 },
  listContent: { paddingBottom: 100 },
  footerLoader: { marginVertical: 16 },
});
