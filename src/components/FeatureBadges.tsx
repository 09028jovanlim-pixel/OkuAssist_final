import React from 'react';
import { View } from 'react-native';
import { useTheme } from '../context/ProfileContext';
import { FEATURE_ICONS, FEATURE_LABELS, Assessment, describeNeed } from '../services/accessibility';
import { Feature } from '../types';
import { AppText } from './ui';

/**
 * One small badge per need the user has chosen: feature icon + ✓ / ! / ✕ / ?.
 * State is always shown by a symbol as well as colour.
 */
export function FeatureBadges({ needs, a }: { needs: Feature[]; a: Assessment }) {
  const { colors } = useTheme();
  if (needs.length === 0) return null;

  const summary = needs.map((f) => `${FEATURE_LABELS[f]} ${describeNeed(a, f).short}`).join('. ');

  return (
    <View
      accessible
      accessibilityLabel={summary}
      style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}
    >
      {needs.map((f) => {
        const st = describeNeed(a, f);
        const color = colors[st.tone];
        return (
          <View
            key={f}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              borderWidth: 2,
              borderColor: color,
              borderRadius: 10,
              paddingHorizontal: 8,
              paddingVertical: 4,
              gap: 4,
            }}
          >
            <AppText size={16}>{FEATURE_ICONS[f]}</AppText>
            <AppText size={15} weight="700" style={{ color }}>
              {st.sym}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}
