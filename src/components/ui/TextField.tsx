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
  rightIcon?: React.ReactNode;
  secure?: boolean;
  suffix?: string;
  badge?: string;
  helperText?: string;
  helperVariant?: HelperVariant;
  error?: string;
  value?: string;
  onChangeText?: (text: string) => void;
  keyboardType?: TextInputProps['keyboardType'];
  maxLength?: number;
  showCharCount?: boolean;
  multiline?: boolean;
  numberOfLines?: number;
  editable?: boolean;
  extracted?: boolean;
  inputHeight?: number;
  inputRadius?: number;
  textStyle?: any;
  // react-hook-form props
  name?: FieldPath<FieldValues>;
  control?: Control<FieldValues>;
  rules?: RegisterOptions;
  mask?: (string | RegExp)[];
  // Props natives de TextInput transmises telles quelles
  [key: string]: any;
}

export function TextField({
  label,
  placeholder,
  icon,
  rightIcon,
  secure = false,
  suffix,
  badge,
  helperText,
  helperVariant = 'neutral',
  error,
  value,
  onChangeText,
  keyboardType,
  maxLength,
  showCharCount = false,
  multiline = false,
  numberOfLines,
  editable = true,
  extracted = false,
  inputHeight = 52,
  inputRadius = 14,
  textStyle,
  name,
  control,
  rules,
  mask,
  ...textInputProps
}: TextFieldProps) {
  const { colors, spacing, typography } = useTheme();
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

  const getBorderColor = () => {
    if (error) return colors.brick;
    if (isFocused) return extracted ? '#0E7A4F' : colors.forest;
    if (extracted) return '#0E7A4F';
    return colors.line;
  };

  const getIconColor = () => {
    if (error) return colors.brick;
    if (isFocused) return colors.forest;
    return colors.inkSoft;
  };

  const renderInput = (field: { onChange: (text: string) => void; value: string }) => (
    <View
      style={{
        flexDirection: 'row',
        alignItems: multiline ? 'flex-start' : 'center',
        borderWidth: 1.5,
        paddingHorizontal: spacing.md,
        paddingVertical: multiline ? spacing.md : 0,
        height: multiline ? 'auto' : inputHeight,
        borderColor: getBorderColor(),
        borderRadius: inputRadius,
        backgroundColor: colors.surface,
        opacity: editable ? 1 : 0.6,
      }}
    >
      {icon && !multiline && (
        <View style={{ marginRight: spacing.sm }}>
          {React.cloneElement(icon as React.ReactElement, {
            size: 20,
            color: getIconColor(),
            strokeWidth: 1.5,
          })}
        </View>
      )}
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
          editable={editable}
          {...textInputProps}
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
            textStyle,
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
          editable={editable}
          {...textInputProps}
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
      {rightIcon && !multiline && (
        <View style={{ marginLeft: spacing.sm }}>
          {React.cloneElement(rightIcon as React.ReactElement, {
            size: 20,
            color: getIconColor(),
            strokeWidth: 1.5,
          })}
        </View>
      )}
      {badge && !multiline && (
        <View style={{
          backgroundColor: extracted ? '#E3F2EA' : colors.line,
          paddingHorizontal: 8,
          paddingVertical: 4,
          borderRadius: 8,
          marginLeft: spacing.sm,
        }}>
          <Text style={[typography.micro, { color: extracted ? '#0E7A4F' : colors.inkSoft, fontWeight: '600' }]}>
            {badge}
          </Text>
        </View>
      )}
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

  const renderErrorMessage = () => {
    if (!error) return null;
    return (
      <Text style={[typography.micro, { color: colors.brick, marginTop: spacing.xs }]}>
        {error}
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
              <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: spacing.xs, fontSize: 12 }]}>
                {label}
              </Text>
            )}
            {renderInput(field)}
            {showCharCount && renderCharCount(field)}
            {error && renderErrorMessage()}
            {helperText && !error && (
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
        <Text style={[typography.caption, { color: colors.inkSoft, marginBottom: spacing.xs, fontSize: 12 }]}>
          {label}
        </Text>
      )}
      {renderInput({
        onChange: onChangeText || (() => {}),
        value: value || '',
      })}
      {showCharCount && renderCharCount({ value: value || '' })}
      {error && renderErrorMessage()}
      {helperText && !error && (
        <Text style={[typography.micro, { color: getHelperColor(), marginTop: spacing.xs }]}>
          {helperText}
        </Text>
      )}
    </View>
  );
}
