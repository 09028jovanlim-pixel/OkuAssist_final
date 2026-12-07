import React, { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { AppText, BigButton, Card } from './ui';
import { useProfile, useTheme } from '../context/ProfileContext';
import { byTime, normalizeTime } from '../utils/date';

/** Tasks for one date, plus a form to add more. Used by Today and Calendar. */
export default function TaskList({ date }: { date: string }) {
  const { tasks, addTask, toggleTask, removeTask } = useProfile();
  const { colors } = useTheme();
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('');
  const [error, setError] = useState('');

  const day = tasks.filter((t) => t.date === date).sort(byTime);

  const submit = () => {
    const t = normalizeTime(time);
    if (t === null) {
      setError('Enter the time like 09:30, or leave it empty.');
      return;
    }
    if (!title.trim()) return;
    setError('');
    addTask(title.trim(), t, date);
    setTitle('');
    setTime('');
  };

  const input = {
    minHeight: 52,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 17,
    color: colors.text,
  } as const;

  return (
    <View>
      {day.length === 0 && (
        <AppText color="sub" style={{ marginBottom: 12 }}>
          No tasks for this day yet.
        </AppText>
      )}

      {day.map((t) => (
        <Card key={t.id} style={{ flexDirection: 'row', alignItems: 'center', padding: 8 }}>
          <Pressable
            onPress={() => toggleTask(t.id)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: t.done }}
            accessibilityLabel={`${t.title}${t.time ? ' at ' + t.time : ''}`}
            style={{ flex: 1, minHeight: 56, flexDirection: 'row', alignItems: 'center' }}
          >
            <AppText size={26} style={{ width: 40 }}>
              {t.done ? '☑' : '☐'}
            </AppText>
            <View style={{ flex: 1 }}>
              <AppText weight="600" style={{ textDecorationLine: t.done ? 'line-through' : 'none' }}>
                {t.title}
              </AppText>
              {!!t.time && (
                <AppText color="sub" size={14}>
                  {t.time}
                </AppText>
              )}
            </View>
          </Pressable>
          <Pressable
            onPress={() => removeTask(t.id)}
            accessibilityRole="button"
            accessibilityLabel={`Delete ${t.title}`}
            style={{ minWidth: 56, minHeight: 56, alignItems: 'center', justifyContent: 'center' }}
          >
            <AppText color="bad" size={20}>
              ✕
            </AppText>
          </Pressable>
        </Card>
      ))}

      <Card style={{ marginTop: 8 }}>
        <AppText weight="600" style={{ marginBottom: 8 }}>
          Add a task
        </AppText>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="e.g. Clinic appointment"
          placeholderTextColor={colors.sub}
          accessibilityLabel="Task title"
          style={[input, { marginBottom: 8 }]}
        />
        <TextInput
          value={time}
          onChangeText={(v) => {
            setTime(v);
            setError('');
          }}
          placeholder="Time, e.g. 09:30 (optional)"
          placeholderTextColor={colors.sub}
          keyboardType="numbers-and-punctuation"
          accessibilityLabel="Task time, optional"
          style={[input, { marginBottom: 8 }]}
        />
        {!!error && (
          <AppText color="bad" size={14} accessibilityLiveRegion="polite" style={{ marginBottom: 8 }}>
            ✕ {error}
          </AppText>
        )}
        <BigButton title="Add task" onPress={submit} disabled={!title.trim()} />
      </Card>
    </View>
  );
}
