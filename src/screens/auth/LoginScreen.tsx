import React, { useState } from 'react';
import { View, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useForm } from 'react-hook-form';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../theme';
import { TextField, Button, Banner } from '../../components/ui';
import { fakeLogin } from '../../api/auth';
import { useSessionStore } from '../../store/useSessionStore';
import { Phone } from 'lucide-react-native';

// PIN de test pour la connexion : 1234
interface LoginFormData {
  telephone: string;
  pin: string;
}

const PHONE_MASK = ['+', '2', '2', '6', ' ', /\d/, /\d/, ' ', /\d/, /\d/, ' ', /\d/, /\d/, ' ', /\d/, /\d/];

export function LoginScreen() {
  const { colors, spacing } = useTheme();
  const navigation = useNavigation();
  const setAgent = useSessionStore((state) => state.setAgent);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<LoginFormData>({
    mode: 'onChange',
    defaultValues: {
      telephone: '',
      pin: '',
    },
  });

  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true);
    setError(null);

    try {
      const agent = await fakeLogin(data.telephone, data.pin);
      setAgent(agent);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue');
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
        contentContainerStyle={{
          flex: 1,
          justifyContent: 'center',
          paddingHorizontal: spacing.xl,
          backgroundColor: colors.background,
        }}
      >
        <View style={{ marginBottom: spacing.xl }}>
          <View style={{ marginBottom: spacing.xl, alignItems: 'center' }}>
            <View
              style={{
                width: 80,
                height: 80,
                borderRadius: 20,
                backgroundColor: colors.primary,
                justifyContent: 'center',
                alignItems: 'center',
                marginBottom: spacing.lg,
              }}
            >
              <Phone size={40} color={colors.surface} />
            </View>
          </View>

          {error && (
            <Banner
              variant="warning"
              text={error}
              style={{ marginBottom: spacing.lg }}
            />
          )}

          <TextField
            name="telephone"
            control={control}
            label="Numéro de téléphone"
            placeholder="+226 XX XX XX XX"
            icon={<Phone size={20} color={colors.textSecondary} />}
            mask={PHONE_MASK}
            keyboardType="numeric"
            rules={{
              required: 'Le numéro de téléphone est requis',
              pattern: {
                value: /^\+226 \d{2} \d{2} \d{2} \d{2}$/,
                message: 'Format invalide (ex: +226 70 01 02 03)',
              },
            }}
            helperText={errors.telephone?.message}
            helperVariant={errors.telephone ? 'danger' : 'neutral'}
          />

          <TextField
            name="pin"
            control={control}
            label="Code PIN"
            placeholder="••••"
            secure
            keyboardType="numeric"
            maxLength={6}
            rules={{
              required: 'Le code PIN est requis',
              minLength: {
                value: 4,
                message: 'Le PIN doit contenir entre 4 et 6 chiffres',
              },
              maxLength: {
                value: 6,
                message: 'Le PIN doit contenir entre 4 et 6 chiffres',
              },
              pattern: {
                value: /^\d{4,6}$/,
                message: 'Le PIN doit contenir uniquement des chiffres',
              },
            }}
            helperText={errors.pin?.message}
            helperVariant={errors.pin ? 'danger' : 'neutral'}
          />

          <View style={{ alignItems: 'flex-end', marginTop: spacing.xs }}>
            <Button
              variant="text"
              label="PIN oublié ?"
              onPress={() => navigation.navigate('ForgotPin' as never)}
            />
          </View>

          <Button
            variant="primary"
            label="Se connecter"
            onPress={handleSubmit(onSubmit)}
            disabled={!isValid || isLoading}
            style={{ marginTop: spacing.lg }}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
