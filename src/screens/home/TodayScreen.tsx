import React from 'react';
import { ScrollView } from 'react-native';
import * as Speech from 'expo-speech';
import { AppText, BigButton } from '../../components/ui';
import TaskList from '../../components/TaskList';
import { useProfile, useTheme } from '../../context/ProfileContext';
import { byTime, prettyDate, todayStr } from '../../utils/date';

export default function TodayScreen() {
  const { tasks } = useProfile();
  const { colors } = useTheme();
  const date = todayStr();

  const day = tasks.filter((t) => t.date === date);
  const done = day.filter((t) => t.done).length;
  const pending = day.filter((t) => !t.done).sort(byTime);

  const readAloud = () => {
    const text = pending.length
      ? `You have ${pending.length} task${pending.length > 1 ? 's' : ''} left today. ` +
        pending.map((t) => `${t.title}${t.time ? ' at ' + t.time : ''}`).join('. ')
      : 'You have no tasks left today.';
    Speech.stop();
    Speech.speak(text, { language: 'en-MY' });
  };

  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 20 }}
      keyboardShouldPersistTaps="handled"
    >
      <AppText size={22} weight="700" accessibilityRole="header">
        {prettyDate(date)}
      </AppText>
      <AppText color="sub" style={{ marginTop: 4, marginBottom: 16 }}>
        {day.length ? `${done} of ${day.length} done` : 'Nothing planned for today'}
      </AppText>

      <BigButton title="🔊 Read my plan aloud" onPress={readAloud} variant="outline" style={{ marginBottom: 20 }} />

      <TaskList date={date} />
    </ScrollView>
  );
}
