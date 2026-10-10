import React from 'react';
import { View, Text, Pressable, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '../../theme';

export interface ListItemProps {
  leading?: React.ReactNode;
  title: string;
  subtitle?: string;
  trailingTop?: React.ReactNode | string;
  trailingBottom?: React.ReactNode;
  onPress?: () => void;
  testID?: string;
}

export function ListItem({
  leading,
  title,
  subtitle,
  trailingTop,
  trailingBottom,
  onPress,
  testID,
}: ListItemProps) {
  const { colors, typography } = useTheme();

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      android_ripple={{ color: 'rgba(0, 0, 0, 0.05)', borderless: false }}
      style={({ pressed }) => [
        styles.container,
        pressed && styles.pressed,
      ]}
    >
      {leading && <View style={styles.leading}>{leading}</View>}
      
      <View style={styles.content}>
        <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]} numberOfLines={1}>
          {title}
        </Text>
        {subtitle && (
          <Text style={[typography.caption, { color: colors.inkSoft, marginTop: 2 }]} numberOfLines={1}>
            {subtitle}
          </Text>
        )}
      </View>

      <View style={styles.trailing}>
        {typeof trailingTop === 'string' ? (
          <Text style={[typography.body, { color: colors.ink, fontWeight: '600' }]}>
            {trailingTop}
          </Text>
        ) : (
          trailingTop
        )}
        {trailingBottom && <View style={styles.trailingBottom}>{trailingBottom}</View>}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'transparent',
  },
  pressed: {
    backgroundColor: 'rgba(0, 0, 0, 0.03)',
  },
  leading: {
    marginRight: 12,
  },
  content: {
    flex: 1,
    marginRight: 12,
  },
  trailing: {
    alignItems: 'flex-end',
    minWidth: 80,
  },
  trailingBottom: {
    marginTop: 2,
  },
});
