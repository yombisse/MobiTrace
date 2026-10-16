import React, { useEffect, useState } from 'react';
import { View, ScrollView, KeyboardAvoidingView, Platform, Image, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { useForm } from 'react-hook-form';
import { useIsFocused, useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useTheme } from '../../theme';
import { TextField, Button } from '../../components/ui';
import { AuthService } from '../../services';
import { Mail, Key, Lock, CheckCircle, Info, ArrowLeft } from 'lucide-react-native';
import { validatePassword, PASSWORD_EXAMPLE } from '../../utils/validation';
import { useStatusBarStore } from '../../store/useStatusBarStore';

interface ResetPasswordFormData {
  email: string;
  code: string;
  password: string;
  password_confirmation: string;
}

type ResetPasswordRouteProp = RouteProp<{ ResetPassword: { email: string } }, 'ResetPassword'>;

export function ResetPasswordScreen() {
  const { colors, spacing, typography } = useTheme();
  const navigation = useNavigation();
  const isFocused = useIsFocused();
  const setStatusBar = useStatusBarStore((state) => state.setStatusBar);
  const route = useRoute<ResetPasswordRouteProp>();
  const email = route.params?.email || '';

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    setStatusBar(isFocused ? '#0F6B4F' : null, isFocused ? 'light-content' : null);
    return () => setStatusBar(null, null);
  }, [isFocused, setStatusBar]);

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ResetPasswordFormData>({
    mode: 'onChange',
    defaultValues: {
      email: email,
      code: '',
      password: '',
      password_confirmation: '',
    },
  });

  const password = watch('password');
  const password_confirmation = watch('password_confirmation');

  const isFormValid = () => {
    const hasEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(control._formValues.email);
    const hasCode = control._formValues.code.length === 6 && /^\d+$/.test(control._formValues.code);
    const passwordValidation = validatePassword(password);
    const hasPassword = passwordValidation.isValid;
    const hasConfirmPassword = password_confirmation.length >= 6;
    const passwordsMatch = password === password_confirmation && password.length > 0;

    return (
      hasEmail &&
      hasCode &&
      hasPassword &&
      hasConfirmPassword &&
      passwordsMatch &&
      !errors.email &&
      !errors.code &&
      !errors.password &&
      !errors.password_confirmation
    );
  };

  const onSubmit = async (data: ResetPasswordFormData) => {
    setIsLoading(true);
    setError(null);

    try {
      await AuthService.resetPassword({
        email: data.email,
        code: data.code,
        password: data.password,
        password_confirmation: data.password_confirmation,
      });
      setIsSuccess(true);
    } catch (err: any) {
      setError(err?.response?.data?.message || err instanceof Error ? err.message : 'Une erreur est survenue');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1 }}
    >
      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          flexGrow: 1,
          backgroundColor: colors.background,
          paddingBottom: 60,
        }}
      >
        <View style={styles.headerGradient}>
          {!isSuccess && (
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={styles.backButton}
              accessibilityRole="button"
              accessibilityLabel="Retour"
            >
              <ArrowLeft size={24} color="#FFFFFF" />
            </TouchableOpacity>
          )}
          <View style={styles.headerContent}>
            <View style={styles.logoBadge}>
              <Image
                source={require('../../assets/images/logo.png')}
                style={styles.logoImage}
                resizeMode="contain"
              />
            </View>
            <Text style={styles.appName}>MobiTrace</Text>
            <Text style={styles.tagline}>Votre registre numérique</Text>
          </View>
        </View>

        {isSuccess ? (
          <View style={[styles.formContainer, { backgroundColor: colors.background }]}>
            <View style={[styles.successIcon, { backgroundColor: colors.mint }]}>
              <CheckCircle size={40} color={colors.forestDeep} />
            </View>
            <Text style={[typography.h1, { color: colors.ink, fontWeight: '700', marginBottom: spacing.sm }]}>
              Mot de passe réinitialisé !
            </Text>
            <Text style={[typography.body, { color: colors.inkSoft, marginBottom: spacing.xl }]}>
              Votre mot de passe a été modifié avec succès. Vous pouvez maintenant vous connecter.
            </Text>
            <Button
              variant="primary"
              label="Se connecter"
              onPress={() => navigation.navigate('Login' as never)}
              style={styles.authButton}
            />
          </View>
        ) : (
          <View style={[styles.formContainer, { backgroundColor: colors.background }]}>
            <Text style={[styles.formTitle, { color: colors.ink }]}>Réinitialiser le mot de passe</Text>
            <Text style={[styles.formSubtitle, { color: colors.inkSoft }]}>
              Entrez le code reçu et votre nouveau mot de passe
            </Text>

            {error && (
              <View style={[styles.errorBanner, { backgroundColor: colors.brickSoft }]}>
                <Info size={20} color={colors.brick} />
                <Text style={[styles.errorText, { color: colors.brick }]}>{error}</Text>
              </View>
            )}

            <TextField
              name="email"
              control={control as any}
              label="Email"
              placeholder="exemple@email.com"
              icon={<Mail size={20} color={colors.inkSoft} />}
              keyboardType="email-address"
              rules={{
                required: 'L\'email est requis',
                pattern: {
                  value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                  message: 'Format d\'email invalide',
                },
              }}
              helperText={errors.email?.message}
              helperVariant={errors.email ? 'danger' : 'neutral'}
            />

            <TextField
              name="code"
              control={control as any}
              label="Code de réinitialisation"
              placeholder="123456"
              icon={<Key size={20} color={colors.inkSoft} />}
              keyboardType="numeric"
              maxLength={6}
              rules={{
                required: 'Le code est requis',
                pattern: {
                  value: /^\d{6}$/,
                  message: 'Le code doit contenir 6 chiffres',
                },
              }}
              helperText={errors.code?.message}
              helperVariant={errors.code ? 'danger' : 'neutral'}
            />

            <TextField
              name="password"
              control={control as any}
              label="Nouveau mot de passe"
              placeholder="Min. 6 caractères"
              icon={<Lock size={20} color={colors.inkSoft} />}
              secure
              keyboardType="default"
              rules={{
                required: 'Le mot de passe est requis',
                validate: (value) => {
                  const validation = validatePassword(value);
                  return validation.isValid || validation.message;
                },
              }}
              helperText={errors.password?.message || PASSWORD_EXAMPLE}
              helperVariant={errors.password ? 'danger' : 'neutral'}
            />

            <TextField
              name="password_confirmation"
              control={control as any}
              label="Confirmer le mot de passe"
              placeholder="Répétez le mot de passe"
              icon={<Lock size={20} color={colors.inkSoft} />}
              secure
              keyboardType="default"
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
              helperText={errors.password_confirmation?.message}
              helperVariant={errors.password_confirmation ? 'danger' : 'neutral'}
            />

            <Button
              variant="primary"
              label={isLoading ? 'Réinitialisation…' : 'Réinitialiser le mot de passe'}
              onPress={handleSubmit(onSubmit)}
              disabled={!isFormValid() || isLoading}
              style={styles.authButton}
            />

            <View style={styles.resendContainer}>
              <TouchableOpacity onPress={() => navigation.navigate('ForgotPin' as never)}>
                <Text style={[typography.body, { color: colors.forest, fontWeight: '600' }]}>
                  Renvoyer le code
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  headerGradient: {
    position: 'relative',
    backgroundColor: '#0F6B4F',
    paddingTop: 60,
    paddingBottom: 80,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  headerContent: {
    alignItems: 'center',
  },
  backButton: {
    position: 'absolute',
    top: 16,
    left: 24,
    width: 40,
    height: 40,
    zIndex: 1,
    justifyContent: 'center',
  },
  logoBadge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  logoImage: {
    width: 50,
    height: 50,
  },
  appName: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 8,
    fontFamily: 'Sora',
  },
  tagline: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.75)',
    fontFamily: 'Inter',
  },
  formContainer: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 32,
  },
  formTitle: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 8,
    fontFamily: 'Sora',
  },
  formSubtitle: {
    fontSize: 16,
    marginBottom: 24,
    fontFamily: 'Inter',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 24,
  },
  errorText: {
    flex: 1,
    marginLeft: 12,
    fontSize: 14,
    fontFamily: 'Inter',
  },
  authButton: {
    marginTop: 16,
  },
  resendContainer: {
    marginTop: 16,
    alignItems: 'center',
  },
  successIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
});
