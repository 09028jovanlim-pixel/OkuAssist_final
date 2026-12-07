import React from 'react';
import { View } from 'react-native';
import { AppText, Card } from '../../components/ui';
import { useTheme } from '../../context/ProfileContext';
import { VERDICT_TEXT } from '../../services/accessibility';
import { VERDICTS } from './helpers';

export function Legend() {
  const { colors } = useTheme();
  const Dot = ({ color, text }: { color: string; text: string }) => (
    <View
      style={{
        width: 26,
        height: 26,
        borderRadius: 13,
        backgroundColor: color,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 10,
      }}
    >
      <AppText size={14} weight="700" style={{ color: '#FFFFFF' }}>
        {text}
      </AppText>
    </View>
  );
  const line = (style: object) => (
    <View style={[{ width: 40, height: 0, marginRight: 10, borderTopWidth: 4 }, style]} />
  );
  return (
    <Card accessible={false}>
      <AppText size={18} weight="700" accessibilityRole="header" style={{ marginBottom: 8 }}>
        Key
      </AppText>
      <AppText weight="600" style={{ marginBottom: 6 }}>
        Pins (match with the needs you chose)
      </AppText>
      {VERDICTS.map((v) => (
        <View key={v} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
          <Dot color={colors[v === 'suitable' ? 'ok' : v === 'check' ? 'warn' : 'bad']} text={VERDICT_TEXT[v].icon} />
          <AppText style={{ flex: 1 }}>{VERDICT_TEXT[v].label}</AppText>
        </View>
      ))}
      <AppText color="sub" size={13} style={{ marginBottom: 10 }}>
        “Needs checking” means some information is missing, unverified, older than 6 months, or a visitor recently
        reported a problem. Most places from OpenStreetMap show “!” because mappers rarely write down a check date.
        Call the place to confirm.
      </AppText>
      <AppText weight="600" style={{ marginBottom: 6 }}>
        Where facts come from
      </AppText>
      <AppText size={14} style={{ marginBottom: 10 }}>
        OpenStreetMap = volunteer-made map. Official = checked by the venue or authority. Community = reports from
        users. A lift can exist on the map and still be broken, so “lift working” stays unknown until a visitor
        confirms it.
      </AppText>
      <AppText weight="600" style={{ marginBottom: 6 }}>
        Route line
      </AppText>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
        {line({ borderColor: colors.primary })}
        <AppText style={{ flex: 1 }}>Within your slope limit</AppText>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
        {line({ borderColor: colors.bad, borderStyle: 'dashed' })}
        <AppText style={{ flex: 1 }}>Steeper than your limit</AppText>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
        {line({ borderColor: colors.sub, borderStyle: 'dotted' })}
        <AppText style={{ flex: 1 }}>No slope information, or not on a mapped path</AppText>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Dot color={colors.primary} text="R" />
        <AppText style={{ flex: 1 }}>Rest point reminder (benches not known)</AppText>
      </View>
    </Card>
  );
}
