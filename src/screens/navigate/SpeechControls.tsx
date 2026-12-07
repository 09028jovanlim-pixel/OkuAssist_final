import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import * as Speech from 'expo-speech';
import { AppText, BigButton, Row } from '../../components/ui';
import { ToggleButton } from './ToggleButton';

const SPEECH_RATES = [
  { label: 'Slow', value: 0.7 },
  { label: 'Normal', value: 1 },
  { label: 'Fast', value: 1.3 },
];

/** Read aloud with stop, speed choice and one-step-at-a-time playback. */
export function SpeechControls({
  intro,
  steps,
  outro,
  title,
}: {
  intro: string;
  steps: string[];
  outro?: string;
  title: string;
}) {
  const [rate, setRate] = useState(1);
  const [index, setIndex] = useState(-1); // last step played one at a time

  const say = (text: string) => {
    Speech.stop();
    Speech.speak(text, { language: 'en-MY', rate });
  };
  const stop = () => {
    Speech.stop();
  };

  // Stop talking when the screen is closed
  useEffect(() => stop, []);

  const next = () => {
    const i = index + 1 >= steps.length ? 0 : index + 1;
    setIndex(i);
    say(`Step ${i + 1} of ${steps.length}. ${steps[i]}`);
  };

  return (
    <View style={{ marginTop: 8 }}>
      <AppText weight="700" style={{ marginBottom: 6 }}>
        Speech speed
      </AppText>
      <Row>
        {SPEECH_RATES.map((r) => (
          <ToggleButton key={r.label} label={r.label} selected={rate === r.value} onPress={() => setRate(r.value)} />
        ))}
      </Row>
      <BigButton
        title={title}
        onPress={() => say([intro, ...steps.map((s, i) => `Step ${i + 1}. ${s}`), outro ?? ''].join(' '))}
      />
      {steps.length > 0 && (
        <BigButton
          title={index < 0 ? '▶ Step by step' : `▶ Next step (${index + 1} of ${steps.length} played)`}
          variant="outline"
          onPress={next}
          style={{ marginTop: 12 }}
          hint="Reads one step each time you press"
        />
      )}
      <BigButton title="■ Stop speaking" variant="outline" onPress={stop} style={{ marginTop: 12 }} />
    </View>
  );
}
