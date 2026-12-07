import React from 'react';
import { Pressable } from 'react-native';
import { AppText } from '../../components/ui';
import { useTheme } from '../../context/ProfileContext';

/** Button that tells screen readers whether it is selected or expanded. */
export function ToggleButton({
  label,
  selected,
  expanded,
  onPress,
  hint,
  grow,
}: {
  label: string;
  selected: boolean;
  expanded?: boolean;
  onPress: () => void;
  hint?: string;
  grow?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={expanded === undefined ? { selected } : { expanded }}
      accessibilityHint={hint}
      style={{
        flex: grow ? 1 : undefined,
        minHeight: 48,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderRadius: 14,
        paddingHorizontal: 14,
        paddingVertical: 8,
        marginRight: grow ? 0 : 8,
        marginBottom: grow ? 0 : 8,
        borderColor: selected ? colors.primary : colors.border,
        backgroundColor: selected ? colors.primary : 'transparent',
      }}
    >
      <AppText weight="700" size={15} style={{ color: selected ? colors.onPrimary : colors.text }}>
        {label}
      </AppText>
    </Pressable>
  );
}
