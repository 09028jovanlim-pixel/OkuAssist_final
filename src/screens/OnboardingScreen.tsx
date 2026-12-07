import React, { useState } from 'react';
import { SafeAreaView, ScrollView, TextInput, View } from 'react-native';
import { AppText, BigButton, Chip, Row } from '../components/ui';
import { useProfile, useTheme } from '../context/ProfileContext';
import {
  DISABILITY_DEFAULT_NEEDS,
  DISABILITY_LABELS,
  FEATURE_LABELS,
} from '../services/accessibility';
import { Disability, Feature } from '../types';

export default function OnboardingScreen() {
  const { profile, updateProfile } = useProfile();
  const { colors } = useTheme();
  const [name, setName] = useState(profile.name);
  const [disabilities, setDisabilities] = useState<Disability[]>(profile.disabilities);
  const [needs, setNeeds] = useState<Feature[]>(profile.needs);

  const toggleDisability = (d: Disability) => {
    const on = disabilities.includes(d);
    const next = on ? disabilities.filter((x) => x !== d) : [...disabilities, d];
    setDisabilities(next);
    // Rebuild suggested needs from the selected disabilities
    const suggested = Array.from(new Set(next.flatMap((x) => DISABILITY_DEFAULT_NEEDS[x])));
    setNeeds(suggested);
  };

  const toggleNeed = (f: Feature) =>
    setNeeds((n) => (n.includes(f) ? n.filter((x) => x !== f) : [...n, f]));

  const finish = () => updateProfile({ name: name.trim(), disabilities, needs, onboarded: true });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <AppText size={28} weight="700" accessibilityRole="header">
          Welcome to OKU Assist
        </AppText>
        <AppText color="sub" style={{ marginTop: 8, marginBottom: 20 }}>
          Tell us about your needs so we can give advice that fits you. You can change this later in
          Settings.
        </AppText>

        <AppText weight="600" style={{ marginBottom: 6 }}>
          What should we call you?
        </AppText>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Your name"
          placeholderTextColor={colors.sub}
          accessibilityLabel="Your name"
          style={{
            minHeight: 56,
            borderWidth: 2,
            borderColor: colors.border,
            borderRadius: 12,
            paddingHorizontal: 14,
            fontSize: 18,
            color: colors.text,
            marginBottom: 24,
          }}
        />

        <AppText weight="600" style={{ marginBottom: 8 }}>
          Which of these apply to you? (choose any)
        </AppText>
        <Row>
          {(Object.keys(DISABILITY_LABELS) as Disability[]).map((d) => (
            <Chip
              key={d}
              label={DISABILITY_LABELS[d]}
              selected={disabilities.includes(d)}
              onPress={() => toggleDisability(d)}
            />
          ))}
        </Row>

        {disabilities.length > 0 && (
          <View style={{ marginTop: 20 }}>
            <AppText weight="600" style={{ marginBottom: 4 }}>
              Places must have:
            </AppText>
            <AppText color="sub" size={14} style={{ marginBottom: 8 }}>
              We suggested these. Add or remove any.
            </AppText>
            <Row>
              {(Object.keys(FEATURE_LABELS) as Feature[]).map((f) => (
                <Chip
                  key={f}
                  label={FEATURE_LABELS[f]}
                  selected={needs.includes(f)}
                  onPress={() => toggleNeed(f)}
                />
              ))}
            </Row>
          </View>
        )}

        <BigButton
          title="Continue"
          onPress={finish}
          disabled={disabilities.length === 0}
          hint="Saves your profile and opens the app"
          style={{ marginTop: 28 }}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
