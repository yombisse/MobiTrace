import React, { useState } from 'react';
import {
  TextInput,
  Text,
  View,
  TextInputProps,
  Pressable,
} from 'react-native';
import { Controller, Control, FieldValues, FieldPath, RegisterOptions } from 'react-hook-form';
import MaskInput from 'react-native-mask-input';
import { useTheme } from '../../theme';

type HelperVariant = 'success' | 'neutral' | 'danger';

interface TextFieldProps {
  label?: string;
  placeholder?: string;
  icon?: React.ReactNode;
  secure?: boolean;
  suffix?: string;
  helperText?: string;
  helperVariant?: HelperVariant;
  value?: string;
  onChangeText?: (text: string) => void;
  keyboardType?: TextInputProps['keyboardType'];
  maxLength?: number;
  // react-hook-form props
  name?: FieldPath<FieldValues>;
  control?: Control<FieldValues>;
  rules?: RegisterOptions;
  mask?: (string | RegExp)[];
}

export function TextField({
  label,
  placeholder,
  icon,
  secure = false,
  suffix,
  helperText,
  helperVariant = 'neutral',
  value,
  onChangeText,
  keyboardType,
  maxLength,
  name,
  control,
  rules,
  mask,
}: TextFieldProps) {
  const { colors, spacing, radius, typography } = useTheme();
  const [isFocused, setIsFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const getHelperColor = () => {
    const colorMap: Record<HelperVariant, string> = {
      success: colors.success,
      neutral: colors.textSecondary,
      danger: colors.danger,
    };
    return colorMap[helperVariant];
  };

  const renderInput = (field: { onChange: (text: string) => void; value: string }) => (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        paddingHorizontal: spacing.md,
        height: 48,
        borderColor: isFocused ? colors.primary : colors.border,
        borderRadius: radius.md,
        backgroundColor: colors.surface,
      }}
    >
      {icon && <View style={{ marginRight: spacing.sm }}>{icon}</View>}
      {mask ? (
        <MaskInput
          value={field.value}
          onChangeText={(masked, unmasked) => field.onChange(unmasked)}
          mask={mask}
          style={[
            {
              flex: 1,
              marginLeft: icon ? 0 : spacing.sm,
            },
            typography.body,
            { color: colors.textPrimary },
          ]}
          placeholder={placeholder}
          placeholderTextColor={colors.textTertiary}
          keyboardType={keyboardType}
          maxLength={maxLength}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
        />
      ) : (
        <TextInput
          style={[
            {
              flex: 1,
              marginLeft: icon ? 0 : spacing.sm,
            },
            typography.body,
            { color: colors.textPrimary },
          ]}
          placeholder={placeholder}
          placeholderTextColor={colors.textTertiary}
          value={field.value}
          onChangeText={field.onChange}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          secureTextEntry={secure && !showPassword}
          keyboardType={keyboardType}
          maxLength={maxLength}
        />
      )}
      {secure && (
        <Pressable
          onPress={() => setShowPassword(!showPassword)}
          style={{ marginLeft: spacing.sm }}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={[typography.body, { color: colors.primary }]}>
            {showPassword ? '👁️' : '👁️‍🗨️'}
          </Text>
        </Pressable>
      )}
      {suffix && (
        <Text style={[typography.body, { color: colors.textSecondary, marginLeft: spacing.sm }]}>
          {suffix}
        </Text>
      )}
    </View>
  );

  if (name && control) {
    return (
      <Controller
        name={name}
        control={control}
        rules={rules}
        render={({ field }) => (
          <View style={{ marginBottom: spacing.md }}>
            {label && (
              <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: spacing.xs }]}>
                {label}
              </Text>
            )}
            {renderInput(field)}
            {helperText && (
              <Text style={[typography.micro, { color: getHelperColor(), marginTop: spacing.xs }]}>
                {helperText}
              </Text>
            )}
          </View>
        )}
      />
    );
  }

  return (
    <View style={{ marginBottom: spacing.md }}>
      {label && (
        <Text style={[typography.caption, { color: colors.textSecondary, marginBottom: spacing.xs }]}>
          {label}
        </Text>
      )}
      {renderInput({
        onChange: onChangeText || (() => {}),
        value: value || '',
      })}
      {helperText && (
        <Text style={[typography.micro, { color: getHelperColor(), marginTop: spacing.xs }]}>
          {helperText}
        </Text>
      )}
    </View>
  );
}
