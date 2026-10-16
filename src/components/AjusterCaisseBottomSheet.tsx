import React from 'react';
import { View, Text, StyleSheet, Modal, Pressable, ScrollView } from 'react-native';
import { useTheme } from '../theme';
import { ChevronRight, AlertTriangle, XCircle } from 'lucide-react-native';

interface AjusterCaisseBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  onAjustementGlobal: () => void;
  onAjustementFloat: () => void;
  onAjustementCash: () => void;
  onCorrigerErreur: () => void;
  reseauNom?: string;
}

export function AjusterCaisseBottomSheet({
  visible,
  onClose,
  onAjustementGlobal,
  onAjustementFloat,
  onAjustementCash,
  onCorrigerErreur,
  reseauNom,
}: AjusterCaisseBottomSheetProps) {
  const { colors, spacing, typography } = useTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
          <View style={styles.header}>
            <View style={styles.headerTitle}>
              <Text style={[typography.h2, { color: colors.ink, fontWeight: '700', textAlign: 'center' }]}>
                Ajuster ma caisse
              </Text>
              {reseauNom && (
                <Text style={[typography.caption, { color: colors.inkSoft, marginTop: 4, textAlign: 'center' }]}>
                  {reseauNom}
                </Text>
              )}
            </View>
            <Pressable onPress={onClose} style={styles.closeButton}>
              <XCircle size={24} color={colors.inkSoft} />
            </Pressable>
          </View>

          <ScrollView style={styles.scrollContent}>
            <Pressable
              style={[styles.optionCard, { backgroundColor: colors.background, borderColor: colors.line }]}
              onPress={() => {
                onClose();
                onAjustementGlobal();
              }}
            >
              <View style={styles.optionHeader}>
                <Text style={[typography.h2, { color: colors.ink, fontWeight: '700' }]}>
                  Ajustement global
                </Text>
                <ChevronRight size={24} color={colors.forest} />
              </View>
              <Text style={[typography.body, { color: colors.inkSoft, marginTop: spacing.xs }]}>
                Ajuster à la fois le float et le cash
              </Text>
            </Pressable>

            <Pressable
              style={[styles.optionCard, { backgroundColor: colors.background, borderColor: colors.line }]}
              onPress={() => {
                onClose();
                onAjustementFloat();
              }}
            >
              <View style={styles.optionHeader}>
                <Text style={[typography.h2, { color: colors.ink, fontWeight: '700' }]}>
                  Ajustement solde mobile money
                </Text>
                <ChevronRight size={24} color={colors.forest} />
              </View>
              <Text style={[typography.body, { color: colors.inkSoft, marginTop: spacing.xs }]}>
                Ajuster uniquement le solde float
              </Text>
            </Pressable>

            <Pressable
              style={[styles.optionCard, { backgroundColor: colors.background, borderColor: colors.line }]}
              onPress={() => {
                onClose();
                onAjustementCash();
              }}
            >
              <View style={styles.optionHeader}>
                <Text style={[typography.h2, { color: colors.ink, fontWeight: '700' }]}>
                  Ajustement cash
                </Text>
                <ChevronRight size={24} color={colors.forest} />
              </View>
              <Text style={[typography.body, { color: colors.inkSoft, marginTop: spacing.xs }]}>
                Ajuster uniquement le solde cash
              </Text>
            </Pressable>

            <Pressable
              style={[styles.optionCard, { backgroundColor: colors.background, borderColor: colors.line }]}
              onPress={() => {
                onClose();
                onCorrigerErreur();
              }}
            >
              <View style={styles.optionHeader}>
                <View style={styles.warningTitle}>
                  <Text style={[typography.h2, { color: colors.ink, fontWeight: '700' }]}>
                    Corriger une erreur
                  </Text>
                  <AlertTriangle size={20} color={colors.brick} />
                </View>
                <ChevronRight size={24} color={colors.forest} />
              </View>
              <Text style={[typography.body, { color: colors.inkSoft, marginTop: spacing.xs }]}>
                Le solde déclaré ne correspond pas
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '70%',
    paddingBottom: 50,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 50,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingTop: 20,
  },
  headerTitle: {
    flex: 1,
  },
  closeButton: {
    padding: 4,
  },
  optionCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  optionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  warningTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
