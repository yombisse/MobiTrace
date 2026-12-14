import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Camera, ChevronRight, FileText, Image as ImageIcon, XCircle } from 'lucide-react-native';
import { useTheme } from '../../theme';

export type TransactionEntryMode = 'manual' | 'scan' | 'gallery';

interface TransactionChoiceModalProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (mode: TransactionEntryMode) => void;
}

export function TransactionChoiceModal({ visible, onClose, onSelect }: TransactionChoiceModalProps) {
  const { colors, spacing, typography } = useTheme();
  const choices = [
    {
      mode: 'manual' as const,
      title: 'Saisie manuelle',
      description: 'Renseigner les informations client',
      icon: FileText,
      iconColor: colors.forestDeep,
      iconBackground: colors.mint,
    },
    {
      mode: 'scan' as const,
      title: 'Scanner une pièce',
      description: 'Photographier le recto puis le verso',
      icon: Camera,
      iconColor: colors.forestDeep,
      iconBackground: colors.mint,
    },
    {
      mode: 'gallery' as const,
      title: 'Choisir dans la galerie',
      description: 'Sélectionner les photos recto et verso',
      icon: ImageIcon,
      iconColor: colors.brick,
      iconBackground: colors.brickSoft,
    },
  ];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fermer le choix du mode de saisie"
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <View style={[styles.content, { backgroundColor: colors.surface, paddingHorizontal: spacing.xl }]}>
          <View style={styles.header}>
            <View>
              <Text style={[typography.h2, styles.title, { color: colors.ink }]}>
                Nouvelle transaction
              </Text>
              <Text style={[typography.caption, { color: colors.inkSoft, marginTop: spacing.xs }]}>
                Comment ajouter les informations client ?
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Fermer"
              hitSlop={12}
              onPress={onClose}
              style={styles.closeButton}
            >
              <XCircle size={24} color={colors.inkSoft} />
            </Pressable>
          </View>

          <View style={{ gap: spacing.sm }}>
            {choices.map(({ mode, title, description, icon: Icon, iconColor, iconBackground }) => (
              <Pressable
                key={mode}
                accessibilityRole="button"
                onPress={() => onSelect(mode)}
                style={({ pressed }) => [
                  styles.choice,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.line,
                    opacity: pressed ? 0.75 : 1,
                  },
                ]}
              >
                <View style={[styles.iconContainer, { backgroundColor: iconBackground }]}>
                  <Icon size={22} color={iconColor} />
                </View>
                <View style={styles.choiceText}>
                  <Text style={[typography.body, styles.choiceTitle, { color: colors.ink }]}>
                    {title}
                  </Text>
                  <Text style={[typography.caption, styles.choiceDescription, { color: colors.inkSoft }]}>
                    {description}
                  </Text>
                </View>
                <ChevronRight size={20} color={colors.inkFaint} />
              </Pressable>
            ))}
          </View>
          <View style={{ height: spacing.xl }} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  content: {
    paddingTop: 24,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  title: {
    fontWeight: '700',
  },
  choiceTitle: {
    fontWeight: '600',
  },
  choiceDescription: {
    marginTop: 2,
  },
  closeButton: {
    padding: 4,
  },
  choice: {
    minHeight: 76,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  choiceText: {
    flex: 1,
  },
});
