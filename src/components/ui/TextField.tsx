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
  iconRight?: React.ReactNode;
  secure?: boolean;
  suffix?: string;
  helperText?: string;
  helperVariant?: HelperVariant;
  value?: string;
  onChangeText?: (text: string) => void;
  keyboardType?: TextInputProps['keyboardType'];
  maxLength?: number;
  showCharCount?: boolean;
  multiline?: boolean;
  numberOfLines?: number;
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
  iconRight,
  secure = false,
  suffix,
  helperText,
  helperVariant = 'neutral',
  value,
  onChangeText,
  keyboardType,
  maxLength,
  showCharCount = false,
  multiline = false,
  numberOfLines,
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
      success: colors.forest,
      neutral: colors.inkSoft,
      danger: colors.brick,
    };
    return colorMap[helperVariant];
  };

  const renderInput = (field: { onChange: (text: string) => void; value: string }) => (
    <View
      style={{
        flexDirection: 'row',
        alignItems: multiline ? 'flex-start' : 'center',
        borderWidth: 1,
        paddingHorizontal: spacing.md,
        paddingVertical: multiline ? spacing.md : 0,
        height: multiline ? 'auto' : 48,
        borderColor: isFocused ? colors.forest : colors.line,
        borderRadius: radius.md,
        backgroundColor: colors.surface,
      }}
    >
      {icon && !multiline && <View style={{ marginRight: spacing.sm }}>{icon}</View>}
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
            { color: colors.ink },
          ]}
          placeholder={placeholder}
          placeholderTextColor={colors.inkFaint}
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
              minHeight: multiline ? 80 : 0,
            },
            typography.body,
            { color: colors.ink },
          ]}
          placeholder={placeholder}
          placeholderTextColor={colors.inkFaint}
          value={field.value}
          onChangeText={field.onChange}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          secureTextEntry={secure && !showPassword}
          keyboardType={keyboardType}
          maxLength={maxLength}
          multiline={multiline}
          numberOfLines={numberOfLines}
          textAlignVertical={multiline ? 'top' : 'center'}
        />
      )}
      {secure && !multiline && (
        <Pressable
          onPress={() => setShowPassword(!showPassword)}
          style={{ marginLeft: spacing.sm }}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={[typography.body, { color: colors.forest }]}>
            {showPassword ? '👁️' : '👁️‍🗨️'}
          </Text>
        </Pressable>
      )}
      {iconRight && !multiline && <View style={{ marginLeft: spacing.sm }}>{iconRight}</View>}
      {suffix && !multiline && (
        <Text style={[typography.body, { color: colors.inkSoft, marginLeft: spacing.sm }]}>
          {suffix}
        </Text>
      )}
    </View>
  );

  const renderCharCount = (field: { value: string }) => {
    if (!showCharCount || !maxLength) return null;
    const charCount = field.value.length;
    const isNearLimit = charCount >= maxLength - 2;
    return (
      <Text
        style={[
          typography.micro,
          {
            color: isNearLimit ? colors.amber : colors.inkFaint,
            marginTop: spacing.xs,
            textAlign: 'right',
          },
        ]}
      >
        {charCount}/{maxLength}
      </Text>
    );
  };

  if (name && control) {
    return (
      <Controller
        name={name}
        control={control}
        rules={rules}
        render={({ field }) => (
          <View style={{ marginBottom: spacing.md }}>
            {label && (
              <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: spacing.xs }]}>
                {label}
              </Text>
            )}
            {renderInput(field)}
            {showCharCount && renderCharCount(field)}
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
        <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: spacing.xs }]}>
          {label}
        </Text>
      )}
      {renderInput({
        onChange: onChangeText || (() => {}),
        value: value || '',
      })}
      {showCharCount && renderCharCount({ value: value || '' })}
      {helperText && (
        <Text style={[typography.micro, { color: getHelperColor(), marginTop: spacing.xs }]}>
          {helperText}
        </Text>
      )}
    </View>
  );
}
