import React, { useState } from 'react';
import { View, ScrollView, StyleSheet, Text, Modal, Alert, Pressable, ActivityIndicator } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { useTheme } from '../theme';
import { TextField } from './ui/TextField';
import { Button } from './ui/Button';
import { Lock, XCircle } from 'lucide-react-native';
import AuthService from '../services/AuthService';

interface ChangePasswordModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

interface FormData {
  current_password: string;
  password: string;
  password_confirmation: string;
}

export function ChangePasswordModal({ visible, onClose, onSuccess }: ChangePasswordModalProps) {
  const { colors, spacing, typography } = useTheme();
  const [isLoading, setIsLoading] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
    watch,
    reset,
  } = useForm<FormData>({
    mode: 'onChange',
    defaultValues: {
      current_password: '',
      password: '',
      password_confirmation: '',
    },
  });

  const password = watch('password');
  const passwordConfirmation = watch('password_confirmation');

  React.useEffect(() => {
    if (visible) {
      reset();
    }
  }, [visible, reset]);

  const onSubmit = async (data: FormData) => {
    if (data.password !== data.password_confirmation) {
      Alert.alert('Erreur', 'Les mots de passe ne correspondent pas');
      return;
    }

    if (data.password.length < 8) {
      Alert.alert('Erreur', 'Le mot de passe doit contenir au moins 8 caractères');
      return;
    }

    setIsLoading(true);
    try {
      await AuthService.changePassword({
        current_password: data.current_password,
        password: data.password,
        password_confirmation: data.password_confirmation,
      });

      Alert.alert(
        'Succès',
        'Mot de passe modifié avec succès',
        [
          {
            text: 'OK',
            onPress: () => {
              setIsLoading(false);
              onClose();
              onSuccess?.();
            },
          },
        ]
      );
    } catch (error: any) {
      console.error('Error changing password:', error);
      setIsLoading(false);
      if (error.response?.status === 422 && error.response?.data?.errors) {
        const apiErrors = error.response.data.errors;
        const errorMessage = Object.values(apiErrors).flat().join('\n');
        Alert.alert('Erreur de validation', errorMessage);
      } else if (error.response?.status === 401) {
        Alert.alert('Erreur', 'Le mot de passe actuel est incorrect');
      } else {
        Alert.alert('Erreur', 'Impossible de modifier le mot de passe');
      }
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
          <View style={styles.header}>
            <Text style={[typography.h2, { color: colors.ink, fontWeight: '700', marginLeft: 100 }]}>
              Modifier le mot de passe
            </Text>
            <Pressable onPress={onClose} style={styles.closeButton}>
              <XCircle size={24} color={colors.inkSoft} />
            </Pressable>
          </View>

          <ScrollView style={styles.scrollContent}>
            <View style={[styles.infoCard, { backgroundColor: colors.background, borderColor: colors.line }]}>
              <Text style={[typography.h2, { color: colors.ink, fontWeight: '700', marginBottom: spacing.md }]}>
                Sécurité & PIN
              </Text>

              <Controller
                name="current_password"
                control={control}
                rules={{ required: 'Le mot de passe actuel est requis' }}
                render={({ field }) => (
                  <View style={styles.fieldContainer}>
                    <TextField
                      label="Mot de passe actuel"
                      placeholder="Entrez votre mot de passe actuel"
                      value={field.value}
                      onChangeText={field.onChange}
                      icon={<Lock size={20} color={colors.inkSoft} />}
                      secure
                      helperText={errors.current_password?.message}
                      helperVariant={errors.current_password ? 'danger' : 'neutral'}
                    />
                  </View>
                )}
              />

              <Controller
                name="password"
                control={control}
                rules={{ 
                  required: 'Le nouveau mot de passe est requis',
                  minLength: { value: 8, message: 'Le mot de passe doit contenir au moins 8 caractères' }
                }}
                render={({ field }) => (
                  <View style={styles.fieldContainer}>
                    <TextField
                      label="Nouveau mot de passe"
                      placeholder="Minimum 8 caractères"
                      value={field.value}
                      onChangeText={field.onChange}
                      icon={<Lock size={20} color={colors.inkSoft} />}
                      secure
                      helperText={errors.password?.message}
                      helperVariant={errors.password ? 'danger' : 'neutral'}
                    />
                  </View>
                )}
              />

              <Controller
                name="password_confirmation"
                control={control}
                rules={{ 
                  required: 'La confirmation du mot de passe est requise',
                  validate: (value) => value === password || 'Les mots de passe ne correspondent pas'
                }}
                render={({ field }) => (
                  <View style={styles.fieldContainer}>
                    <TextField
                      label="Confirmer le mot de passe"
                      placeholder="Répétez le nouveau mot de passe"
                      value={field.value}
                      onChangeText={field.onChange}
                      icon={<Lock size={20} color={colors.inkSoft} />}
                      secure
                      helperText={errors.password_confirmation?.message}
                      helperVariant={errors.password_confirmation ? 'danger' : 'neutral'}
                    />
                  </View>
                )}
              />
            </View>

            <View style={styles.actions}>
              <Button
                label="Annuler"
                onPress={onClose}
                variant="outline"
                style={styles.cancelButton}
                disabled={isLoading}
              />
              <Button
                label={isLoading ? 'Modification...' : 'Modifier'}
                onPress={handleSubmit(onSubmit)}
                style={styles.saveButton}
                disabled={isLoading}
                iconRight={isLoading ? <ActivityIndicator size="small" color={colors.forest} /> : undefined}
              />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '50%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingTop: 20,
  },
  closeButton: {
    padding: 4,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 50,
  },
  infoCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
  },
  fieldContainer: {
    marginBottom: 16,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 50,
  },
  cancelButton: {
    flex: 1,
  },
  saveButton: {
    flex: 1,
  },
});
