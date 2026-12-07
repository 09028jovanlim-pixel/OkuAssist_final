import React from 'react';
import { Pressable } from 'react-native';
import { AppText, Card } from '../../components/ui';
import { FeatureBadges } from '../../components/FeatureBadges';
import { Assessment, FEATURE_LABELS, VERDICT_TEXT } from '../../services/accessibility';
import { Feature, Place } from '../../types';
import { verdictColor } from './helpers';

export interface PlaceItem {
  p: Place;
  a: Assessment;
  km: number | null;
}

export const PlaceCard = React.memo(function PlaceCard({
  item,
  needs,
  onPress,
}: {
  item: PlaceItem;
  needs: Feature[];
  onPress: () => void;
}) {
  const { p, a, km } = item;
  const v = VERDICT_TEXT[a.verdict];
  const distance = km === null ? '' : ` · ${km.toFixed(1)} km away (straight line)`;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${p.name}, ${p.category}. ${v.label}.`}
      accessibilityHint="Opens accessibility details and directions"
    >
      <Card>
        <AppText size={19} weight="700">
          {p.name}
        </AppText>
        <AppText color="sub" size={14} style={{ marginBottom: 8 }}>
          {[p.category, p.area].filter(Boolean).join(' · ')}
          {distance}
        </AppText>
        <AppText color={verdictColor(a.verdict)} weight="700">
          {v.icon} {v.label}
        </AppText>
        {a.missing.length > 0 && (
          <AppText size={14} style={{ marginTop: 4 }}>
            Missing: {a.missing.map((f) => FEATURE_LABELS[f]).join(', ')}
          </AppText>
        )}
        {a.reported.length > 0 && (
          <AppText color="warn" size={14} weight="700" style={{ marginTop: 4 }}>
            ⚠ Problem reported recently: {a.reported.map((f) => FEATURE_LABELS[f]).join(', ')}
          </AppText>
        )}
        <FeatureBadges needs={needs} a={a} />
      </Card>
    </Pressable>
  );
});
