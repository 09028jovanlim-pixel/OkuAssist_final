import React from 'react';
import { Alert, ScrollView, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, BigButton, Card, Chip, Row } from '../components/ui';
import { RoutePrefsCard } from '../components/RoutePrefsCard';
import { useProfile, useTheme } from '../context/ProfileContext';
import { DISABILITY_LABELS, FEATURE_LABELS } from '../services/accessibility';
import { Disability, Feature, UserProfile } from '../types';

export default function SettingsScreen() {
  const { profile, updateProfile, resetAll } = useProfile();
  const { colors } = useTheme();

  const toggle = <T,>(list: T[], item: T) =>
    list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

  const SwitchRow = ({
    label,
    value,
    onChange,
  }: {
    label: string;
    value: boolean;
    onChange: (v: boolean) => void;
  }) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56 }}>
      <AppText style={{ flex: 1 }}>{label}</AppText>
      <Switch
        value={value}
        onValueChange={onChange}
        accessibilityLabel={label}
        trackColor={{ true: colors.primary, false: colors.border }}
      />
    </View>
  );

  const confirmReset = () =>
    Alert.alert('Reset everything?', 'This deletes your profile, tasks and alarms from this phone and from your online account.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: resetAll },
    ]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <AppText size={28} weight="700" accessibilityRole="header" style={{ marginBottom: 12 }}>
          Settings
        </AppText>

        <Card>
          <AppText size={18} weight="700" style={{ marginBottom: 8 }}>
            Display
          </AppText>
          <AppText weight="600" style={{ marginBottom: 6 }}>
            Text size
          </AppText>
          <Row>
            {([1, 1.25, 1.5] as UserProfile['textScale'][]).map((s) => (
              <Chip
                key={s}
                label={s === 1 ? 'Normal' : s === 1.25 ? 'Large' : 'Extra large'}
                selected={profile.textScale === s}
                onPress={() => updateProfile({ textScale: s })}
              />
            ))}
          </Row>
          <SwitchRow
            label="High contrast"
            value={profile.highContrast}
            onChange={(v) => updateProfile({ highContrast: v })}
          />
          <SwitchRow
            label="Read assistant replies aloud"
            value={profile.speakReplies}
            onChange={(v) => updateProfile({ speakReplies: v })}
          />
        </Card>

        <Card>
          <AppText size={18} weight="700" style={{ marginBottom: 8 }}>
            About you
          </AppText>
          <Row>
            {(Object.keys(DISABILITY_LABELS) as Disability[]).map((d) => (
              <Chip
                key={d}
                label={DISABILITY_LABELS[d]}
                selected={profile.disabilities.includes(d)}
                onPress={() => updateProfile({ disabilities: toggle(profile.disabilities, d) })}
              />
            ))}
          </Row>
        </Card>

        <Card>
          <AppText size={18} weight="700" style={{ marginBottom: 8 }}>
            Places must have
          </AppText>
          <Row>
            {(Object.keys(FEATURE_LABELS) as Feature[]).map((f) => (
              <Chip
                key={f}
                label={FEATURE_LABELS[f]}
                selected={profile.needs.includes(f)}
                onPress={() => updateProfile({ needs: toggle(profile.needs, f) })}
              />
            ))}
          </Row>
        </Card>

        <RoutePrefsCard />

        <BigButton title="Reset all data" onPress={confirmReset} variant="outline" />
      </ScrollView>
    </SafeAreaView>
  );
}
