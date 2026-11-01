import React, { useEffect, useState } from 'react';
import { View, ScrollView, KeyboardAvoidingView, Platform, Image, TouchableOpacity, Text, Alert, Linking, StyleSheet } from 'react-native';
import { useForm } from 'react-hook-form';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { useTheme } from '../../theme';
import { TextField, Button, Banner } from '../../components/ui';
import { AuthService } from '../../services';
import { Mail, ArrowLeft, MessageCircle, Info } from 'lucide-react-native';
import { useStatusBarStore } from '../../store/useStatusBarStore';

interface ForgotPasswordFormData {
  email: string;
}

export function ForgotPin() {
  const { colors, spacing, typography } = useTheme();
  const navigation = useNavigation();
  const isFocused = useIsFocused();
  const setStatusBar = useStatusBarStore((state) => state.setStatusBar);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setStatusBar(isFocused ? '#0F6B4F' : null, isFocused ? 'light-content' : null);
    return () => setStatusBar(null, null);
  }, [isFocused, setStatusBar]);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormData>({
    mode: 'onChange',
    defaultValues: {
      email: '',
    },
  });

  const isFormValid = () => {
    const email = control._formValues.email;
    const hasEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    return hasEmail && !errors.email;
  };

  const onSubmit = async (data: ForgotPasswordFormData) => {
    setIsLoading(true);
    setError(null);

    try {
      await AuthService.forgotPassword({ email: data.email });
      // Naviguer vers l'écran de réinitialisation avec l'email
      (navigation as any).navigate('ResetPassword', { email: data.email });
    } catch (err: any) {
      setError(err?.response?.data?.message || err instanceof Error ? err.message : 'Une erreur est survenue');
    } finally {
      setIsLoading(false);
    }
  };

  const handleWhatsAppSupport = async () => {
    const phoneNumber = '22606913191';
    const message = encodeURIComponent('Bonjour, j\'ai oublié mon email ou je n\'en ai pas un. J\'ai besoin d\'aide pour récupérer mon compte MobiTrace.');
    const whatsappUrl = `https://wa.me/${phoneNumber}?text=${message}`;

    try {
      await Linking.openURL(whatsappUrl);
    } catch (error) {
      Alert.alert('Erreur', 'Impossible d\'ouvrir WhatsApp. Veuillez vérifier que l\'application est installée.');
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
          <Text style={[styles.formTitle, { color: colors.ink }]}>Mot de passe oublié ?</Text>
          <Text style={[styles.formSubtitle, { color: colors.inkSoft }]}>Entrez votre email pour recevoir un code de réinitialisation</Text>

          {/* Bandeau d'erreur */}
          {error && (
            <View style={[styles.errorBanner, { backgroundColor: colors.brickSoft }]}>
              <Info size={20} color={colors.brick} />
              <Text style={[styles.errorText, { color: colors.brick }]}>{error}</Text>
            </View>
          )}

          {/* Champ email */}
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

          {/* Bouton envoyer */}
          <Button
            variant="primary"
            label="Envoyer le code"
            onPress={handleSubmit(onSubmit)}
            disabled={!isFormValid() || isLoading}
            style={styles.sendButton}
          />

          {/* Support WhatsApp */}
          <View style={styles.supportContainer}>
            <Text style={[styles.supportText, { color: colors.inkFaint }]}>Vous n'avez pas d'email ou vous l'avez oublié ?</Text>
            <TouchableOpacity
              onPress={handleWhatsAppSupport}
              style={[styles.whatsappButton, { backgroundColor: colors.mint }]}
            >
              <MessageCircle size={20} color={colors.forestDeep} />
              <Text style={[styles.whatsappButtonText, { color: colors.forestDeep }]}>Contacter le support WhatsApp</Text>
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
  sendButton: {
    backgroundColor: '#0E6B4F',
    shadowColor: '#0E6B4F',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
    marginBottom: 32,
  },
  supportContainer: {
    alignItems: 'center',
  },
  supportText: {
    fontSize: 14,
    color: '#94A199',
    marginBottom: 16,
    fontFamily: 'Inter',
  },
  whatsappButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E4F5EB',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 12,
  },
  whatsappButtonText: {
    fontSize: 16,
    color: '#0A4E3A',
    fontWeight: '600',
    marginLeft: 12,
    fontFamily: 'Inter',
  },
});
