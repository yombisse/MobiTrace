import React, { useEffect, useState } from 'react';
import { View, ScrollView, KeyboardAvoidingView, Platform, Image, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { useForm } from 'react-hook-form';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { useTheme } from '../../theme';
import { TextField, Button, Banner } from '../../components/ui';
import { AuthService } from '../../services';
import { useSessionStore } from '../../store/useSessionStore';
import { Smartphone, Lock, ArrowRight, Info } from 'lucide-react-native';
import { PHONE_MASK } from '../../constants/masks';
import { validatePassword, PASSWORD_EXAMPLE } from '../../utils/validation';
import { useStatusBarStore } from '../../store/useStatusBarStore';

// Convert User to Agent
const userToAgent = (user: any) => ({
  id: user.id,
  codeAgent: user.code_agent || '',
  nom: user.name,
  telephone: user.telephone,
  photo: user.photo,
  localisationPoint: user.localisation_point,
});

interface LoginFormData {
  telephone: string;
  password: string;
}

export function LoginScreen() {
  const { colors, spacing, typography } = useTheme();
  const navigation = useNavigation();
  const isFocused = useIsFocused();
  const setStatusBar = useStatusBarStore((state) => state.setStatusBar);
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
      password: '',
    },
  });

  const telephone = watch('telephone');
  const password = watch('password');

  useEffect(() => {
    setStatusBar(isFocused ? '#0F6B4F' : null, isFocused ? 'light-content' : null);
    return () => setStatusBar(null, null);
  }, [isFocused, setStatusBar]);

  const isFormValid = () => {
    const hasTelephone = telephone.replace(/\D/g, '').length >= 8;
    const passwordValidation = validatePassword(password);
    const hasPassword = passwordValidation.isValid;
    return hasTelephone && hasPassword && !errors.telephone && !errors.password;
  };

  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true);
    setError(null);

    try {
      const cleanTelephone = data.telephone.replace(/\D/g, '');
      const { token, user } = await AuthService.login({
        telephone: cleanTelephone,
        password: data.password,
      });
      const agent = userToAgent(user);
      setAgent(agent, user);
    } catch (err: any) {
      // Gestion améliorée des erreurs
      if (err?.response?.status === 401) {
        setError('Numéro de téléphone ou mot de passe incorrect. Veuillez vérifier vos informations.');
      } else if (err?.response?.status === 422) {
        const errors = err?.response?.data?.errors;
        if (errors?.telephone) {
          setError(Array.isArray(errors.telephone) ? errors.telephone[0] : errors.telephone);
        } else if (errors?.password) {
          setError(Array.isArray(errors.password) ? errors.password[0] : errors.password);
        } else {
          setError('Informations de connexion invalides.');
        }
      } else if (err?.response?.data?.message) {
        setError(err.response.data.message);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Une erreur est survenue lors de la connexion. Veuillez réessayer.');
      }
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
        contentContainerStyle={{
          flexGrow: 1,
          backgroundColor: colors.background,
          paddingBottom: 60,
        }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Bandeau de marque */}
        <View style={[styles.headerGradient, { backgroundColor: '#0F6B4F' }]}>
          <View style={styles.headerContent}>
            {/* Logo dans un badge rond */}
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

        {/* Zone de formulaire */}
        <View style={[styles.formContainer, { backgroundColor: colors.background }]}>
          <Text style={[styles.formTitle, { color: colors.ink }]}>Connexion</Text>
          <Text style={[styles.formSubtitle, { color: colors.inkSoft }]}>Accédez à votre espace</Text>

          {/* Bandeau d'erreur */}
          {error && (
            <View style={[styles.errorBanner, { backgroundColor: colors.brickSoft }]}>
              <Info size={20} color={colors.brick} />
              <Text style={[styles.errorText, { color: colors.brick }]}>{error}</Text>
            </View>
          )}

          {/* Champ téléphone */}
          <TextField
            name="telephone"
            control={control as any}
            label="Numéro de téléphone"
            placeholder="+226 XXX XXX XXX"
            icon={<Smartphone size={20} color={colors.inkSoft} />}
            mask={PHONE_MASK}
            keyboardType="phone-pad"
            rules={{
              required: 'Le numéro de téléphone est requis',
            }}
            helperText={errors.telephone?.message}
            helperVariant={errors.telephone ? 'danger' : 'neutral'}
          />

          {/* Champ mot de passe */}
          <TextField
            name="password"
            control={control as any}
            label="Mot de passe"
            placeholder="Entrez votre mot de passe"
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

          {/* Lien mot de passe oublié */}
          <TouchableOpacity onPress={() => navigation.navigate('ForgotPin' as never)}>
            <Text style={[styles.forgotPassword, { color: colors.forest }]}>Mot de passe oublié ?</Text>
          </TouchableOpacity>

          {/* Bouton connexion */}
          <Button
            variant="primary"
            label="Se connecter"
            onPress={handleSubmit(onSubmit)}
            disabled={!isFormValid() || isLoading}
            style={styles.loginButton}
          />

          {/* Lien vers inscription */}
          <View style={styles.registerContainer}>
            <Text style={[styles.registerText, { color: colors.inkFaint }]}>Pas encore de compte ?</Text>
            <TouchableOpacity
              onPress={() => navigation.navigate('Register' as never)}
              style={styles.registerLink}
            >
              <Text style={[styles.registerLinkText, { color: colors.forest }]}>Créer un compte</Text>
              <ArrowRight size={18} color={colors.forest} style={{ marginLeft: 4 }} />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  headerGradient: {
    backgroundColor: '#0E6B4F',
    paddingTop: 60,
    paddingBottom: 80,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  headerContent: {
    alignItems: 'center',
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
    backgroundColor: '#F6F7F4',
    paddingHorizontal: 24,
    paddingTop: 32,
  },
  formTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#142B22',
    marginBottom: 8,
    fontFamily: 'Sora',
  },
  formSubtitle: {
    fontSize: 16,
    color: '#5C6B63',
    marginBottom: 24,
    fontFamily: 'Inter',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F6E4DE',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 24,
  },
  errorText: {
    flex: 1,
    marginLeft: 12,
    fontSize: 14,
    color: '#B3462C',
    fontFamily: 'Inter',
  },
  forgotPassword: {
    fontSize: 14,
    color: '#0E6B4F',
    fontWeight: '600',
    textAlign: 'right',
    marginBottom: 24,
    fontFamily: 'Inter',
  },
  loginButton: {
    backgroundColor: '#0E6B4F',
    shadowColor: '#0E6B4F',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
    marginBottom: 32,
  },
  registerContainer: {
    alignItems: 'center',
  },
  registerText: {
    fontSize: 14,
    color: '#94A199',
    marginBottom: 8,
    fontFamily: 'Inter',
  },
  registerLink: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  registerLinkText: {
    fontSize: 16,
    color: '#0E6B4F',
    fontWeight: '600',
    fontFamily: 'Inter',
  },
});
