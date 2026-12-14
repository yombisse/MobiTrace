import React, { useRef, useState } from 'react';
import { View, ScrollView, StyleSheet, Text, ActivityIndicator, Pressable, RefreshControl, Dimensions, Image, StatusBar } from 'react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { useTheme } from '../../theme';
import { OuvrirCaisseBottomSheet, CloturerCaisseBottomSheet, AjusterCaisseBottomSheet } from '../../components/modals';
import { useDashboardSummary } from '../../hooks/useDashboardSummary';
import { useCaisseDashboard } from '../../hooks/useCaisseDashboard';
import { useSessionStore } from '../../store/useSessionStore';
import { useStatusBarStore } from '../../store/useStatusBarStore';
import { Plus, Camera, Image as ImageIcon, ArrowUp, ArrowDown, Eye, EyeOff, Calendar, ChevronRight, CheckCircle, Circle, BarChart3, Wallet, XCircle } from 'lucide-react-native';
import dayjs from 'dayjs';
import 'dayjs/locale/fr';

dayjs.locale('fr');

export function HomeScreen() {
  const navigation = useNavigation();
  const isFocused = useIsFocused();
  const setStatusBar = useStatusBarStore((state) => state.setStatusBar);
  const { colors, spacing, radius, typography } = useTheme();
  const agent = useSessionStore((state) => state.agent);
  const { data: dashboardData, isLoading, refetch: refetchDashboard } = useDashboardSummary();
  const { data: caisseData, sessionsEnAttente, isLoading: caisseLoading, refetch: refetchCaisse } = useCaisseDashboard();
  const scrollViewRef = useRef<any>(null);
  const [showBalances, setShowBalances] = useState(true);
  const [selectedReseau, setSelectedReseau] = useState<any>(null);
  const [showOuvrirCaisse, setShowOuvrirCaisse] = useState(false);
  const [showCloturerCaisse, setShowCloturerCaisse] = useState(false);
  const [showAjusterCaisse, setShowAjusterCaisse] = useState(false);

  React.useEffect(() => {
    setStatusBar(isFocused ? '#0F6B4F' : null, isFocused ? 'light-content' : null);
    return () => setStatusBar(null, null);
  }, [isFocused, setStatusBar]);

  const screenWidth = Dimensions.get('window').width;
  const networkCardWidth = screenWidth * 0.78; // 78% de l'écran

  const formatAmount = (amount: number | string | null | undefined) => {
    if (amount === null || amount === undefined) return '0';
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(numAmount)) return '0';
    return Math.abs(numAmount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  };

  const recentTransactions = dashboardData?.dernieres_transactions?.slice(0, 3) || [];
  const hasTransactions = recentTransactions.length > 0;

  const handleRefresh = () => {
    refetchDashboard();
    refetchCaisse();
  };

  const handleNewTransaction = (mode: 'manual' | 'scan' | 'gallery') => {
    (navigation as any).navigate('Transactions', {
      screen: 'NewTransaction',
      params: { mode },
    });
  };

  const handleReseauPress = (reseau: any) => {
    setSelectedReseau(reseau);

    if (!reseau.session || reseau.session.statut === 'inexistante' || reseau.session.statut === 'cloturee') {
      setShowOuvrirCaisse(true);
    } else if (reseau.session.statut === 'ouverte') {
      setShowCloturerCaisse(true);
    }
  };

  const handleCaisseOuverte = () => {
    setShowOuvrirCaisse(false);
    refetchCaisse();
  };

  const handleCaisseCloturee = () => {
    setShowCloturerCaisse(false);
    setSelectedReseau(null);
    refetchCaisse();
  };

  const getNetworkColor = (code: string) => {
    switch (code) {
      case 'MV': return '#0072BC'; // Moov bleu
      case 'OM': return '#FF7900'; // Orange
      case 'TM': return '#1E3A8A'; // Telecel
      default: return '#0F6B4F';
    }
  };

  const getNetworkInitials = (nom: string) => {
    return nom.split(' ').map(word => word[0]).join('').substring(0, 2).toUpperCase();
  };

  const renderHeader = () => (
    <View style={[styles.headerContainer, { backgroundColor: '#0F6B4F' }]}>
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
          <Pressable 
            onPress={() => setShowBalances(!showBalances)} 
            style={[styles.iconButton, { backgroundColor: 'rgba(255, 255, 255, 0.15)' }]}
          >
            {showBalances ? <EyeOff size={20} color="#FFFFFF" /> : <Eye size={20} color="#FFFFFF" />}
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.networkScroll}
        >
          {caisseData && caisseData.length > 0 ? (
            caisseData.map((item) => {
              const sessionStatus = item.session?.statut;
              const isClosed = sessionStatus !== 'ouverte';
              
              return (
                <Pressable
                  key={item.reseau.id}
                  style={[
                    styles.networkCard,
                    { 
                      width: networkCardWidth,
                      opacity: isClosed ? 0.6 : 1,
                    }
                  ]}
                  onPress={() => handleReseauPress(item)}
                >
                  <View style={styles.networkCardHeader}>
                    <View style={styles.networkInfoRow}>
                      {item.reseau.logo ? (
                        <Image 
                          source={{ uri: item.reseau.logo }} 
                          style={styles.networkLogo}
                          resizeMode="contain"
                        />
                      ) : (
                        <View style={[styles.networkBadge, { backgroundColor: getNetworkColor(item.reseau.code) }]}>
                          <Text style={[typography.h2, { color: '#FFFFFF', fontWeight: '700', fontSize: 14 }]}>
                            {getNetworkInitials(item.reseau.nom)}
                          </Text>
                        </View>
                      )}
                      <Text style={[typography.body, { color: '#FFFFFF', fontWeight: '600', marginLeft: 8 }]}>
                        {item.reseau.nom}
                      </Text>
                    </View>
                    <View style={styles.networkActions}>
                      <View style={[
                        styles.statusBadge,
                        sessionStatus === 'ouverte' ? { backgroundColor: '#10B981' } : { backgroundColor: '#EF4444' }
                      ]}>
                        <View style={[
                          styles.statusDot,
                          { backgroundColor: '#FFFFFF' }
                        ]} />
                        <Text style={[
                          typography.caption,
                          { 
                            fontWeight: '600', 
                            marginLeft: 4,
                            color: '#FFFFFF'
                          }
                        ]}>
                          {sessionStatus === 'ouverte' ? 'Ouverte' : 'Fermée'}
                        </Text>
                      </View>
                      <Pressable
                        onPress={() => {
                          setSelectedReseau(item);
                          setShowAjusterCaisse(true);
                        }}
                        style={styles.moreButton}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      >
                        <Wallet size={24} color="rgba(255, 255, 255, 0.9)" />
                      </Pressable>
                    </View>
                  </View>
                  
                  <View style={styles.balanceRow}>
                    <View style={styles.balanceColumn}>
                      <Text style={[typography.caption, { color: 'rgba(255, 255, 255, 0.7)' }]}>Float</Text>
                      <Text style={[typography.h2, { color: '#FFFFFF', fontWeight: '700', fontSize: 17 }]}>
                        {showBalances ? `${formatAmount(item.solde_float)} FCFA` : '•••••'}
                      </Text>
                    </View>
                    <View style={styles.balanceDivider} />
                    <View style={styles.balanceColumn}>
                      <Text style={[typography.caption, { color: 'rgba(255, 255, 255, 0.7)' }]}>Cash</Text>
                      <Text style={[typography.h2, { color: '#FFFFFF', fontWeight: '700', fontSize: 17 }]}>
                        {showBalances ? `${formatAmount(item.solde_cash)} FCFA` : '•••••'}
                      </Text>
                    </View>
                  </View>

                  {isClosed && (
                    <Pressable onPress={() => handleReseauPress(item)}>
                      <Text style={[typography.caption, { color: 'rgba(255, 255, 255, 0.9)', fontWeight: '600', marginTop: 8 }]}>
                        Ouvrir la caisse
                      </Text>
                    </Pressable>
                  )}
                </Pressable>
              );
            })
          ) : null}
        </ScrollView>
      </View>
    </View>
  );

  const renderActionButtons = () => (
    <View style={[styles.actionButtonsContainer, { paddingHorizontal: 24 }]}>
      <View style={styles.actionButtonsRow}>
        <View style={[styles.actionButtonPrimary, { backgroundColor: colors.amber }]}>
          <Text style={[typography.body, { color: colors.surface, fontWeight: '600' }]}>
            Nouvelle transaction
          </Text>
          <View style={styles.transactionModeActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Nouvelle transaction manuelle"
              onPress={() => handleNewTransaction('manual')}
              style={styles.transactionModeButton}
            >
              <Plus size={20} color={colors.surface} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Scanner une pièce pour une transaction"
              onPress={() => handleNewTransaction('scan')}
              style={styles.transactionModeButton}
            >
              <Camera size={20} color={colors.surface} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Choisir une pièce dans la galerie"
              onPress={() => handleNewTransaction('gallery')}
              style={styles.transactionModeButton}
            >
              <ImageIcon size={20} color={colors.surface} />
            </Pressable>
          </View>
        </View>
        <Pressable
          style={[styles.actionButtonSecondary, { backgroundColor: colors.surface }]}
          onPress={() => (navigation as any).navigate('Transactions', { screen: 'TransactionsList' })}
        >
          <View style={styles.actionButtonIcon}>
            <BarChart3 size={20} color={colors.ink} />
          </View>
          <Text style={[typography.body, { color: colors.ink, fontWeight: '600', marginTop: 6 }]}>
            Historique
          </Text>
        </Pressable>
      </View>
    </View>
  );

  const renderDailySummary = () => {
    const totalDepots = parseFloat(String(dashboardData?.total_depots || 0));
    const totalRetraits = parseFloat(String(dashboardData?.total_retraits || 0));
    const nbTransactions = dashboardData?.nombre_transactions || 0;

    return (
      <View style={{ paddingHorizontal: 24, marginTop: 24 }}>
        <View style={styles.sectionHeader}>
          <Text style={[typography.h2, { color: colors.ink, fontWeight: '700' }]}>
            Résumé du jour
          </Text>
          <Text style={[typography.caption, { color: colors.inkSoft }]}>
            {dayjs().format('D MMMM')}
          </Text>
        </View>

        <View style={styles.summaryCards}>
          <View style={[styles.summaryCardItem, { backgroundColor: colors.surface }]}>
            <Text style={[typography.caption, { color: colors.inkSoft }]}>Dépôts</Text>
            <Text style={[typography.h2, { color: '#10B981', fontWeight: '700', marginTop: 4 }]}>
              {totalDepots > 0 ? `+${formatAmount(totalDepots)} FCFA` : '0 FCFA'}
            </Text>
          </View>
          <View style={[styles.summaryCardItem, { backgroundColor: colors.surface }]}>
            <Text style={[typography.caption, { color: colors.inkSoft }]}>Retraits</Text>
            <Text style={[typography.h2, { color: '#EF4444', fontWeight: '700', marginTop: 4 }]}>
              {totalRetraits > 0 ? `-${formatAmount(totalRetraits)} FCFA` : '0 FCFA'}
            </Text>
          </View>
          <View style={[styles.summaryCardItem, { backgroundColor: colors.surface }]}>
            <Text style={[typography.caption, { color: colors.inkSoft }]}>Opérations</Text>
            <Text style={[typography.h2, { color: colors.ink, fontWeight: '700', marginTop: 4 }]}>
              {nbTransactions}
            </Text>
          </View>
        </View>
      </View>
    );
  };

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
                Voir tout ›
              </Text>
            </View>
          </Pressable>
        </View>

        <View style={[styles.transactionsCard, { backgroundColor: colors.surface }]}>
          {recentTransactions.map((transaction, index) => {
            const isDepot = transaction.type_operation === 'depot';
            const clientName = transaction.client?.nom || transaction.client?.prenoms 
              ? `${transaction.client?.nom || ''} ${transaction.client?.prenoms || ''}`.trim()
              : 'Client inconnu';
            const time = dayjs(transaction.created_at).format('HH:mm');
            const networkName = transaction.reseau?.nom || 'Réseau';
            
            return (
              <View key={transaction.id}>
                <View style={styles.transactionRow}>
                  <View style={[
                    styles.transactionIcon,
                    { backgroundColor: isDepot ? '#D1FAE5' : '#FEE2E2' }
                  ]}>
                    {isDepot ? (
                      <ArrowUp size={16} color="#10B981" />
                    ) : (
                      <ArrowDown size={16} color="#EF4444" />
                    )}
                  </View>
                  <View style={styles.transactionInfo}>
                    <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
                      {clientName}
                    </Text>
                    <Text style={[typography.caption, { color: colors.inkSoft, marginTop: 2 }]}>
                      {isDepot ? 'Dépôt' : 'Retrait'} · {time} · {networkName}
                    </Text>
                  </View>
                  <View style={styles.transactionAmount}>
                    <Text style={[
                      typography.h2,
                      { 
                        color: isDepot ? '#10B981' : '#EF4444',
                        fontWeight: '700'
                      }
                    ]}>
                      {isDepot ? '+' : '-'}{formatAmount(transaction.montant)} FCFA
                    </Text>
                    <View style={styles.validatedBadge}>
                      <CheckCircle size={12} color="#10B981" />
                      <Text style={[typography.micro, { color: '#10B981', fontWeight: '600', marginLeft: 2 }]}>
                        Validée
                      </Text>
                    </View>
                  </View>
                </View>
                {index < recentTransactions.length - 1 && (
                  <View style={[styles.transactionDivider, { backgroundColor: colors.line }]} />
                )}
              </View>
            );
          })}
        </View>
      </View>
    );
  };

  if (isLoading || caisseLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.forest} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {isFocused && <StatusBar barStyle="light-content" />}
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
        <View style={{ height: 100 }} />
      </ScrollView>

      {selectedReseau && (
        <OuvrirCaisseBottomSheet
          reseau={selectedReseau.reseau}
          visible={showOuvrirCaisse}
          onClose={() => setShowOuvrirCaisse(false)}
          onOuverte={handleCaisseOuverte}
        />
      )}

      {selectedReseau && selectedReseau.session && (
        <CloturerCaisseBottomSheet
          session={selectedReseau.session}
          visible={showCloturerCaisse}
          onClose={() => setShowCloturerCaisse(false)}
          onCloturee={handleCaisseCloturee}
        />
      )}

      {selectedReseau && (
        <AjusterCaisseBottomSheet
          visible={showAjusterCaisse}
          onClose={() => setShowAjusterCaisse(false)}
          onAjustementGlobal={() => {
            setShowAjusterCaisse(false);
            const sessionStatus = selectedReseau.session?.statut;
            if (sessionStatus === 'ouverte') {
              (navigation as any).navigate('CaisseStack', {
                screen: 'AjusterCaisse',
                params: {
                  reseauId: selectedReseau.reseau.id,
                  reseauNom: selectedReseau.reseau.nom,
                  type: 'global',
                },
              });
            } else {
              setShowOuvrirCaisse(true);
            }
          }}
          onAjustementFloat={() => {
            setShowAjusterCaisse(false);
            const sessionStatus = selectedReseau.session?.statut;
            if (sessionStatus === 'ouverte') {
              (navigation as any).navigate('CaisseStack', {
                screen: 'AjusterCaisse',
                params: {
                  reseauId: selectedReseau.reseau.id,
                  reseauNom: selectedReseau.reseau.nom,
                  type: 'float',
                },
              });
            } else {
              setShowOuvrirCaisse(true);
            }
          }}
          onAjustementCash={() => {
            setShowAjusterCaisse(false);
            const sessionStatus = selectedReseau.session?.statut;
            if (sessionStatus === 'ouverte') {
              (navigation as any).navigate('CaisseStack', {
                screen: 'AjusterCaisse',
                params: {
                  reseauId: selectedReseau.reseau.id,
                  reseauNom: selectedReseau.reseau.nom,
                  type: 'cash',
                },
              });
            } else {
              setShowOuvrirCaisse(true);
            }
          }}
          onCorrigerErreur={() => {
            setShowAjusterCaisse(false);
            const sessionStatus = selectedReseau.session?.statut;
            if (sessionStatus === 'ouverte') {
              (navigation as any).navigate('CaisseStack', {
                screen: 'AjusterCaisse',
                params: {
                  reseauId: selectedReseau.reseau.id,
                  reseauNom: selectedReseau.reseau.nom,
                  type: 'correction',
                },
              });
            } else {
              setShowOuvrirCaisse(true);
            }
          }}
          reseauNom={selectedReseau.reseau.nom}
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
  networkScroll: {
    gap: 12,
    paddingRight: 24,
    marginTop: 20,
  },
  networkCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 16,
    padding: 16,
    marginRight: 12,
  },
  networkCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  networkInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  networkLogo: {
    width: 32,
    height: 32,
  },
  networkBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  networkActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  moreButton: {
    padding: 4,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  balanceRow: {
    flexDirection: 'row',
    marginTop: 12,
  },
  balanceColumn: {
    flex: 1,
  },
  balanceDivider: {
    width: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    marginHorizontal: 12,
  },
  actionButtonsContainer: {
    marginTop: 20,
    marginBottom: 24,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButtonPrimary: {
    flex: 1,
    borderRadius: 16,
    padding: 12,
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  actionButtonSecondary: {
    flex: 1,
    borderRadius: 16,
    padding: 12,
    alignItems: 'flex-start',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  actionButtonIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  transactionModeActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  transactionModeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  summaryCards: {
    flexDirection: 'row',
    gap: 8,
  },
  summaryCardItem: {
    flex: 1,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
  },
  seeAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  transactionsCard: {
    borderRadius: 16,
    padding: 16,
  },
  transactionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  transactionIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  transactionInfo: {
    flex: 1,
    marginLeft: 12,
  },
  transactionAmount: {
    alignItems: 'flex-end',
  },
  validatedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  transactionDivider: {
    height: 1,
    marginVertical: 8,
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
});
