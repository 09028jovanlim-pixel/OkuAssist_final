import React, { useState } from 'react';
import { Alert, View } from 'react-native';
import { AppText, BigButton, Card } from '../../components/ui';
import { FEATURE_LABELS } from '../../services/accessibility';
import { MIN_CONFIRMATIONS, REPORT_DAYS } from '../../services/reportLogic';
import { ReportError, submitReport } from '../../services/reports';
import { Feature, Place } from '../../types';
import { ToggleButton } from './ToggleButton';

const PROBLEMS: { label: string; feature: Feature | null }[] = [
  { label: 'Lift broken', feature: 'workingLift' },
  { label: 'Ramp or step-free entrance blocked', feature: 'ramp' },
  { label: 'Accessible toilet closed or unusable', feature: 'accessibleToilet' },
  { label: 'Accessible parking blocked', feature: 'okuParking' },
  { label: 'Path broken or uneven', feature: 'smoothPath' },
  { label: 'Information is wrong', feature: null },
  { label: 'Other problem', feature: null },
];
const CONFIRMABLE: Feature[] = ['workingLift', 'ramp', 'accessibleToilet', 'okuParking', 'smoothPath'];

/** Lets a visitor report a problem, or confirm that something worked. Reports are saved online. */
export function ReportSheet({ place, onSent }: { place: Place; onSent: () => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const send = async (kind: 'problem' | 'ok', feature: Feature | null, category: string) => {
    if (busy) return;
    setBusy(true);
    try {
      await submitReport({ placeId: place.id, placeName: place.name, feature, kind, category });
      setOpen(false);
      onSent();
      Alert.alert('Thank you', `Your report was saved. Other users will see it for ${REPORT_DAYS} days, without your name.`);
    } catch (e) {
      Alert.alert('Report not sent', e instanceof ReportError ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View>
      <View style={{ flexDirection: 'row', marginTop: 12, marginBottom: 8 }}>
        <ToggleButton
          grow
          label="Report a problem or confirm something"
          selected={open}
          expanded={open}
          onPress={() => setOpen((v) => !v)}
        />
      </View>
      {open && (
        <Card accessibilityLiveRegion="polite">
          <AppText weight="700" accessibilityRole="header">
            What is wrong?
          </AppText>
          {PROBLEMS.map((p) => (
            <BigButton
              key={p.label}
              title={p.label}
              variant="outline"
              disabled={busy}
              onPress={() => send('problem', p.feature, p.label)}
              style={{ marginTop: 8 }}
            />
          ))}
          <AppText weight="700" accessibilityRole="header" style={{ marginTop: 16 }}>
            Was something fine when you visited?
          </AppText>
          {CONFIRMABLE.map((f) => (
            <BigButton
              key={f}
              title={`✓ ${FEATURE_LABELS[f]} was fine`}
              variant="outline"
              disabled={busy}
              onPress={() => send('ok', f, 'Works fine')}
              style={{ marginTop: 8 }}
            />
          ))}
          <AppText color="sub" size={13} style={{ marginTop: 12 }}>
            Only report what you saw yourself. One problem report makes the app ask others to check. It takes{' '}
            {MIN_CONFIRMATIONS} different visitors saying “was fine” before the app treats something as confirmed.
          </AppText>
        </Card>
      )}
    </View>
  );
}
