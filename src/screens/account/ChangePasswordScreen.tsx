import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useForm, Controller } from 'react-hook-form';
import { useTheme } from '../../theme';
import { AppHeader } from '../../components/layout/AppHeader';
import { TextField } from '../../components/ui/TextField';
import { Button } from '../../components/ui/Button';
import AuthService from '../../services/AuthService';
import { validatePassword, PASSWORD_EXAMPLE } from '../../utils/validation';
import { Lock } from 'lucide-react-native';

interface FormData {
  current_password: string;
  password: string;
  password_confirmation: string;
}

export function ChangePasswordScreen() {
  const navigation = useNavigation();
  const { colors, spacing, typography } = useTheme();
  const [isLoading, setIsLoading] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
    watch,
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

  const onSubmit = async (data: FormData) => {
    const passwordValidation = validatePassword(data.password);
    if (!passwordValidation.isValid) {
      Alert.alert('Erreur', passwordValidation.message || 'Mot de passe invalide');
      return;
    }

    if (data.password !== data.password_confirmation) {
      Alert.alert('Erreur', 'Les mots de passe ne correspondent pas');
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
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error: any) {
      if (error.response?.status === 422 && error.response?.data?.errors) {
        const apiErrors = error.response.data.errors;
        const errorMessage = Object.values(apiErrors).flat().join('\n');
        Alert.alert('Erreur de validation', errorMessage);
      } else if (error.response?.status === 401) {
        Alert.alert('Erreur', 'Le mot de passe actuel est incorrect');
      } else {
        Alert.alert('Erreur', 'Impossible de modifier le mot de passe');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AppHeader
        title="Modifier le mot de passe"
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingHorizontal: spacing.md }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.infoCard, { backgroundColor: colors.surface }]}>
          <Text style={[typography.h2, { color: colors.ink, fontWeight: '700', marginBottom: spacing.md }]}>
            Sécurité & Mot de passe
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
              validate: (value) => {
                const validation = validatePassword(value);
                return validation.isValid || validation.message;
              },
            }}
            render={({ field }) => (
              <View style={styles.fieldContainer}>
                <TextField
                  label="Nouveau mot de passe"
                  placeholder="Minimum 6 caractères"
                  value={field.value}
                  onChangeText={field.onChange}
                  icon={<Lock size={20} color={colors.inkSoft} />}
                  secure
                  helperText={errors.password?.message || PASSWORD_EXAMPLE}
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
              validate: (value) => {
                if (value !== password) {
                  return 'Les mots de passe ne correspondent pas';
                }
                const validation = validatePassword(value);
                return validation.isValid || validation.message;
              },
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
            onPress={() => navigation.goBack()}
            variant="outline"
            style={styles.cancelButton}
            disabled={isLoading}
          />
          <Button
            label={isLoading ? 'Modification...' : 'Modifier'}
            onPress={handleSubmit(onSubmit)}
            style={styles.saveButton}
            disabled={isLoading}
          />
        </View>
      </ScrollView>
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
  infoCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
  },
  fieldContainer: {
    marginBottom: 16,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  cancelButton: {
    flex: 1,
  },
  saveButton: {
    flex: 1,
  },
});