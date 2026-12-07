import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, Switch, TextInput, View } from 'react-native';
import { AppText, BigButton, Card } from '../../components/ui';
import { useProfile, useTheme } from '../../context/ProfileContext';
import { fmtTime, pad } from '../../utils/date';

function Stepper({
  label,
  value,
  onDec,
  onInc,
}: {
  label: string;
  value: number;
  onDec: () => void;
  onInc: () => void;
}) {
  const { colors } = useTheme();
  const btn = {
    width: 72,
    minHeight: 56,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  } as const;
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <AppText color="sub" size={14}>
        {label}
      </AppText>
      <Pressable onPress={onInc} accessibilityRole="button" accessibilityLabel={`Increase ${label}`} style={btn}>
        <AppText color="primary" size={26} weight="700">
          +
        </AppText>
      </Pressable>
      <AppText
        size={44}
        weight="700"
        accessibilityLabel={`${label} ${value}`}
        accessibilityLiveRegion="polite"
        style={{ marginVertical: 6 }}
      >
        {pad(value)}
      </AppText>
      <Pressable onPress={onDec} accessibilityRole="button" accessibilityLabel={`Decrease ${label}`} style={btn}>
        <AppText color="primary" size={26} weight="700">
          −
        </AppText>
      </Pressable>
    </View>
  );
}

export default function AlarmsScreen() {
  const { alarms, addAlarm, toggleAlarm, removeAlarm } = useProfile();
  const { colors } = useTheme();
  const [hour, setHour] = useState(7);
  const [minute, setMinute] = useState(0);
  const [label, setLabel] = useState('');

  const notAllowed = () =>
    Alert.alert(
      'Alarm saved, but not scheduled',
      'Please allow notifications for this app in your phone settings. Then switch the alarm off and on again.'
    );

  const add = async () => {
    const ok = await addAlarm(label.trim(), hour, minute);
    setLabel('');
    if (!ok) notAllowed();
  };

  const toggle = async (id: string) => {
    const ok = await toggleAlarm(id);
    if (!ok) notAllowed();
  };

  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 20 }}
      keyboardShouldPersistTaps="handled"
    >
      <Card style={{ borderColor: colors.warn, borderWidth: 2 }}>
        <AppText color="warn" weight="700">
          ! Please note
        </AppText>
        <AppText size={14} style={{ marginTop: 4 }}>
          These alarms repeat every day and use phone notifications. They may stay silent if your phone is on
          silent or Do Not Disturb. Do not rely on them alone for medicine or anything critical.
        </AppText>
      </Card>

      <AppText size={20} weight="700" accessibilityRole="header" style={{ marginVertical: 8 }}>
        Your alarms
      </AppText>
      {alarms.length === 0 && (
        <AppText color="sub" style={{ marginBottom: 12 }}>
          No alarms yet. Set one below.
        </AppText>
      )}
      {alarms.map((a) => (
        <Card key={a.id} style={{ padding: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <AppText size={34} weight="700">
                {fmtTime(a.hour, a.minute)}
              </AppText>
              <AppText color="sub">{a.label || 'Alarm'} · every day</AppText>
            </View>
            <Switch
              value={a.enabled}
              onValueChange={() => toggle(a.id)}
              accessibilityLabel={`Alarm ${fmtTime(a.hour, a.minute)} ${a.label}`}
              trackColor={{ true: colors.primary, false: colors.border }}
            />
            <Pressable
              onPress={() => removeAlarm(a.id)}
              accessibilityRole="button"
              accessibilityLabel={`Delete alarm ${fmtTime(a.hour, a.minute)}`}
              style={{ minWidth: 56, minHeight: 56, alignItems: 'center', justifyContent: 'center' }}
            >
              <AppText color="bad" size={20}>
                ✕
              </AppText>
            </Pressable>
          </View>
          {a.enabled && !a.notificationId && (
            <AppText color="warn" weight="600" size={14} style={{ marginTop: 6 }}>
              ! Not scheduled. Allow notifications in your phone settings, then switch it off and on.
            </AppText>
          )}
        </Card>
      ))}

      <Card style={{ marginTop: 8 }}>
        <AppText size={18} weight="700" style={{ marginBottom: 10 }}>
          Set a new alarm
        </AppText>
        <View style={{ flexDirection: 'row', marginBottom: 14 }}>
          <Stepper
            label="Hour"
            value={hour}
            onInc={() => setHour((h) => (h + 1) % 24)}
            onDec={() => setHour((h) => (h + 23) % 24)}
          />
          <Stepper
            label="Minute"
            value={minute}
            onInc={() => setMinute((m) => (m + 5) % 60)}
            onDec={() => setMinute((m) => (m + 55) % 60)}
          />
        </View>
        <TextInput
          value={label}
          onChangeText={setLabel}
          placeholder="Label, e.g. Take medicine"
          placeholderTextColor={colors.sub}
          accessibilityLabel="Alarm label"
          style={{
            minHeight: 52,
            borderWidth: 2,
            borderColor: colors.border,
            borderRadius: 12,
            paddingHorizontal: 12,
            fontSize: 17,
            color: colors.text,
            marginBottom: 12,
          }}
        />
        <BigButton title={`Add alarm for ${fmtTime(hour, minute)}`} onPress={add} />
      </Card>
    </ScrollView>
  );
}
