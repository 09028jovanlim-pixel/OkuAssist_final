import React, { useState } from 'react';
import { AppText, BigButton, Card, Row } from '../../components/ui';
import { FEATURE_LABELS, VERDICT_TEXT, Verdict } from '../../services/accessibility';
import { Feature } from '../../types';
import { VERDICTS } from './helpers';
import { ToggleButton } from './ToggleButton';

export interface FilterState {
  category: string | null;
  verdict: Verdict | null;
  need: Feature | null;
  sortBy: 'suitability' | 'distance';
  /** search radius in metres */
  radius: number;
  onlyWithInfo: boolean;
  /** text search: matches name, type of place or area */
  search: string;
}

export const DEFAULT_FILTERS: FilterState = {
  category: null,
  verdict: null,
  need: null,
  sortBy: 'suitability',
  radius: 1000,
  onlyWithInfo: false,
  search: '',
};

const RADIUS_OPTIONS = [
  { value: 500, label: '500 m' },
  { value: 1000, label: '1 km' },
  { value: 2000, label: '2 km' },
];
const ALL_FEATURES = Object.keys(FEATURE_LABELS) as Feature[];
const SHOWN_CATEGORIES = 8;

export function activeFilterCount(f: FilterState): number {
  return [f.category, f.verdict, f.need, f.onlyWithInfo ? 'x' : null, f.search.trim() ? 'x' : null].filter(Boolean).length;
}

export function FiltersPanel({
  value,
  onChange,
  categories,
  myNeeds,
  hasLocation,
}: {
  value: FilterState;
  onChange: (next: FilterState) => void;
  categories: { name: string; count: number }[];
  myNeeds: Feature[];
  hasLocation: boolean;
}) {
  const [moreTypes, setMoreTypes] = useState(false);
  const [allFeatures, setAllFeatures] = useState(false);
  const set = (patch: Partial<FilterState>) => onChange({ ...value, ...patch });

  const shownCategories = moreTypes ? categories : categories.slice(0, SHOWN_CATEGORIES);
  // The user's own needs come first; the full list only on request
  const features = allFeatures ? ALL_FEATURES : myNeeds.length ? myNeeds : ALL_FEATURES;
  const count = activeFilterCount(value);

  return (
    <Card>
      <AppText weight="700" style={{ marginBottom: 6 }}>
        Search area
      </AppText>
      <Row>
        {RADIUS_OPTIONS.map((o) => (
          <ToggleButton key={o.value} label={o.label} selected={value.radius === o.value} onPress={() => set({ radius: o.value })} />
        ))}
      </Row>

      <AppText weight="700" style={{ marginVertical: 6 }}>
        Sort by
      </AppText>
      <Row>
        <ToggleButton label="Suitability" selected={value.sortBy === 'suitability'} onPress={() => set({ sortBy: 'suitability' })} />
        <ToggleButton label="Distance" selected={value.sortBy === 'distance'} onPress={() => set({ sortBy: 'distance' })} />
      </Row>
      {value.sortBy === 'distance' && !hasLocation && (
        <AppText color="sub" size={13} style={{ marginBottom: 6 }}>
          Your location is not available, so places are still ordered by suitability.
        </AppText>
      )}

      <AppText weight="700" style={{ marginVertical: 6 }}>
        Accessibility information
      </AppText>
      <Row>
        <ToggleButton
          label="Only places with accessibility info"
          selected={value.onlyWithInfo}
          onPress={() => set({ onlyWithInfo: !value.onlyWithInfo })}
        />
      </Row>

      {categories.length > 0 && (
        <>
          <AppText weight="700" style={{ marginVertical: 6 }}>
            Type of place
          </AppText>
          <Row>
            {shownCategories.map((c) => (
              <ToggleButton
                key={c.name}
                label={`${c.name} (${c.count})`}
                selected={value.category === c.name}
                onPress={() => set({ category: value.category === c.name ? null : c.name })}
              />
            ))}
            {categories.length > SHOWN_CATEGORIES && (
              <ToggleButton
                label={moreTypes ? 'Fewer types' : `More types (${categories.length - SHOWN_CATEGORIES})`}
                selected={false}
                expanded={moreTypes}
                onPress={() => setMoreTypes((v) => !v)}
              />
            )}
          </Row>
        </>
      )}

      <AppText weight="700" style={{ marginVertical: 6 }}>
        Suitability
      </AppText>
      <Row>
        {VERDICTS.map((v) => (
          <ToggleButton
            key={v}
            label={`${VERDICT_TEXT[v].icon} ${VERDICT_TEXT[v].label}`}
            selected={value.verdict === v}
            onPress={() => set({ verdict: value.verdict === v ? null : v })}
          />
        ))}
      </Row>

      <AppText weight="700" style={{ marginVertical: 6 }}>
        Must have (reported available)
      </AppText>
      <Row>
        {features.map((f) => (
          <ToggleButton
            key={f}
            label={FEATURE_LABELS[f]}
            selected={value.need === f}
            onPress={() => set({ need: value.need === f ? null : f })}
          />
        ))}
        {myNeeds.length > 0 && (
          <ToggleButton
            label={allFeatures ? 'Only my needs' : 'Show all features'}
            selected={false}
            expanded={allFeatures}
            onPress={() => setAllFeatures((v) => !v)}
          />
        )}
      </Row>

      {count > 0 && (
        <BigButton
          title="Clear filters"
          variant="outline"
          onPress={() => onChange({ ...DEFAULT_FILTERS, sortBy: value.sortBy, radius: value.radius })}
          style={{ marginTop: 6 }}
        />
      )}
    </Card>
  );
}
