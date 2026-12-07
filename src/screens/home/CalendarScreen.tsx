import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { AppText } from '../../components/ui';
import TaskList from '../../components/TaskList';
import { useProfile, useTheme } from '../../context/ProfileContext';
import { MONTHS, WEEKDAYS, monthGrid, prettyDate, todayStr } from '../../utils/date';

export default function CalendarScreen() {
  const { tasks } = useProfile();
  const { colors } = useTheme();
  const today = todayStr();

  const [cursor, setCursor] = useState(() => {
    const n = new Date();
    return { y: n.getFullYear(), m: n.getMonth() };
  });
  const [selected, setSelected] = useState(today);

  const cells = useMemo(() => monthGrid(cursor.y, cursor.m), [cursor]);
  const weeks: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    tasks.forEach((t) => {
      c[t.date] = (c[t.date] ?? 0) + 1;
    });
    return c;
  }, [tasks]);

  const move = (delta: number) =>
    setCursor((c) => {
      const d = new Date(c.y, c.m + delta, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });

  const NavBtn = ({ label, text, onPress }: { label: string; text: string; onPress: () => void }) => (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{
        width: 64,
        minHeight: 56,
        borderRadius: 14,
        borderWidth: 2,
        borderColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <AppText color="primary" size={26} weight="700">
        {text}
      </AppText>
    </Pressable>
  );

  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 20 }}
      keyboardShouldPersistTaps="handled"
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
        <NavBtn label="Previous month" text="‹" onPress={() => move(-1)} />
        <AppText size={20} weight="700" accessibilityRole="header" style={{ flex: 1, textAlign: 'center' }}>
          {MONTHS[cursor.m]} {cursor.y}
        </AppText>
        <NavBtn label="Next month" text="›" onPress={() => move(1)} />
      </View>

      <View style={{ flexDirection: 'row', marginBottom: 4 }} accessibilityElementsHidden>
        {WEEKDAYS.map((d) => (
          <View key={d} style={{ flex: 1, alignItems: 'center' }}>
            <AppText color="sub" size={13} weight="600">
              {d}
            </AppText>
          </View>
        ))}
      </View>

      {weeks.map((week, wi) => (
        <View key={wi} style={{ flexDirection: 'row' }}>
          {week.map((date, di) => {
            if (!date) return <View key={di} style={{ flex: 1, margin: 2 }} />;
            const isSel = date === selected;
            const n = counts[date] ?? 0;
            return (
              <Pressable
                key={di}
                onPress={() => setSelected(date)}
                accessibilityRole="button"
                accessibilityState={{ selected: isSel }}
                accessibilityLabel={`${prettyDate(date)}, ${n} task${n === 1 ? '' : 's'}${date === today ? ', today' : ''}`}
                style={{
                  flex: 1,
                  minHeight: 54,
                  margin: 2,
                  borderRadius: 10,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: date === today ? 3 : 1,
                  borderColor: date === today ? colors.primary : colors.border,
                  backgroundColor: isSel ? colors.primary : colors.card,
                }}
              >
                <AppText weight="600" style={{ color: isSel ? colors.onPrimary : colors.text }}>
                  {Number(date.slice(8))}
                </AppText>
                <AppText size={12} weight="700" style={{ color: isSel ? colors.onPrimary : colors.primary }}>
                  {n > 0 ? `●${n > 1 ? n : ''}` : ' '}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      ))}

      <AppText color="sub" size={13} style={{ marginTop: 6, marginBottom: 16 }}>
        ● means the day has tasks. The ring marks today.
      </AppText>

      <AppText size={20} weight="700" accessibilityRole="header" style={{ marginBottom: 10 }}>
        {prettyDate(selected)}
      </AppText>
      <TaskList date={selected} />
    </ScrollView>
  );
}
