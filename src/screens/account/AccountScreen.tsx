import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Pressable, ActivityIndicator, TextInput, Alert } from 'react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { StatusBar } from 'react-native';
import { useTheme } from '../../theme';
import { useSessionStore } from '../../store/useSessionStore';
import { Button, Avatar } from '../../components/ui';
import { ProfilePhotoPicker } from '../../components/feature';
import { ChangePasswordModal } from '../../components/modals';
import AuthService from '../../services/AuthService';
import { User as UserType } from '../../api/types';
import { LogOut, User, MapPin, Phone, Bell, Lock, HelpCircle, ChevronRight, Edit, Check, X, Network, FileText } from 'lucide-react-native';
import { useStatusBarStore } from '../../store/useStatusBarStore';
import { openLegalNotice } from '../../utils/legal';

export function AccountScreen() {
  const navigation = useNavigation();
  const isFocused = useIsFocused();
  const setStatusBar = useStatusBarStore((state) => state.setStatusBar);
  const { colors, typography, spacing } = useTheme();
  const { agent, user, logout } = useSessionStore();
  const [isLoggingOut, setIsLoggingOut] = React.useState(false);
  const [userDetails, setUserDetails] = useState<UserType | null>(null);
  const [isLoadingUser, setIsLoadingUser] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editedPhoto, setEditedPhoto] = useState<string>('');
  const [editedData, setEditedData] = useState({
    name: '',
    email: '',
    localisation_point: '',
  });
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);

  useEffect(() => {
    setStatusBar(isFocused ? '#0F6B4F' : null, isFocused ? 'light-content' : null);
    return () => setStatusBar(null, null);
  }, [isFocused, setStatusBar]);

  useEffect(() => {
    fetchUserDetails();
  }, []);

  const fetchUserDetails = async () => {
    try {
      setIsLoadingUser(true);
      const currentUser = await AuthService.getCurrentUser();
      setUserDetails(currentUser);
    } catch (error) {
      console.error('Error fetching user details:', error);
    } finally {
      setIsLoadingUser(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Confirmer la déconnexion',
      'Voulez-vous vraiment vous déconnecter de votre compte ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Déconnexion',
          style: 'destructive',
          onPress: async () => {
            setIsLoggingOut(true);
            try {
              await logout();
            } catch (error) {
              console.error('Logout error:', error);
            } finally {
              setIsLoggingOut(false);
            }
          },
        },
      ],
    );
  };

  const handleEdit = () => {
    if (userDetails) {
      setEditedData({
        name: userDetails.name || '',
        email: userDetails.email || '',
        localisation_point: userDetails.localisation_point || '',
      });
      setEditedPhoto(userDetails.photo || '');
      setIsEditing(true);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditedPhoto('');
    setEditedData({
      name: '',
      email: '',
      localisation_point: '',
    });
  };

  const handleSave = async () => {
    if (!userDetails) return;

    setIsSaving(true);
    try {
      const updatedUser = await AuthService.updateProfile({
        name: editedData.name,
        email: editedData.email,
        localisation_point: editedData.localisation_point,
        photo: editedPhoto || null,
      });
      setUserDetails(updatedUser);
      setEditedPhoto('');
      setIsEditing(false);
      Alert.alert('Succès', 'Profil mis à jour avec succès');
    } catch (error) {
      console.error('Error updating profile:', error);
      Alert.alert('Erreur', 'Impossible de mettre à jour le profil');
    } finally {
      setIsSaving(false);
    }
  };

  const getAbbreviatedName = (fullName: string | undefined) => {
    if (!fullName) return '';
    const parts = fullName.split(' ');
    if (parts.length >= 2) {
      return `${parts[0]} ${parts[1].charAt(0)}.`;
    }
    return fullName;
  };

  const getInitials = (fullName: string | undefined) => {
    if (!fullName) return '';
    const parts = fullName.split(' ');
    if (parts.length >= 2) {
      return `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase();
    }
    return fullName.substring(0, 2).toUpperCase();
  };

  const formatPhoneNumber = (phone: string | undefined) => {
    if (!phone) return '+226 70 00 00 00';
    // Format: +226 XX XX XX XX
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.startsWith('226')) {
      const rest = cleaned.substring(3);
      if (rest.length === 8) {
        return `+226 ${rest.substring(0, 2)} ${rest.substring(2, 4)} ${rest.substring(4, 6)} ${rest.substring(6)}`;
      }
    }
    return phone;
  };

  const getLocation = () => {
    if (userDetails?.localisation_point) return userDetails.localisation_point;
    if (agent?.localisationPoint) return agent.localisationPoint;
    return '';
  };

  const getDisplayName = () => {
    if (userDetails?.name) return userDetails.name;
    if (agent?.nom) return agent.nom;
    return '';
  };

  const getAgentCode = () => {
    if (userDetails?.code_agent) return userDetails.code_agent;
    if (agent?.codeAgent) return agent.codeAgent;
    return '';
  };

  const getPhoneNumber = () => {
    if (userDetails?.telephone) return userDetails.telephone;
    if (agent?.telephone) return agent.telephone;
    return '';
  };

  const getEmail = () => {
    if (userDetails?.email) return userDetails.email;
    return '';
  };

  if (isLoadingUser) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
        {isFocused && <StatusBar barStyle="light-content" />}
        <ActivityIndicator size="large" color={colors.forest} />
      </View>
    );
  }

  if (!userDetails) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' }]}>
        {isFocused && <StatusBar barStyle="light-content" />}
        <Text style={[typography.body, { color: colors.ink }]}>
          Impossible de charger les informations de l'agent
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {isFocused && <StatusBar barStyle="light-content" />}
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Profile Header */}
        <View style={[styles.profileHeader, { backgroundColor: '#0F6B4F' }]}>
          <View style={styles.profileContent}>
            <View style={styles.avatar}>
              {isEditing ? (
                <ProfilePhotoPicker
                  currentPhoto={editedPhoto}
                  onPhotoSelected={setEditedPhoto}
                  size={72}
                  editable={true}
                />
              ) : (
                <Avatar
                  size={72}
                  source={userDetails?.photo || undefined}
                  initials={getInitials(getDisplayName())}
                />
              )}
            </View>
            <Text style={[typography.h1, { color: colors.surface, fontWeight: '700', marginTop: 16 }]}>
              {getDisplayName()}
            </Text>
            <View style={[styles.statusBadge, { backgroundColor: 'rgba(255, 255, 255, 0.2)' }]}>
              <Text style={[typography.caption, { color: colors.surface, fontWeight: '600' }]}>
                Agent Certifié MobiTrace
              </Text>
            </View>
            <View style={styles.agentInfo}>
              <Text style={[typography.caption, { color: 'rgba(255, 255, 255, 0.8)' }]}>
                ID: {getAgentCode()}
              </Text>
              <Text style={[typography.caption, { color: 'rgba(255, 255, 255, 0.8)' }]}>
                {getLocation()}
              </Text>
            </View>
          </View>
        </View>

        {/* Profile Details Section */}
        <View style={[styles.section, { paddingHorizontal: 24 }]}>
          <View style={styles.sectionHeader}>
            <Text style={[typography.h2, { color: colors.ink, fontWeight: '700' }]}>
              Détails du profil
            </Text>
            {!isEditing && (
              <Pressable
                style={[styles.editButton, { backgroundColor: colors.mint }]}
                onPress={handleEdit}
              >
                <Edit size={16} color={colors.forestDeep} />
              </Pressable>
            )}
          </View>
          <View style={[styles.card, { backgroundColor: colors.surface }]}>
            <View style={styles.detailRow}>
              <View style={[styles.detailIcon, { backgroundColor: colors.mint }]}>
                <User size={18} color={colors.forestDeep} />
              </View>
              <View style={styles.detailContent}>
                <Text style={[typography.caption, { color: colors.inkSoft }]}>
                  Nom complet
                </Text>
                {isEditing ? (
                  <TextInput
                    style={[styles.editInput, { color: colors.ink, borderColor: colors.line }]}
                    value={editedData.name}
                    onChangeText={(text) => setEditedData({ ...editedData, name: text })}
                    placeholder="Nom complet"
                  />
                ) : (
                  <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
                    {getDisplayName()}
                  </Text>
                )}
              </View>
            </View>
            <View style={[styles.detailDivider, { backgroundColor: colors.line }]} />
            <View style={styles.detailRow}>
              <View style={[styles.detailIcon, { backgroundColor: colors.mint }]}>
                <Phone size={18} color={colors.forestDeep} />
              </View>
              <View style={styles.detailContent}>
                <Text style={[typography.caption, { color: colors.inkSoft }]}>
                  Téléphone
                </Text>
                <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
                  {formatPhoneNumber(getPhoneNumber())}
                </Text>
              </View>
            </View>
            <View style={[styles.detailDivider, { backgroundColor: colors.line }]} />
            <View style={styles.detailRow}>
              <View style={[styles.detailIcon, { backgroundColor: colors.mint }]}>
                <MapPin size={18} color={colors.forestDeep} />
              </View>
              <View style={styles.detailContent}>
                <Text style={[typography.caption, { color: colors.inkSoft }]}>
                  Localisation du point
                </Text>
                {isEditing ? (
                  <TextInput
                    style={[styles.editInput, { color: colors.ink, borderColor: colors.line }]}
                    value={editedData.localisation_point}
                    onChangeText={(text) => setEditedData({ ...editedData, localisation_point: text })}
                    placeholder="Localisation du point"
                  />
                ) : (
                  <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
                    {getLocation()}
                  </Text>
                )}
              </View>
            </View>
            <View style={[styles.detailDivider, { backgroundColor: colors.line }]} />
            <View style={styles.detailRow}>
              <View style={[styles.detailIcon, { backgroundColor: colors.mint }]}>
                <Bell size={18} color={colors.forestDeep} />
              </View>
              <View style={styles.detailContent}>
                <Text style={[typography.caption, { color: colors.inkSoft }]}>
                  Email
                </Text>
                {isEditing ? (
                  <TextInput
                    style={[styles.editInput, { color: colors.ink, borderColor: colors.line }]}
                    value={editedData.email}
                    onChangeText={(text) => setEditedData({ ...editedData, email: text })}
                    placeholder="Email"
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                ) : (
                  <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
                    {getEmail()}
                  </Text>
                )}
              </View>
            </View>
            {isEditing && (
              <View style={styles.editActions}>
                <Pressable
                  style={[styles.actionButton, { backgroundColor: colors.brick }]}
                  onPress={handleCancel}
                  disabled={isSaving}
                >
                  <X size={16} color={colors.surface} />
                  <Text style={[typography.caption, { color: colors.surface, fontWeight: '600', marginLeft: 4 }]}>
                    Annuler
                  </Text>
                </Pressable>
                <Pressable
                  style={[styles.actionButton, { backgroundColor: colors.forest }]}
                  onPress={handleSave}
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <ActivityIndicator size={16} color={colors.surface} />
                  ) : (
                    <Check size={16} color={colors.surface} />
                  )}
                  <Text style={[typography.caption, { color: colors.surface, fontWeight: '600', marginLeft: 4 }]}>
                    Enregistrer
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
        </View>

        {/* Settings Section */}
        <View style={[styles.section, { paddingHorizontal: 24 }]}>
          <Text style={[typography.h2, { color: colors.ink, fontWeight: '700', marginBottom: 16 }]}>
            Paramètres
          </Text>
          <View style={[styles.card, { backgroundColor: colors.surface }]}>
            <Pressable style={styles.menuItem}>
              <View style={[styles.menuIcon, { backgroundColor: colors.amberSoft }]}>
                <Bell size={18} color={colors.amber} />
              </View>
              <Text style={[typography.body, { color: colors.ink, flex: 1 }]}>
                Notifications
              </Text>
              <ChevronRight size={20} color={colors.inkFaint} />
            </Pressable>
            <View style={[styles.menuDivider, { backgroundColor: colors.line }]} />
            <Pressable style={styles.menuItem} onPress={() => navigation.navigate('MesReseaux' as never)}>
              <View style={[styles.menuIcon, { backgroundColor: colors.mint }]}>
                <Network size={18} color={colors.forestDeep} />
              </View>
              <Text style={[typography.body, { color: colors.ink, flex: 1 }]}>
                Mes réseaux
              </Text>
              <ChevronRight size={20} color={colors.inkFaint} />
            </Pressable>
            <View style={[styles.menuDivider, { backgroundColor: colors.line }]} />
            <Pressable style={styles.menuItem} onPress={() => setShowChangePasswordModal(true)}>
              <View style={[styles.menuIcon, { backgroundColor: colors.mint }]}>
                <Lock size={18} color={colors.forestDeep} />
              </View>
              <Text style={[typography.body, { color: colors.ink, flex: 1 }]}>
                Sécurité & PIN
              </Text>
              <ChevronRight size={20} color={colors.inkFaint} />
            </Pressable>
          </View>
        </View>

        {/* Help Section */}
        <View style={[styles.section, { paddingHorizontal: 24 }]}>
          <Text style={[typography.h2, { color: colors.ink, fontWeight: '700', marginBottom: 16 }]}>
            Aide
          </Text>
          <View style={[styles.card, { backgroundColor: colors.surface }]}>
            <Pressable style={styles.menuItem} onPress={() => navigation.navigate('HelpCenter' as never)}>
              <View style={[styles.menuIcon, { backgroundColor: colors.mint }]}>
                <HelpCircle size={18} color={colors.forestDeep} />
              </View>
              <Text style={[typography.body, { color: colors.ink, flex: 1 }]}>
                Centre d'assistance
              </Text>
              <ChevronRight size={20} color={colors.inkFaint} />
            </Pressable>
            <View style={[styles.menuDivider, { backgroundColor: colors.line }]} />
            <Pressable
              style={styles.menuItem}
              onPress={openLegalNotice}
              accessibilityRole="link"
              accessibilityLabel="Politique de confidentialité et conditions d’utilisation"
            >
              <View style={[styles.menuIcon, { backgroundColor: colors.mint }]}>
                <FileText size={18} color={colors.forestDeep} />
              </View>
              <Text style={[typography.body, { color: colors.ink, flex: 1 }]}>
                Politique de confidentialité et conditions d’utilisation
              </Text>
              <ChevronRight size={20} color={colors.inkFaint} />
            </Pressable>
          </View>
        </View>

        {/* Logout Button */}
        <View style={[styles.section, { paddingHorizontal: 24 }]}>
          <Pressable
            style={[styles.logoutButton, { backgroundColor: colors.brick }]}
            onPress={handleLogout}
            disabled={isLoggingOut}
          >
            <LogOut size={20} color={colors.surface} />
            <Text style={[typography.body, { color: colors.surface, fontWeight: '600', marginLeft: 12 }]}>
              Déconnexion
            </Text>
          </Pressable>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={[typography.micro, { color: colors.inkFaint, textAlign: 'center' }]}>
            MobiTrace version 1.0
          </Text>
        </View>
      </ScrollView>

      <ChangePasswordModal
        visible={showChangePasswordModal}
        onClose={() => setShowChangePasswordModal(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  profileHeader: {
    paddingTop: 48,
    paddingBottom: 32,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  profileContent: {
    alignItems: 'center',
  },
  avatar: {
    marginBottom: 16,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    marginTop: 8,
  },
  agentInfo: {
    marginTop: 12,
    alignItems: 'center',
  },
  section: {
    marginTop: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  editButton: {
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  detailIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  detailContent: {
    flex: 1,
  },
  detailDivider: {
    height: 1,
    marginHorizontal: 16,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
  },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  menuDivider: {
    height: 1,
    marginHorizontal: 16,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 8,
  },
  footer: {
    marginTop: 32,
    marginBottom: 16,
  },
  editInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 8,
    marginTop: 4,
    minHeight: 40,
  },
  editActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 16,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginLeft: 8,
  },
});
