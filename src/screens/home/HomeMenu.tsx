import React from 'react';
import { Platform, Pressable, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppText } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useProfile, useTheme } from '../../context/ProfileContext';
import { byTime, fmtTime, prettyDate, toDateStr, todayStr } from '../../utils/date';
import type { HomeStack } from './types';

// Look of this page. High-contrast mode ignores these and uses the strong colours from theme.ts.
const SERIF = Platform.select({ ios: 'Georgia', default: 'serif' });
const SKY = '#D9ECFA'; // page background (light blue)
const CARD = '#F7FBFF'; // card background
const INK = '#1E3A8A'; // deep blue for outlines and icons

type Route = Exclude<keyof HomeStack, 'Menu' | 'Profile'>;
type IconName = React.ComponentProps<typeof Ionicons>['name'];

function greeting(): string {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

/** Dates (YYYY-MM-DD) of the current week, Monday first. */
function thisWeek(): string[] {
  const d = new Date();
  const offset = (d.getDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) =>
    toDateStr(new Date(d.getFullYear(), d.getMonth(), d.getDate() - offset + i))
  );
}

const INITIALS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function Tile({
  title,
  sub,
  icon,
  tint,
  onPress,
}: {
  title: string;
  sub: string;
  icon: IconName;
  tint: string;
  onPress: () => void;
}) {
  const { colors, scale, highContrast } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${sub}`}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 160,
        padding: 16,
        borderRadius: 22,
        borderWidth: 2,
        borderColor: highContrast ? colors.border : INK,
        backgroundColor: highContrast ? colors.card : CARD,
        justifyContent: 'space-between',
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <View
        style={{
          width: 64,
          height: 64,
          borderRadius: 32,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: highContrast ? colors.card : tint,
          borderWidth: highContrast ? 2 : 0,
          borderColor: colors.border,
        }}
      >
        <Ionicons name={icon} size={34 * Math.min(scale, 1.25)} color={highContrast ? colors.primary : INK} />
      </View>
      <View>
        <AppText size={20} weight="700" style={{ fontFamily: SERIF }}>
          {title}
        </AppText>
        <AppText color="sub" size={14}>
          {sub}
        </AppText>
      </View>
    </Pressable>
  );
}

export default function HomeMenu({ navigation }: NativeStackScreenProps<HomeStack, 'Menu'>) {
  const { user } = useAuth();
  const { profile, tasks, alarms } = useProfile();
  const { colors, scale, highContrast } = useTheme();

  const name = profile.name || user?.displayName || '';
  const today = todayStr();
  const week = thisWeek();

  const todayTasks = tasks.filter((t) => t.date === today);
  const pending = todayTasks.filter((t) => !t.done).sort(byTime);
  const now = new Date();
  const nowStr = fmtTime(now.getHours(), now.getMinutes());
  const nextTask = pending.find((t) => t.time && t.time >= nowStr) ?? pending[0];

  const activeAlarms = alarms.filter((a) => a.enabled);
  const nextAlarm =
    activeAlarms.find((a) => fmtTime(a.hour, a.minute) >= nowStr) ?? activeAlarms[0];

  const counts: Record<string, number> = {};
  tasks.forEach((t) => {
    counts[t.date] = (counts[t.date] ?? 0) + 1;
  });

  const bg = highContrast ? colors.bg : SKY;
  const cardBg = highContrast ? colors.card : CARD;
  const outline = highContrast ? colors.border : INK;
  const heading = { fontFamily: SERIF } as const;

  const card = {
    backgroundColor: cardBg,
    borderWidth: 2,
    borderColor: outline,
    borderRadius: 22,
    padding: 16,
  } as const;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: bg }} edges={['top']}>
      {/* Soft decorative circles, hidden from screen readers */}
      {!highContrast && (
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
        >
          <View
            style={{
              position: 'absolute',
              top: -70,
              right: -60,
              width: 220,
              height: 220,
              borderRadius: 110,
              backgroundColor: 'rgba(255,255,255,0.55)',
            }}
          />
          <View
            style={{
              position: 'absolute',
              top: 260,
              left: -70,
              width: 150,
              height: 150,
              borderRadius: 75,
              backgroundColor: 'rgba(255,255,255,0.35)',
            }}
          />
        </View>
      )}

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 32 }}>
        {/* Header */}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 20 }}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <AppText color="sub">{greeting()},</AppText>
            <AppText size={32} weight="700" accessibilityRole="header" style={heading}>
              {name || 'Welcome'}
            </AppText>
            <AppText color="sub" size={14}>
              {prettyDate(today)}
            </AppText>
          </View>
          <Pressable
            onPress={() => navigation.navigate('Profile')}
            accessibilityRole="button"
            accessibilityLabel="My profile"
            style={{
              width: 60,
              height: 60,
              borderRadius: 30,
              backgroundColor: colors.primary,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <AppText size={24} weight="700" style={{ color: colors.onPrimary, fontFamily: SERIF }}>
              {(name || '?').charAt(0).toUpperCase()}
            </AppText>
          </Pressable>
        </View>

        {/* This week */}
        <AppText size={22} weight="700" accessibilityRole="header" style={[heading, { marginBottom: 10 }]}>
          This week
        </AppText>
        <View style={[card, { paddingHorizontal: 6, paddingVertical: 10, marginBottom: 20 }]}>
          <View style={{ flexDirection: 'row' }}>
            {week.map((date, i) => {
              const isToday = date === today;
              const n = counts[date] ?? 0;
              return (
                <Pressable
                  key={date}
                  onPress={() => navigation.navigate('Calendar')}
                  accessibilityRole="button"
                  accessibilityLabel={`${prettyDate(date)}, ${n} task${n === 1 ? '' : 's'}${isToday ? ', today' : ''}. Opens calendar.`}
                  style={{
                    flex: 1,
                    minHeight: 76,
                    marginHorizontal: 2,
                    borderRadius: 16,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: isToday ? colors.primary : 'transparent',
                  }}
                >
                  <AppText
                    size={13}
                    weight="600"
                    style={{ color: isToday ? colors.onPrimary : colors.sub }}
                  >
                    {INITIALS[i]}
                  </AppText>
                  <AppText
                    size={20}
                    weight="700"
                    style={{ color: isToday ? colors.onPrimary : colors.text, fontFamily: SERIF }}
                  >
                    {Number(date.slice(8))}
                  </AppText>
                  <AppText
                    size={12}
                    weight="700"
                    style={{ color: isToday ? colors.onPrimary : colors.primary }}
                  >
                    {n > 0 ? `●${n > 1 ? n : ''}` : ' '}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
          <AppText color="sub" size={12} style={{ textAlign: 'center', marginTop: 6 }}>
            ● means the day has tasks
          </AppText>
        </View>

        {/* Up next */}
        <View style={[card, { flexDirection: 'row', alignItems: 'center', marginBottom: 20 }]}>
          <View style={{ flex: 1, paddingRight: 8 }}>
            <AppText color="sub" size={14} weight="600">
              Up next
            </AppText>
            {nextTask ? (
              <>
                <AppText size={22} weight="700" style={[heading, { marginTop: 2 }]}>
                  {nextTask.title}
                </AppText>
                {!!nextTask.time && (
                  <AppText color="sub" style={{ marginTop: 2 }}>
                    at {nextTask.time}
                  </AppText>
                )}
              </>
            ) : (
              <AppText size={22} weight="700" style={[heading, { marginTop: 2 }]}>
                {todayTasks.length ? 'All done for today!' : 'Nothing planned yet'}
              </AppText>
            )}
            {nextAlarm && (
              <AppText color="sub" size={14} style={{ marginTop: 4 }}>
                ⏰ Next alarm {fmtTime(nextAlarm.hour, nextAlarm.minute)}
                {nextAlarm.label ? ` · ${nextAlarm.label}` : ''}
              </AppText>
            )}
            <Pressable
              onPress={() => navigation.navigate('Today')}
              accessibilityRole="button"
              accessibilityLabel={nextTask || todayTasks.length ? "Open today's tasks" : 'Add a task for today'}
              style={{
                alignSelf: 'flex-start',
                minHeight: 52,
                paddingHorizontal: 20,
                borderRadius: 26,
                backgroundColor: colors.primary,
                justifyContent: 'center',
                marginTop: 12,
              }}
            >
              <AppText weight="700" style={{ color: colors.onPrimary }}>
                {nextTask || todayTasks.length ? "Open today's tasks →" : 'Add a task →'}
              </AppText>
            </Pressable>
          </View>
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={{
              width: 76,
              height: 76,
              borderRadius: 38,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: highContrast ? colors.card : '#BFDBFE',
              borderWidth: highContrast ? 2 : 0,
              borderColor: colors.border,
            }}
          >
            <Ionicons name="sunny" size={40 * Math.min(scale, 1.25)} color={highContrast ? colors.primary : INK} />
          </View>
        </View>

        {/* Your day: the four sections */}
        <AppText size={22} weight="700" accessibilityRole="header" style={[heading, { marginBottom: 10 }]}>
          Your day
        </AppText>
        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
          <Tile
            title="Today's tasks"
            sub={pending.length ? `${pending.length} left today` : 'Nothing left'}
            icon="checkbox"
            tint="#BFDBFE"
            onPress={() => navigation.navigate('Today')}
          />
          <Tile
            title="Alarms"
            sub={activeAlarms.length ? `${activeAlarms.length} on` : 'None set'}
            icon="alarm"
            tint="#FDE68A"
            onPress={() => navigation.navigate('Alarms')}
          />
        </View>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Tile
            title="Calendar"
            sub="Plan ahead"
            icon="calendar"
            tint="#BBF7D0"
            onPress={() => navigation.navigate('Calendar')}
          />
          <Tile
            title="Community"
            sub="Tips and questions"
            icon="people"
            tint="#FBCFE8"
            onPress={() => navigation.navigate('Community')}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
