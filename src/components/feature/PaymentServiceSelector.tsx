import React from 'react';
import { View, Text, ScrollView, StyleSheet, Image, Pressable } from 'react-native';
import { useTheme } from '../../theme';
import { Card } from '../ui/Card';
import { Reseau } from '../../api/types';

function getNetworkLogo(code: string | null | undefined, logoUrl: string | null): any {
  if (!code) return null;

  const codeUpper = code.toUpperCase();
  const logoMap: Record<string, any> = {
    'MV': require('../../assets/images/Moov.png'),
    'OM': require('../../assets/images/Orange.png'),
    'SM': require('../../assets/images/sankmoney.jpeg'),
    'TM': require('../../assets/images/telecel.png'),
    'WA': require('../../assets/images/wave.png'),
  };

  // D'abord chercher dans les assets locaux
  if (logoMap[codeUpper]) {
    return logoMap[codeUpper];
  }

  // Si pas trouvé dans les assets, utiliser l'URL du logo (pour les réseaux créés dynamiquement)
  if (logoUrl) {
    return { uri: logoUrl };
  }

  return null;
}

interface PaymentServiceSelectorProps {
  reseaux: Reseau[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  loading?: boolean;
}

function getNetworkColor(code: string | null | undefined, colors: any): string {
  if (!code) return colors.primary;

  // Hash simple du code pour déterminer une couleur de manière déterministe
  const hash = code.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const colorIndex = hash % 4;

  const colorMap = [
    colors.primary,
    colors.accent,
    colors.success,
    colors.warning,
  ];

  return colorMap[colorIndex];
}

export function PaymentServiceSelector({
  reseaux,
  selectedId,
  onSelect,
  loading,
}: PaymentServiceSelectorProps) {
  const { colors, spacing, radius, typography } = useTheme();

  // Garde-fou : tant que reseaux n'est pas un tableau exploitable
  const safeReseaux = Array.isArray(reseaux) ? reseaux : [];
  const isLoading = loading || !Array.isArray(reseaux);

  if (isLoading) {
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={PaymentServiceSelectorStyles.container}>
        {[1, 2, 3].map((index) => (
          <View key={index} style={[PaymentServiceSelectorStyles.cardContainer, { marginRight: spacing.md }]}>
            <View style={[PaymentServiceSelectorStyles.skeletonCard, { backgroundColor: colors.border, borderRadius: radius.lg }]}>
              <View style={[PaymentServiceSelectorStyles.skeletonCircle, { backgroundColor: colors.border, borderRadius: radius.full }]} />
              <View style={[PaymentServiceSelectorStyles.skeletonText, { backgroundColor: colors.border, borderRadius: radius.sm }]} />
            </View>
          </View>
        ))}
      </ScrollView>
    );
  }

  if (safeReseaux.length === 0) {
    return null;
  }

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={PaymentServiceSelectorStyles.container}>
      {safeReseaux
        .filter((reseau) => !!reseau && !!reseau.id)
        .map((reseau) => {
          const isSelected = selectedId === reseau.id;
          const networkColor = getNetworkColor(reseau.code, colors);
          const initials = reseau.code ? reseau.code.substring(0, 2).toUpperCase() : '??';
          const logo = getNetworkLogo(reseau.code, reseau.logo);

          return (
            <View key={reseau.id} style={[PaymentServiceSelectorStyles.cardContainer, { marginRight: spacing.md }]}>
              <Pressable onPress={() => onSelect(reseau.id)}>
                <Card
                  variant="selectable"
                  selected={isSelected}
                >
                  <View style={PaymentServiceSelectorStyles.cardContent}>
                    {logo ? (
                      <Image
                        source={logo}
                        style={[PaymentServiceSelectorStyles.logo, { borderRadius: radius.full }]}
                        resizeMode="contain"
                      />
                    ) : (
                      <View style={[PaymentServiceSelectorStyles.circle, { backgroundColor: networkColor, borderRadius: radius.full }]}>
                        <Text style={[PaymentServiceSelectorStyles.initials, { color: 'white' }]}>
                          {initials}
                        </Text>
                      </View>
                    )}
                    <Text style={[typography.caption, { color: colors.textPrimary, marginTop: spacing.xs }]}>
                      {reseau.nom || 'Réseau inconnu'}
                    </Text>
                  </View>
                </Card>
              </Pressable>
            </View>
          );
        })}
    </ScrollView>
  );
}

const PaymentServiceSelectorStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
  },
  cardContainer: {
    width: 100,
  },
  cardContent: {
    alignItems: 'center',
  },
  circle: {
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  initials: {
    fontSize: 16,
    fontWeight: '600',
  },
  logo: {
    width: 48,
    height: 48,
  },
  skeletonCard: {
    width: 100,
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  skeletonCircle: {
    width: 48,
    height: 48,
    marginBottom: 8,
  },
  skeletonText: {
    width: 60,
    height: 12,
  },
});
