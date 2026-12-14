import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, Text, ActivityIndicator, Alert, Modal, Pressable } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { useTheme } from '../theme';
import { TextField } from './ui/TextField';
import { DatePicker } from './ui/DatePicker';
import { Select } from './ui/Select';
import { Button } from './ui/Button';
import { Client } from '../api/types';
import { IDENTITY_TYPES } from '../constants/identityTypes';
import { XCircle } from 'lucide-react-native';
import ClientService from '../services/ClientService';

interface EditClientModalProps {
  visible: boolean;
  client: Client;
  onClose: () => void;
  onSuccess?: () => void;
}

interface FormData {
  nom: string;
  prenoms: string;
  date_naissance: string;
  nationalite: string;
  type_piece: string;
  numero_piece: string;
  date_delivrance_piece: string;
  date_expiration_piece: string;
}

const normalizeIdentityType = (type: string | null | undefined) => {
  const normalized = type?.trim().toUpperCase().replace(/[\s_]+/g, '-');
  if (normalized === 'CNI' || normalized === 'CNIB') return 'CNIB';
  if (normalized === 'CIB-AES' || normalized === 'CIBAES') return 'CIB-AES';
  return type || '';
};

export function EditClientModal({
  visible,
  client,
  onClose,
  onSuccess,
}: EditClientModalProps) {
  const { colors, spacing, typography } = useTheme();
  const [isSaving, setIsSaving] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<FormData>({
    mode: 'onChange',
    defaultValues: {
      nom: client?.nom || '',
      prenoms: client?.prenoms || '',
      date_naissance: client?.date_naissance || '',
      nationalite: client?.nationalite || '',
      type_piece: normalizeIdentityType(client?.type_piece),
      numero_piece: client?.numero_piece || '',
      date_delivrance_piece: client?.date_delivrance_piece || '',
      date_expiration_piece: client?.date_expiration_piece || '',
    },
  });

  useEffect(() => {
    if (visible && client) {
      reset({
        nom: client.nom || '',
        prenoms: client.prenoms || '',
        date_naissance: client.date_naissance || '',
        nationalite: client.nationalite || '',
        type_piece: normalizeIdentityType(client.type_piece),
        numero_piece: client.numero_piece || '',
        date_delivrance_piece: client.date_delivrance_piece || '',
        date_expiration_piece: client.date_expiration_piece || '',
      });
    }
  }, [visible, client, reset]);

  const onSubmit = async (data: FormData) => {
    if (!client) return;

    setIsSaving(true);
    try {
      await ClientService.updateClient(client.id, {
        nom: data.nom || null,
        prenoms: data.prenoms || null,
        date_naissance: data.date_naissance || null,
        nationalite: data.nationalite || null,
        type_piece: data.type_piece || null,
        numero_piece: data.numero_piece || null,
        date_delivrance_piece: data.date_delivrance_piece || null,
        date_expiration_piece: data.date_expiration_piece || null,
      });

      Alert.alert(
        'Succès',
        'Les informations du client ont été mises à jour',
        [
          {
            text: 'OK',
            onPress: () => {
              setIsSaving(false);
              onClose();
              onSuccess?.();
            },
          },
        ]
      );
    } catch (error: any) {
      console.error('Error updating client:', error);
      setIsSaving(false);
      if (error.response?.status === 422 && error.response?.data?.errors) {
        const apiErrors = error.response.data.errors;
        const errorMessage = Object.values(apiErrors).flat().join('\n');
        Alert.alert('Erreur de validation', errorMessage);
      } else {
        Alert.alert('Erreur', 'Impossible de mettre à jour les informations du client');
      }
    }
  };

  const handleCancel = () => {
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleCancel}
    >
      <View style={styles.overlay}>
        <View style={[styles.modalContent, { backgroundColor: colors.surface }]}>
          <View style={styles.header}>
            <Text style={[typography.h2, { color: colors.ink, fontWeight: '700', marginLeft: 100 }]}>
              Modifier le client
            </Text>
            <Pressable onPress={handleCancel} style={styles.closeButton}>
              <XCircle size={24} color={colors.inkSoft} />
            </Pressable>
          </View>

          <ScrollView style={styles.scrollContent}>
            <View style={[styles.infoCard, { backgroundColor: colors.background, borderColor: colors.line }]}>
              <Text style={[typography.h2, { color: colors.ink, fontWeight: '700', marginBottom: spacing.md }]}>
                Informations personnelles
              </Text>

              <View style={styles.infoRow}>
                <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: spacing.xs }]}>
                  Téléphone (non modifiable)
                </Text>
                <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
                  {client.telephone}
                </Text>
              </View>

              <View style={[styles.divider, { backgroundColor: colors.line }]} />

              <Controller
                name="nom"
                control={control}
                rules={{ maxLength: 100 }}
                render={({ field }) => (
                  <View style={styles.fieldContainer}>
                    <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: spacing.xs }]}>
                      Nom
                    </Text>
                    <TextField
                      placeholder="Nom du client"
                      value={field.value}
                      onChangeText={field.onChange}
                      helperText={errors.nom?.message}
                      helperVariant={errors.nom ? 'danger' : 'neutral'}
                    />
                  </View>
                )}
              />

              <Controller
                name="prenoms"
                control={control}
                rules={{ maxLength: 150 }}
                render={({ field }) => (
                  <View style={styles.fieldContainer}>
                    <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: spacing.xs }]}>
                      Prénoms
                    </Text>
                    <TextField
                      placeholder="Prénoms du client"
                      value={field.value}
                      onChangeText={field.onChange}
                      helperText={errors.prenoms?.message}
                      helperVariant={errors.prenoms ? 'danger' : 'neutral'}
                    />
                  </View>
                )}
              />

              <Controller
                name="date_naissance"
                control={control}
                render={({ field }) => {
                  const currentYear = new Date().getFullYear();
                  return (
                    <View style={styles.fieldContainer}>
                      <DatePicker
                        label="Date de naissance"
                        placeholder="YYYY-MM-DD"
                        value={field.value}
                        onChangeText={field.onChange}
                        helperText={errors.date_naissance?.message}
                        error={errors.date_naissance?.message}
                        yearRange={{ min: currentYear - 100, max: currentYear }}
                      />
                    </View>
                  );
                }}
              />

              <Controller
                name="nationalite"
                control={control}
                rules={{ maxLength: 100 }}
                render={({ field }) => (
                  <View style={styles.fieldContainer}>
                    <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: spacing.xs }]}>
                      Nationalité
                    </Text>
                    <TextField
                      placeholder="Nationalité du client"
                      value={field.value}
                      onChangeText={field.onChange}
                      helperText={errors.nationalite?.message}
                      helperVariant={errors.nationalite ? 'danger' : 'neutral'}
                    />
                  </View>
                )}
              />

              <View style={[styles.divider, { backgroundColor: colors.line }]} />

              <Text style={[typography.h2, { color: colors.ink, fontWeight: '600', marginBottom: spacing.md }]}>
                Pièce d'identité
              </Text>

              <Controller
                name="type_piece"
                control={control}
                render={({ field }) => (
                  <View style={styles.fieldContainer}>
                    <Select
                      label="Type de pièce"
                      placeholder="Sélectionner le type de pièce"
                      value={field.value}
                      onValueChange={field.onChange}
                      options={IDENTITY_TYPES}
                      helperText={errors.type_piece?.message}
                      error={errors.type_piece?.message}
                    />
                  </View>
                )}
              />

              <Controller
                name="numero_piece"
                control={control}
                rules={{ maxLength: 50 }}
                render={({ field }) => (
                  <View style={styles.fieldContainer}>
                    <TextField
                      label="Numéro de pièce"
                      placeholder="Numéro de la pièce d'identité"
                      value={field.value}
                      onChangeText={field.onChange}
                      helperText={errors.numero_piece?.message}
                      helperVariant={errors.numero_piece ? 'danger' : 'neutral'}
                    />
                  </View>
                )}
              />

              <Controller
                name="date_delivrance_piece"
                control={control}
                render={({ field }) => {
                  const currentYear = new Date().getFullYear();
                  return (
                    <View style={styles.fieldContainer}>
                      <DatePicker
                        label="Date de délivrance"
                        placeholder="YYYY-MM-DD"
                        value={field.value}
                        onChangeText={field.onChange}
                        helperText={errors.date_delivrance_piece?.message}
                        error={errors.date_delivrance_piece?.message}
                        yearRange={{ min: currentYear - 20, max: currentYear }}
                      />
                    </View>
                  );
                }}
              />

              <Controller
                name="date_expiration_piece"
                control={control}
                render={({ field }) => {
                  const currentYear = new Date().getFullYear();
                  return (
                    <View style={styles.fieldContainer}>
                      <DatePicker
                        label="Date d'expiration"
                        placeholder="YYYY-MM-DD"
                        value={field.value}
                        onChangeText={field.onChange}
                        helperText={errors.date_expiration_piece?.message}
                        error={errors.date_expiration_piece?.message}
                        yearRange={{ min: currentYear, max: currentYear + 20 }}
                      />
                    </View>
                  );
                }}
              />
            </View>

            <View style={styles.actions}>
              <Button
                label="Annuler"
                onPress={handleCancel}
                variant="outline"
                style={styles.cancelButton}
                disabled={isSaving}
              />
              <Button
                label={isSaving ? 'Enregistrement...' : 'Enregistrer'}
                onPress={handleSubmit(onSubmit)}
                style={styles.saveButton}
                disabled={isSaving}
                iconRight={isSaving ? <ActivityIndicator size="small" color={colors.forest} /> : undefined}
              />
            </View>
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
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingTop: 20,
  },
  closeButton: {
    padding: 4,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 50,
    marginBottom: 60,
  },
  infoCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 24,
  },
  infoRow: {
    marginBottom: 16,
  },
  divider: {
    height: 1,
    marginVertical: 16,
  },
  fieldContainer: {
    marginBottom: 16,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  cancelButton: {
    flex: 1,
  },
  saveButton: {
    flex: 1,
  },
});
