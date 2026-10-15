import React, { useState } from 'react';
import { View, ScrollView, KeyboardAvoidingView, Platform, Image, TouchableOpacity, Text } from 'react-native';
import { useForm } from 'react-hook-form';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useTheme } from '../../theme';
import { TextField, Button, Banner } from '../../components/ui';
import { AuthService } from '../../services';
import { Mail, Key, ArrowLeft, CheckCircle } from 'lucide-react-native';
import { validatePassword, PASSWORD_EXAMPLE } from '../../utils/validation';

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
  const route = useRoute<ResetPasswordRouteProp>();
  const email = route.params?.email || '';

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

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

  if (isSuccess) {
    return (
      <ScrollView
        contentContainerStyle={{
          flex: 1,
          justifyContent: 'center',
          paddingHorizontal: spacing.xl,
          backgroundColor: colors.background,
        }}
      >
        <View style={{ alignItems: 'center', marginBottom: spacing.xl }}>
          <View style={{ 
            width: 80, 
            height: 80, 
            borderRadius: 40, 
            backgroundColor: colors.mint, 
            justifyContent: 'center', 
            alignItems: 'center',
            marginBottom: spacing.lg 
          }}>
            <CheckCircle size={40} color={colors.forestDeep} />
          </View>
          <Text style={[typography.h1, { color: colors.ink, fontWeight: '700', textAlign: 'center', marginBottom: spacing.sm }]}>
            Mot de passe réinitialisé !
          </Text>
          <Text style={[typography.body, { color: colors.inkSoft, textAlign: 'center' }]}>
            Votre mot de passe a été modifié avec succès. Vous pouvez maintenant vous connecter.
          </Text>
        </View>

        <Button
          variant="primary"
          label="Se connecter"
          onPress={() => navigation.navigate('Login' as never)}
          style={{ marginTop: spacing.lg }}
        />
      </ScrollView>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1 }}
    >
      <ScrollView
        contentContainerStyle={{
          flex: 1,
          justifyContent: 'center',
          paddingHorizontal: spacing.xl,
          backgroundColor: colors.background,
        }}
      >
        <View style={{ marginBottom: spacing.xxl }}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={{ marginBottom: spacing.lg, width: 40 }}
          >
            <ArrowLeft size={24} color={colors.ink} />
          </TouchableOpacity>

          <View style={{ marginBottom: spacing.xl, alignItems: 'center' }}>
            <Image
              source={require('../../assets/images/lg-illustration.png')}
              style={{
                width: 200,
                height: 150,
                resizeMode: 'contain',
                marginBottom: spacing.lg,
              }}
            />
          </View>

          <Text style={[typography.h1, { color: colors.ink, fontWeight: '700', textAlign: 'center', marginBottom: spacing.sm }]}>
            Réinitialiser le mot de passe
          </Text>
          <Text style={[typography.body, { color: colors.inkSoft, textAlign: 'center', marginBottom: spacing.xl }]}>
            Entrez le code reçu et votre nouveau mot de passe
          </Text>

          {error && (
            <View style={{ marginBottom: spacing.lg }}>
              <Banner
                variant="warning"
                text={error}
              />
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
            icon={<Key size={20} color={colors.inkSoft} />}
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
            icon={<CheckCircle size={20} color={colors.inkSoft} />}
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
            label="Réinitialiser le mot de passe"
            onPress={handleSubmit(onSubmit)}
            disabled={!isFormValid() || isLoading}
            style={{ marginTop: spacing.lg }}
          />

          <View style={{ marginTop: spacing.lg, alignItems: 'center' }}>
            <TouchableOpacity onPress={() => navigation.navigate('ForgotPin' as never)}>
              <Text style={[typography.body, { color: colors.forest, fontWeight: '600' }]}>
                Renvoyer le code
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
