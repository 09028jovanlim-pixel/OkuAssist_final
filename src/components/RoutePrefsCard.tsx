import React from 'react';
import { Switch, View } from 'react-native';
import { useProfile, useTheme } from '../context/ProfileContext';
import { DISTANCE_OPTIONS, REST_OPTIONS, SLOPE_OPTIONS } from '../utils/routePrefs';
import { RoutePrefs } from '../types';
import { AppText, Card, Chip, Row } from './ui';

/** Editor for the user's route settings. Used in Settings and on the Navigate tab. */
export function RoutePrefsCard() {
  const { profile, updateProfile } = useProfile();
  const { colors } = useTheme();
  const prefs = profile.routePrefs;
  const set = (patch: Partial<RoutePrefs>) => updateProfile({ routePrefs: { ...prefs, ...patch } });
  const slope = SLOPE_OPTIONS.find((o) => o.value === prefs.maxSlope);

  return (
    <Card>
      <AppText size={18} weight="700" accessibilityRole="header" style={{ marginBottom: 8 }}>
        Route settings
      </AppText>

      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56 }}>
        <View style={{ flex: 1, paddingRight: 8 }}>
          <AppText weight="600">Step-free routes</AppText>
          <AppText color="sub" size={13}>
            Avoid stairs where the map data shows them
          </AppText>
        </View>
        <Switch
          value={prefs.stepFree}
          onValueChange={(v) => set({ stepFree: v })}
          accessibilityLabel="Step-free routes"
          trackColor={{ true: colors.primary, false: colors.border }}
        />
      </View>

      <AppText weight="600" style={{ marginTop: 8, marginBottom: 6 }}>
        Steepest slope I accept
      </AppText>
      <Row>
        {SLOPE_OPTIONS.map((o) => (
          <Chip key={o.value} label={o.label} selected={prefs.maxSlope === o.value} onPress={() => set({ maxSlope: o.value })} />
        ))}
      </Row>
      {slope && (
        <AppText color="sub" size={13} style={{ marginTop: 4 }}>
          {slope.hint}
        </AppText>
      )}

      <AppText weight="600" style={{ marginTop: 12, marginBottom: 6 }}>
        Longest walk or roll
      </AppText>
      <Row>
        {DISTANCE_OPTIONS.map((o) => (
          <Chip key={String(o.value)} label={o.label} selected={prefs.maxDistanceM === o.value} onPress={() => set({ maxDistanceM: o.value })} />
        ))}
      </Row>

      <AppText weight="600" style={{ marginTop: 12, marginBottom: 6 }}>
        Rest points
      </AppText>
      <Row>
        {REST_OPTIONS.map((o) => (
          <Chip key={String(o.value)} label={o.label} selected={prefs.restEveryM === o.value} onPress={() => set({ restEveryM: o.value })} />
        ))}
      </Row>
      <AppText color="sub" size={13} style={{ marginTop: 6 }}>
        Rest points are marked on the route as reminders. The app does not know where benches are, so look for a place to rest.
      </AppText>
    </Card>
  );
}
