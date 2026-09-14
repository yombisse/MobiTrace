import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../../theme';
import { ChevronLeft } from 'lucide-react-native';

interface AppHeaderProps {
  title: string;
  onBack?: () => void;
  rightActions?: React.ReactNode[];
}

export function AppHeader({ title, onBack, rightActions }: AppHeaderProps) {
  const { colors, spacing, radius, typography } = useTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.md,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <View style={styles.leftContainer}>
        {onBack && (
          <Pressable
            onPress={onBack}
            style={({ pressed }) => [
              styles.backButton,
              { opacity: pressed ? 0.7 : 1 },
            ]}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <ChevronLeft size={24} color={colors.textPrimary} />
          </Pressable>
        )}
      </View>

      <View
        style={[
          styles.titleContainer,
          onBack ? styles.titleWithBack : styles.titleWithoutBack,
        ]}
      >
        <Text
          style={[
            typography.h1,
            { color: colors.textPrimary },
          ]}
          numberOfLines={1}
        >
          {title}
        </Text>
      </View>

      <View style={styles.rightContainer}>
        {rightActions && rightActions.length > 0 && (
          <View style={styles.actionsContainer}>
            {rightActions.slice(0, 2).map((action, index) => (
              <View key={index} style={{ marginLeft: spacing.sm }}>
                {action}
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
  },
  leftContainer: {
    width: 40,
    justifyContent: 'center',
  },
  backButton: {
    padding: 4,
  },
  titleContainer: {
    flex: 1,
  },
  titleWithBack: {
    marginLeft: 8,
  },
  titleWithoutBack: {
    alignItems: 'flex-start',
  },
  rightContainer: {
    width: 80,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  actionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
