import React, { useState } from 'react';
import { View, Text } from 'react-native';
import {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../../theme';
import { ListRow } from '../ui';
import { ChevronDown } from 'lucide-react-native';

interface FAQAccordionItemProps {
  question: string;
  answer: string;
}

export function FAQAccordionItem({ question, answer }: FAQAccordionItemProps) {
  const { colors, spacing, typography } = useTheme();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <View>
      <ListRow
        title={question}
        trailing={
          <ChevronDown
            size={20}
            color={colors.textSecondary}
            style={{
              transform: [{ rotate: isOpen ? '180deg' : '0deg' }],
            }}
          />
        }
        onPress={() => setIsOpen(!isOpen)}
      />
      {isOpen && (
        <View
          style={{
            paddingHorizontal: spacing.xl,
            paddingBottom: spacing.md,
          }}
        >
          <Text
            style={[
              typography.body,
              { color: colors.textSecondary, lineHeight: 22 },
            ]}
          >
            {answer}
          </Text>
        </View>
      )}
    </View>
  );
}
