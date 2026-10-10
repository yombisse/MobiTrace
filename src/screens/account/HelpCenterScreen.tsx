import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  Alert,
  Linking,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../theme';
import { AppHeader } from '../../components/layout/AppHeader';
import { MessageCircle, Copy, Check } from 'lucide-react-native';
import { formatPhoneNumber } from '../../utils/phone';

interface FAQItem {
  id: string;
  question: string;
  answer: string;
}

const FAQ_DATA: FAQItem[] = [
  {
    id: '1',
    question: 'Comment enregistrer un dépôt ou un retrait ?',
    answer: 'Pour enregistrer une transaction, allez dans l\'onglet "Transactions" et cliquez sur le bouton "+". Sélectionnez le type d\'opération (dépôt ou retrait), entrez le numéro de téléphone du client, choisissez le réseau de paiement, entrez le montant et validez. La transaction sera enregistrée et synchronisée avec le serveur.',
  },
  {
    id: '2',
    question: 'Comment annuler une transaction ?',
    answer: 'Vous pouvez annuler une transaction uniquement si elle n\'a pas encore été validée par le système. Allez dans les détails de la transaction et cliquez sur "Annuler". Vous devrez fournir un motif pour l\'annulation. Une fois annulée, la transaction ne peut plus être modifiée.',
  },
  {
    id: '3',
    question: 'Puis-je modifier une transaction déjà validée ?',
    answer: 'Oui, vous pouvez modifier une transaction validée en allant dans ses détails et cliquant sur "Modifier". Vous pourrez changer le montant, le solde après opération et ajouter une note. Toute modification est tracée et visible dans l\'historique de la transaction.',
  },
  {
    id: '4',
    question: 'J\'ai oublié mon mot de passe, que faire ?',
    answer: 'Si vous avez oublié votre mot de passe, contactez votre administrateur système ou le support technique. Ils pourront réinitialiser votre compte. Pour des raisons de sécurité, il n\'est pas possible de réinitialiser le mot de passe directement depuis l\'application.',
  },
  {
    id: '5',
    question: 'Comment ajouter un nouveau client ?',
    answer: 'Les clients sont automatiquement créés lors de leur première transaction. Si vous effectuez une transaction pour un nouveau numéro de téléphone, le client sera automatiquement enregistré dans votre répertoire. Vous pourrez ensuite consulter et modifier ses informations depuis l\'onglet "Clients".',
  },
  {
    id: '6',
    question: 'Mes données sont-elles sauvegardées si je perds mon téléphone ?',
    answer: 'Oui, toutes vos données sont sauvegardées sur nos serveurs sécurisés. Si vous perdez votre téléphone ou changez d\'appareil, il vous suffit de vous reconnecter avec vos identifiants pour retrouver toutes vos transactions et clients. Vos données sont synchronisées automatiquement.',
  },
];

const APP_NAME = 'MobiTrace';
const WHATSAPP_NUMBER = '+226 06 91 31 91';
const WHATSAPP_URL = `https://wa.me/22606913191?text=${encodeURIComponent(`Bonjour, j'ai besoin d'aide avec l'application ${APP_NAME}`)}`;

export function HelpCenterScreen() {
  const navigation = useNavigation();
  const { colors, spacing, typography } = useTheme();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const handleWhatsAppPress = async () => {
    try {
      await Linking.openURL(WHATSAPP_URL);
    } catch (error) {
      console.error('Erreur ouverture WhatsApp:', error);
      Alert.alert(
        'Impossible d\'ouvrir WhatsApp',
        'Une erreur s\'est produite lors de l\'ouverture de WhatsApp. Vous pouvez copier le numéro pour nous contacter.',
        [
          {
            text: 'Copier le numéro',
            onPress: copyPhoneNumber,
          },
          {
            text: 'Annuler',
            style: 'cancel',
          },
        ]
      );
    }
  };

  const copyPhoneNumber = () => {
    const phoneNumber = WHATSAPP_NUMBER.replace(/\s/g, '');
    Linking.openURL(`tel:${formatPhoneNumber(phoneNumber)}`).catch(() => {
      Alert.alert('Numéro copié', WHATSAPP_NUMBER);
    });
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AppHeader
        title="Centre d'assistance"
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
      >
        <Text style={[typography.h2, { color: colors.ink, fontWeight: '700', marginBottom: spacing.lg }]}>
          Questions fréquentes
        </Text>

        {FAQ_DATA.map((item) => (
          <View
            key={item.id}
            style={[styles.faqItem, { backgroundColor: colors.surface, borderColor: colors.line }]}
          >
            <Pressable
              style={styles.faqQuestion}
              onPress={() => toggleExpand(item.id)}
            >
              <Text style={[typography.body, { color: colors.ink, fontWeight: '600', flex: 1 }]}>
                {item.question}
              </Text>
              <Text style={[typography.body, { color: colors.forest, marginLeft: spacing.sm }]}>
                {expandedId === item.id ? '−' : '+'}
              </Text>
            </Pressable>
            {expandedId === item.id && (
              <View style={[styles.faqAnswer, { borderTopColor: colors.line }]}>
                <Text style={[typography.body, { color: colors.inkSoft, lineHeight: 22 }]}>
                  {item.answer}
                </Text>
              </View>
            )}
          </View>
        ))}

        <View style={[styles.contactCard, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          <Text style={[typography.h2, { color: colors.ink, fontWeight: '700', marginBottom: spacing.md }]}>
            Vous ne trouvez pas de réponse ?
          </Text>
          <Text style={[typography.body, { color: colors.inkSoft, marginBottom: spacing.lg }]}>
            Notre équipe de support est disponible pour vous aider via WhatsApp.
          </Text>
          <Pressable
            style={[styles.whatsappButton, { backgroundColor: '#25D366' }]}
            onPress={handleWhatsAppPress}
          >
            <MessageCircle size={20} color="#FFFFFF" />
            <Text style={[typography.body, { color: '#FFFFFF', fontWeight: '600', marginLeft: spacing.sm }]}>
              Contacter le support par WhatsApp
            </Text>
          </Pressable>
          <Pressable
            style={styles.copyButton}
            onPress={copyPhoneNumber}
          >
            {copied ? (
              <>
                <Check size={16} color={colors.forest} />
                <Text style={[typography.caption, { color: colors.forest, marginLeft: spacing.xs }]}>
                  Numéro copié
                </Text>
              </>
            ) : (
              <>
                <Copy size={16} color={colors.inkSoft} />
                <Text style={[typography.caption, { color: colors.inkSoft, marginLeft: spacing.xs }]}>
                  {WHATSAPP_NUMBER}
                </Text>
              </>
            )}
          </Pressable>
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
    padding: 16,
    paddingBottom: 32,
  },
  faqItem: {
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  faqQuestion: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  faqAnswer: {
    padding: 16,
    borderTopWidth: 1,
  },
  contactCard: {
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    marginTop: 24,
  },
  whatsappButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    marginBottom: 12,
  },
  copyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
});