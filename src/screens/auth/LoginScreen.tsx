import React, { useState } from 'react';
import { View, ScrollView, KeyboardAvoidingView, Platform, Image } from 'react-native';
import { useForm } from 'react-hook-form';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../theme';
import { TextField, Button, Banner } from '../../components/ui';
import { AuthService } from '../../services';
import { useSessionStore } from '../../store/useSessionStore';
import { Phone, Key } from 'lucide-react-native';
import { PHONE_MASK } from '../../constants/masks';

// Convert User to Agent
const userToAgent = (user: any) => ({
  id: user.id,
  codeAgent: user.code_agent || '',
  nom: user.name,
  telephone: user.telephone,
  photo: user.photo,
  localisationPoint: user.localisation_point,
});

// PIN de test pour la connexion : 1234
interface LoginFormData {
  telephone: string;
  pin: string;
}

export function LoginScreen() {
  const { colors, spacing } = useTheme();
  const navigation = useNavigation();
  const setAgent = useSessionStore((state) => state.setAgent);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<LoginFormData>({
    mode: 'onChange',
    defaultValues: {
      telephone: '',
      pin: '',
    },
  });

  const telephone = watch('telephone');
  const pin = watch('pin');

  const isFormValid = () => {
    const hasTelephone = telephone.length >= 8;
    const hasPin = pin.length >= 4 && pin.length <= 6 && /^\d+$/.test(pin);
    return hasTelephone && hasPin && !errors.telephone && !errors.pin;
  };

  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true);
    setError(null);

    try {
      const cleanTelephone = data.telephone.replace(/\D/g, '');
      const { token, user } = await AuthService.login({
        telephone: cleanTelephone,
        password: data.pin,
      });
      const agent = userToAgent(user);
      setAgent(agent, user);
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
            <Image
              source={require('../../assets/images/lg-illustration.png')}
              style={{
                width: 280,
                height: 200,
                resizeMode: 'contain',
                marginBottom: spacing.lg,
              }}
            />
          </View>

          {error && (
            <View style={{ marginBottom: spacing.lg }}>
              <Banner
                variant="warning"
                text={error}
              />
            </View>
          )}

          <TextField
            name="telephone"
            control={control}
            label="Numéro de téléphone"
            placeholder="+226 XXX XXX XXX"
            icon={<Phone size={20} color={colors.inkSoft} />}
            mask={PHONE_MASK}
            keyboardType="numeric"
            rules={{
              required: 'Le numéro de téléphone est requis',
            }}
            helperText={errors.telephone?.message}
            helperVariant={errors.telephone ? 'danger' : 'neutral'}
          />

          <TextField
            name="pin"
            control={control}
            label="Code PIN"
            placeholder="••••"
            icon={<Key size={20} color={colors.inkSoft} />}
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
            disabled={!isFormValid() || isLoading}
            style={{ marginTop: spacing.lg }}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
