import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import { useTheme } from '../theme';
import { Client } from '../api/types';
import apiClient from '../api/client';

interface ClientsRecentsChipsProps {
  onSelect: (client: Client) => void;
  excludeClientId?: string;
}

export function ClientsRecentsChips({ onSelect, excludeClientId }: ClientsRecentsChipsProps) {
  const { colors, spacing, typography } = useTheme();
  const [clients, setClients] = useState<Client[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchClientsRecents = async () => {
      try {
        setIsLoading(true);
        const response = await apiClient.get<{ data: Client[] }>('/clients', {
          params: { per_page: 5, sort: 'derniere_transaction_at' },
        });
        setClients(response.data.data);
      } catch (error) {
        console.error('Erreur chargement clients récents:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchClientsRecents();
  }, []);

  if (isLoading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="small" color={colors.forest} />
      </View>
    );
  }

  if (clients.length === 0) {
    return null;
  }

  // Filtrer pour exclure le client déjà sélectionné
  const filteredClients = excludeClientId 
    ? clients.filter(client => client.id !== excludeClientId)
    : clients;

  if (filteredClients.length === 0) {
    return null;
  }

  const getClientDisplayName = (client: Client) => {
    if (client.prenoms && client.nom) {
      return `${client.prenoms} ${client.nom}`;
    }
    return client.telephone;
  };

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.container}>
      {filteredClients.map((client) => (
        <Pressable
          key={client.id}
          style={[styles.chip, { backgroundColor: colors.surface, borderColor: colors.line }]}
          onPress={() => onSelect(client)}
        >
          <Text style={[typography.caption, { color: colors.ink }]}>
            {getClientDisplayName(client)}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    marginRight: 8,
  },
});
