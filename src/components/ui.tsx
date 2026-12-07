import React from 'react';
import { Pressable, StyleProp, Text, TextProps, View, ViewProps, ViewStyle } from 'react-native';
import { useTheme } from '../context/ProfileContext';
import { Colors, MIN_TOUCH } from '../theme';

type ColorKey = keyof Pick<Colors, 'text' | 'sub' | 'primary' | 'ok' | 'warn' | 'bad'>;

export function AppText({
  size = 16,
  weight = '400',
  color = 'text',
  style,
  ...rest
}: TextProps & { size?: number; weight?: '400' | '600' | '700'; color?: ColorKey }) {
  const { colors, scale } = useTheme();
  return (
    <Text
      {...rest}
      style={[{ fontSize: size * scale, fontWeight: weight, color: colors[color] }, style]}
    />
  );
}

export function Card({ style, ...rest }: ViewProps) {
  const { colors } = useTheme();
  return (
    <View
      {...rest}
      style={[
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          borderWidth: 1,
          borderRadius: 16,
          padding: 16,
          marginBottom: 12,
        },
        style,
      ]}
    />
  );
}

export function BigButton({
  title,
  onPress,
  variant = 'primary',
  disabled,
  style,
  hint,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'outline';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  hint?: string;
}) {
  const { colors, scale } = useTheme();
  const primary = variant === 'primary';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={hint}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        {
          minHeight: MIN_TOUCH,
          paddingHorizontal: 20,
          borderRadius: 14,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: primary ? colors.primary : 'transparent',
          borderWidth: 2,
          borderColor: colors.primary,
          opacity: disabled ? 0.4 : pressed ? 0.8 : 1,
        },
        style,
      ]}
    >
      <Text
        style={{
          fontSize: 17 * scale,
          fontWeight: '700',
          color: primary ? colors.onPrimary : colors.primary,
          textAlign: 'center',
        }}
      >
        {title}
      </Text>
    </Pressable>
  );
}

export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors, scale } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={label}
      style={{
        minHeight: MIN_TOUCH - 8,
        paddingHorizontal: 16,
        marginRight: 8,
        marginBottom: 8,
        borderRadius: 28,
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: colors.primary,
        backgroundColor: selected ? colors.primary : 'transparent',
      }}
    >
      <Text
        style={{
          fontSize: 16 * scale,
          fontWeight: '600',
          color: selected ? colors.onPrimary : colors.primary,
        }}
      >
        {selected ? '✓ ' : ''}
        {label}
      </Text>
    </Pressable>
  );
}

export function Row({ style, ...rest }: ViewProps) {
  return <View {...rest} style={[{ flexDirection: 'row', flexWrap: 'wrap' }, style]} />;
}
