import React from 'react';
import { View, StyleSheet, Text, Image, Pressable } from 'react-native';
import { useTheme } from '../../theme';
import { Switch } from '../ui';
import { Reseau } from '../../api/types';
import { Edit, Trash2 } from 'lucide-react-native';

interface ReseauListItemProps {
  reseau: Reseau;
  onToggle: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  loading?: boolean;
}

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

export function ReseauListItem({ reseau, onToggle, onEdit, onDelete, loading = false }: ReseauListItemProps) {
  const { colors, spacing, radius, typography } = useTheme();

  const getInitials = (code: string) => {
    return code.substring(0, 2).toUpperCase();
  };

  const getColorForCode = (code: string) => {
    const colorsArray = [
      colors.forest,
      colors.brick,
      colors.amber,
      '#6366f1',
      '#8b5cf6',
      '#ec4899',
    ];
    const index = code.charCodeAt(0) % colorsArray.length;
    return colorsArray[index];
  };

  const logo = getNetworkLogo(reseau.code, reseau.logo);

  return (
    <View style={[styles.container, { borderBottomColor: colors.line }]}>
      {/* Logo or Initials */}
      {logo ? (
        <View style={[styles.logoContainer, { backgroundColor: colors.mint }]}>
          <Image
            source={logo}
            style={styles.logoImage}
            resizeMode="contain"
          />
        </View>
      ) : (
        <View style={[styles.logoContainer, { backgroundColor: getColorForCode(reseau.code) }]}>
          <Text style={[styles.logoPlaceholder, { color: colors.surface }]}>
            {getInitials(reseau.code)}
          </Text>
        </View>
      )}

      {/* Network Name */}
      <View style={styles.infoContainer}>
        <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
          {reseau.nom}
        </Text>
        <Text style={[typography.caption, { color: colors.inkSoft }]}>
          {reseau.code}
        </Text>
      </View>

      {/* Actions */}
      <View style={styles.actionsContainer}>
        {onEdit && (
          <Pressable
            onPress={onEdit}
            style={[styles.editButton, { backgroundColor: colors.mint }]}
            disabled={loading}
          >
            <Edit size={16} color={colors.forest} />
          </Pressable>
        )}
        {onDelete && (
          <Pressable
            onPress={onDelete}
            style={[styles.deleteButton, { backgroundColor: colors.brickSoft }]}
            disabled={loading}
          >
            <Trash2 size={16} color={colors.brick} />
          </Pressable>
        )}
        <View style={styles.switchContainer}>
          <Switch
            value={reseau.actif}
            onValueChange={onToggle}
            disabled={loading}
            size="medium"
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  logoContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    overflow: 'hidden',
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  logoPlaceholder: {
    fontSize: 12,
    fontWeight: '700',
  },
  infoContainer: {
    flex: 1,
  },
  actionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  editButton: {
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  deleteButton: {
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  switchContainer: {
    marginLeft: 4,
  },
});
