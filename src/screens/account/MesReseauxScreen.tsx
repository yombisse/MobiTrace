import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator, Pressable, Alert, RefreshControl } from 'react-native';
import { CommonActions, useNavigation } from '@react-navigation/native';
import { useTheme } from '../../theme';
import { useQueryClient } from '@tanstack/react-query';
import { ReseauListItem, AddReseauModal, EditReseauModal } from '../../components/feature';
import { FloatingActionButton } from '../../components/ui/FloatingActionButton';
import NetworkService from '../../services/NetworkService';
import { Reseau, CreateReseauRequest, UpdateReseauRequest } from '../../api/types';
import { ArrowLeft, RefreshCw, Plus } from 'lucide-react-native';
import { extractApiError, getDisplayErrorMessage } from '../../utils/apiError';
import { useSessionStore } from '../../store/useSessionStore';

function getNetworkErrorMessage(err: unknown): string {
  const { status, errors, message } = extractApiError(err);
  if (status === 404) {
    return 'Ce réseau est introuvable ou n’est plus accessible avec ce compte.';
  }
  if (status === 422) {
    const fieldLabels: Record<string, string> = {
      nom: 'Nom',
      code: 'Code',
      logo: 'Logo',
    };
    const validationMessages = Object.entries(errors ?? {})
      .flatMap(([field, messages]) =>
        (Array.isArray(messages) ? messages : []).map((text) =>
          `${fieldLabels[field] ?? field} : ${text}`,
        ),
      );
    return validationMessages.length
      ? validationMessages.join('\n')
      : getDisplayErrorMessage(err) || message;
  }
  return status ? getDisplayErrorMessage(err) : 'Vérifiez votre connexion internet et réessayez.';
}

export function MesReseauxScreen() {
  const navigation = useNavigation();
  const { colors, typography } = useTheme();
  const queryClient = useQueryClient();
  const goToProfile = () => {
    navigation.getParent()?.dispatch(
      CommonActions.navigate('Profil', { screen: 'Account' }),
    );
  };
  const agentId = useSessionStore((state) => state.agent?.id);
  const [reseaux, setReseaux] = useState<Reseau[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [updatingReseauId, setUpdatingReseauId] = useState<string | null>(null);
  const [isAddModalVisible, setIsAddModalVisible] = useState(false);
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [editingReseau, setEditingReseau] = useState<Reseau | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const latestFetchId = useRef(0);

  const fetchReseaux = useCallback(async (refresh = false) => {
    const fetchId = ++latestFetchId.current;
    try {
      if (refresh) setIsRefreshing(true);
      else setIsLoading(true);
      setError(null);
      const data = await NetworkService.getMesReseaux();
      if (fetchId === latestFetchId.current) setReseaux(data);
    } catch (err) {
      console.error('Error fetching réseaux:', err);
      if (fetchId === latestFetchId.current) setError(getNetworkErrorMessage(err));
    } finally {
      if (fetchId === latestFetchId.current) {
        if (refresh) setIsRefreshing(false);
        else setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    setReseaux([]);
    fetchReseaux();
  }, [agentId, fetchReseaux]);

  const handleToggle = async (reseau: Reseau) => {
    const previousActif = reseau.actif;
    const newActif = !previousActif;

    // Optimistic update
    setReseaux(prev =>
      prev.map(r => r.id === reseau.id ? { ...r, actif: newActif } : r)
    );

    try {
      setUpdatingReseauId(reseau.id);
      await NetworkService.updateReseauActif(reseau.id, newActif);
      
      // Invalidate queries to refresh other screens immediately
      queryClient.invalidateQueries({ queryKey: ['reseaux'] });
      queryClient.invalidateQueries({ queryKey: ['mes-reseaux'] });
    } catch (err) {
      console.error('Error updating réseau:', err);
      // Revert on error
      setReseaux(prev =>
        prev.map(r => r.id === reseau.id ? { ...r, actif: previousActif } : r)
      );
      Alert.alert('Erreur', getNetworkErrorMessage(err));
    } finally {
      setUpdatingReseauId(null);
    }
  };

  const handleAddReseau = async (data: CreateReseauRequest) => {
    try {
      setIsAdding(true);
      await NetworkService.createNetwork(data);
      setIsAddModalVisible(false);
      await fetchReseaux(true);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['reseaux'] }),
        queryClient.invalidateQueries({ queryKey: ['mes-reseaux'] }),
      ]);
      Alert.alert('Succès', 'Réseau ajouté avec succès');
    } catch (err) {
      const { status, message, errors } = extractApiError(err);
      console.error('Error adding réseau:', {
        status,
        message,
        validationFields: errors ? Object.keys(errors) : [],
      });
      Alert.alert('Erreur', getNetworkErrorMessage(err));
    } finally {
      setIsAdding(false);
    }
  };

  const handleEditReseau = async (data: UpdateReseauRequest) => {
    if (!editingReseau) return;

    try {
      setIsUpdating(true);
      const updatedReseau = await NetworkService.updateNetwork(editingReseau.id, data);
      setReseaux(prev =>
        prev.map(r => r.id === editingReseau.id ? updatedReseau : r)
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['reseaux'] }),
        queryClient.invalidateQueries({ queryKey: ['mes-reseaux'] }),
      ]);
      setIsEditModalVisible(false);
      setEditingReseau(null);
      Alert.alert('Succès', 'Réseau mis à jour avec succès');
    } catch (err) {
      console.error('Error updating réseau:', err);
      Alert.alert('Erreur', getNetworkErrorMessage(err));
    } finally {
      setIsUpdating(false);
    }
  };

  const handleEditPress = (reseau: Reseau) => {
    setEditingReseau(reseau);
    setIsEditModalVisible(true);
  };

  const handleDeletePress = (reseau: Reseau) => {
    Alert.alert(
      'Supprimer le réseau',
      `Êtes-vous sûr de vouloir supprimer le réseau "${reseau.nom}" ?`,
      [
        {
          text: 'Annuler',
          style: 'cancel',
        },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => handleDeleteReseau(reseau.id),
        },
      ]
    );
  };

  const handleDeleteReseau = async (reseauId: string) => {
    try {
      await NetworkService.deleteNetwork(reseauId);
      setReseaux(prev => prev.filter(r => r.id !== reseauId));
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['reseaux'] }),
        queryClient.invalidateQueries({ queryKey: ['mes-reseaux'] }),
      ]);
      Alert.alert('Succès', 'Réseau supprimé avec succès');
    } catch (err) {
      console.error('Error deleting réseau:', err);
      Alert.alert('Erreur', getNetworkErrorMessage(err));
    }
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

  if (error) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View style={[styles.header, { backgroundColor: colors.surface }]}>
          <Pressable
            style={[styles.backButton, { backgroundColor: colors.mint }]}
            onPress={goToProfile}
          >
            <ArrowLeft size={20} color={colors.forest} />
          </Pressable>
          <Text style={[typography.h1, { color: colors.ink, fontWeight: '700', marginLeft: 12 }]}>
            Mes réseaux
          </Text>
        </View>

        <View style={styles.errorContainer}>
          <Text style={[typography.body, { color: colors.inkSoft, textAlign: 'center', marginBottom: 16 }]}>
            {error}
          </Text>
          <Pressable
            style={[styles.retryButton, { backgroundColor: colors.forest }]}
            onPress={() => fetchReseaux()}
          >
            <RefreshCw size={18} color={colors.surface} />
            <Text style={[typography.body, { color: colors.surface, fontWeight: '600', marginLeft: 8 }]}>
              Réessayer
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.surface }]}>
        <Pressable
          style={[styles.backButton, { backgroundColor: colors.mint }]}
          onPress={goToProfile}
        >
          <ArrowLeft size={20} color={colors.forest} />
        </Pressable>
        <Text style={[typography.h1, { color: colors.ink, fontWeight: '700', marginLeft: 12 }]}>
          Mes réseaux
        </Text>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={() => fetchReseaux(true)} />}
      >
        {/* Help Text */}
        <View style={styles.helpContainer}>
          <Text style={[typography.body, { color: colors.inkSoft, textAlign: 'center' }]}>
            Activez les réseaux que vous exploitez réellement.
          </Text>
        </View>

        {/* List */}
        <View style={[styles.listContainer, { backgroundColor: colors.surface }]}>
          {reseaux.map((reseau) => (
            <ReseauListItem
              key={reseau.id}
              reseau={reseau}
              onToggle={() => handleToggle(reseau)}
              onEdit={() => handleEditPress(reseau)}
              onDelete={() => handleDeletePress(reseau)}
              loading={updatingReseauId === reseau.id}
            />
          ))}
        </View>

        {reseaux.length === 0 && (
          <View style={styles.emptyContainer}>
            <Text style={[typography.body, { color: colors.inkSoft, textAlign: 'center' }]}>
              Aucun réseau disponible
            </Text>
            <Pressable
              style={[styles.addEmptyButton, { backgroundColor: colors.forest }]}
              onPress={() => setIsAddModalVisible(true)}
            >
              <Plus size={18} color={colors.surface} />
              <Text style={[typography.body, { color: colors.surface, fontWeight: '600', marginLeft: 8 }]}>
                Ajouter un réseau
              </Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      {/* Add Modal */}
      <AddReseauModal
        isVisible={isAddModalVisible}
        onClose={() => setIsAddModalVisible(false)}
        onAdd={handleAddReseau}
        isLoading={isAdding}
      />

      {/* Edit Modal */}
      {editingReseau && (
        <EditReseauModal
          isVisible={isEditModalVisible}
          onClose={() => {
            setIsEditModalVisible(false);
            setEditingReseau(null);
          }}
          onUpdate={handleEditReseau}
          isLoading={isUpdating}
          initialData={{
            nom: editingReseau.nom,
            logo: editingReseau.logo,
          }}
        />
      )}

      {/* FAB */}
      <FloatingActionButton
        onPress={() => setIsAddModalVisible(true)}
        icon={<Plus size={24} color={colors.surface} />}
      />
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
  helpContainer: {
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  listContainer: {
    marginTop: 8,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  emptyContainer: {
    paddingVertical: 48,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  addEmptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    marginTop: 16,
  },
});
