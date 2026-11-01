import React, { useEffect, useState } from 'react';
import { View, ScrollView, KeyboardAvoidingView, Platform, Image, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { useForm } from 'react-hook-form';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { useTheme } from '../../theme';
import { TextField, Button, Banner } from '../../components/ui';
import { AuthService } from '../../services';
import { useSessionStore } from '../../store/useSessionStore';
import { Smartphone, Lock, Mail, User, ArrowLeft, Info, Check } from 'lucide-react-native';
import { PHONE_MASK } from '../../constants/masks';
import { validatePassword, PASSWORD_EXAMPLE } from '../../utils/validation';
import { useStatusBarStore } from '../../store/useStatusBarStore';
import { openLegalNotice } from '../../utils/legal';

interface RegisterFormData {
  name: string;
  telephone: string;
  email: string;
  password: string;
  password_confirmation: string;
}

export function RegisterScreen() {
  const { colors, spacing, typography } = useTheme();
  const navigation = useNavigation();
  const isFocused = useIsFocused();
  const setStatusBar = useStatusBarStore((state) => state.setStatusBar);
  const setAgent = useSessionStore((state) => state.setAgent);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [acceptedLegalTerms, setAcceptedLegalTerms] = useState(false);

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<RegisterFormData>({
    mode: 'onChange',
    defaultValues: {
      name: '',
      telephone: '',
      email: '',
      password: '',
      password_confirmation: '',
    },
  });

  const password = watch('password');
  const password_confirmation = watch('password_confirmation');

  useEffect(() => {
    setStatusBar(isFocused ? '#0F6B4F' : null, isFocused ? 'light-content' : null);
    return () => setStatusBar(null, null);
  }, [isFocused, setStatusBar]);

  const isFormValid = () => {
    const hasName = watch('name').length >= 2;
    const hasTelephone = watch('telephone').replace(/\D/g, '').length >= 8;
    const emailValue = watch('email');
    // Email facultatif : si rempli, doit être valide
    const hasValidEmail = !emailValue || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue);
    const passwordValidation = validatePassword(password);
    const hasPassword = passwordValidation.isValid;
    const hasConfirmPassword = password_confirmation.length >= 6;
    const passwordsMatch = password === password_confirmation && password.length > 0;

    return (
      hasName &&
      hasTelephone &&
      hasValidEmail &&
      hasPassword &&
      hasConfirmPassword &&
      passwordsMatch &&
      acceptedLegalTerms &&
      !errors.name &&
      !errors.telephone &&
      !errors.email &&
      !errors.password &&
      !errors.password_confirmation
    );
  };

  const onSubmit = async (data: RegisterFormData) => {
    if (!acceptedLegalTerms) return;

    setIsLoading(true);
    setError(null);

    try {
      const cleanTelephone = data.telephone.replace(/\D/g, '');
      const { token, user } = await AuthService.register({
        name: data.name,
        telephone: cleanTelephone,
        email: data.email,
        password: data.password,
        password_confirmation: data.password_confirmation,
      });

      const agent = {
        id: user.id,
        codeAgent: user.code_agent || '',
        nom: user.name,
        telephone: user.telephone,
        photo: user.photo,
        localisationPoint: user.localisation_point,
      };

      setAgent(agent, user);
    } catch (err: any) {
      // Gestion améliorée des erreurs
      if (err?.response?.status === 422) {
        const errors = err?.response?.data?.errors;
        if (errors?.email) {
          setError(Array.isArray(errors.email) ? errors.email[0] : errors.email);
        } else if (errors?.telephone) {
          setError(Array.isArray(errors.telephone) ? errors.telephone[0] : errors.telephone);
        } else if (errors?.password) {
          setError(Array.isArray(errors.password) ? errors.password[0] : errors.password);
        } else if (errors?.name) {
          setError(Array.isArray(errors.name) ? errors.name[0] : errors.name);
        } else {
          setError('Informations invalides. Veuillez vérifier vos données.');
        }
      } else if (err?.response?.data?.message) {
        setError(err.response.data.message);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Une erreur est survenue lors de l\'inscription. Veuillez réessayer.');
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
          paddingBottom:60,
        }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Bandeau de marque */}
        <View style={[styles.headerGradient, { backgroundColor: '#0F6B4F' }]}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <ArrowLeft size={24} color="#FFFFFF" />
          </TouchableOpacity>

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
          <Text style={[styles.formTitle, { color: colors.ink }]}>Créer un compte</Text>
          <Text style={[styles.formSubtitle, { color: colors.inkSoft }]}>Rejoignez MobiTrace pour gérer vos transactions</Text>

          {/* Bandeau d'erreur */}
          {error && (
            <View style={[styles.errorBanner, { backgroundColor: colors.brickSoft }]}>
              <Info size={20} color={colors.brick} />
              <Text style={[styles.errorText, { color: colors.brick }]}>{error}</Text>
            </View>
          )}

          {/* Champ nom */}
          <TextField
            name="name"
            control={control as any}
            label="Nom complet"
            placeholder="Entrez votre nom complet"
            icon={<User size={20} color={colors.inkSoft} />}
            rules={{
              required: 'Le nom est requis',
              minLength: {
                value: 2,
                message: 'Le nom doit contenir au moins 2 caractères',
              },
            }}
            helperText={errors.name?.message}
            helperVariant={errors.name ? 'danger' : 'neutral'}
          />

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

          {/* Champ email */}
          <TextField
            name="email"
            control={control as any}
            label="Email (facultatif)"
            placeholder="exemple@email.com"
            icon={<Mail size={20} color={colors.inkSoft} />}
            keyboardType="email-address"
            rules={{
              pattern: {
                value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                message: 'Format d\'email invalide',
              },
            }}
            helperText={errors.email?.message}
            helperVariant={errors.email ? 'danger' : 'neutral'}
          />

          {/* Champ mot de passe */}
          <TextField
            name="password"
            control={control as any}
            label="Mot de passe"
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

          {/* Champ confirmation mot de passe */}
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

          {/* Bouton inscription */}
          <View style={styles.legalAcceptanceRow}>
            <TouchableOpacity
              onPress={() => setAcceptedLegalTerms((accepted) => !accepted)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: acceptedLegalTerms }}
              accessibilityLabel="Accepter les conditions d’utilisation et la politique de confidentialité"
              style={[
                styles.checkbox,
                {
                  borderColor: acceptedLegalTerms ? colors.forest : colors.inkSoft,
                  backgroundColor: acceptedLegalTerms ? colors.forest : colors.surface,
                },
              ]}
            >
              {acceptedLegalTerms && <Check size={16} color={colors.surface} />}
            </TouchableOpacity>
            <Text style={[styles.legalAcceptanceText, { color: colors.inkSoft }]}>
              J’accepte les{' '}
              <Text
                onPress={openLegalNotice}
                accessibilityRole="link"
                style={[styles.legalLinkText, { color: colors.forest }]}
              >
                conditions d’utilisation et la politique de confidentialité
              </Text>
              .
            </Text>
          </View>

          <Button
            variant="primary"
            label="Créer mon compte"
            onPress={handleSubmit(onSubmit)}
            disabled={!isFormValid() || isLoading}
            style={styles.registerButton}
          />

          {/* Lien vers connexion */}
          <View style={styles.loginContainer}>
            <Text style={[styles.loginText, { color: colors.inkFaint }]}>Déjà un compte ?</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login' as never)}>
              <Text style={[styles.loginLinkText, { color: colors.forest }]}>Se connecter</Text>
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
  backButton: {
    position: 'absolute',
    top: 60,
    left: 24,
    width: 40,
    height: 40,
    zIndex: 1,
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
  registerButton: {
    backgroundColor: '#0E6B4F',
    shadowColor: '#0E6B4F',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
    marginBottom: 32,
  },
  loginContainer: {
    alignItems: 'center',
  },
  legalAcceptanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderWidth: 2,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  legalAcceptanceText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 21,
    fontFamily: 'Inter',
  },
  legalLinkText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    textDecorationLine: 'underline',
    fontFamily: 'Inter',
  },
  loginText: {
    fontSize: 14,
    color: '#94A199',
    marginBottom: 8,
    fontFamily: 'Inter',
  },
  loginLinkText: {
    fontSize: 16,
    color: '#0E6B4F',
    fontWeight: '600',
    fontFamily: 'Inter',
  },
});
