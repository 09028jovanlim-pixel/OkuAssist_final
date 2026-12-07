import React, { useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppText, BigButton, Card } from '../../components/ui';
import { useProfile, useTheme } from '../../context/ProfileContext';
import {
  FEATURE_LABELS,
  VERDICT_TEXT,
  assessPlace,
  describeAge,
  describeNeed,
  describeSource,
} from '../../services/accessibility';
import { PlaceReports, REPORT_DAYS } from '../../services/reportLogic';
import { getPlace } from '../../services/placeStore';
import { Feature, Place } from '../../types';
import { ReportSheet } from './ReportSheet';
import { SpeechControls } from './SpeechControls';
import { openDirections, openLink, shareLocation, verdictColor, whatsAppUrl } from './helpers';
import { usePlaceReports } from './hooks';
import { NavStack } from './navTypes';

export default function DetailScreen({ route, navigation }: NativeStackScreenProps<NavStack, 'Detail'>) {
  const { profile } = useProfile();
  const { colors } = useTheme();
  const place: Place | undefined = getPlace(route.params.placeId);
  const ids = useMemo(() => (place ? [place.id] : []), [place]);
  const { reports, reload } = usePlaceReports(ids);
  if (!place) return null;

  const placeReports = reports[place.id];
  const a = assessPlace(place, profile.needs, new Date(), placeReports);
  const v = VERDICT_TEXT[a.verdict];

  const phone = place.phone;
  const toConfirm = Array.from(new Set([...a.missing, ...a.unknown, ...a.stale, ...a.reported]));
  const question =
    `Hello, I am an OKU visitor planning to visit ${place.name}. ` +
    (toConfirm.length
      ? `Can you confirm these are available and working: ${toConfirm.map((f) => FEATURE_LABELS[f]).join(', ')}?`
      : 'Can you tell me about your accessible facilities?');

  const featureReports = (placeReports?.features ?? {}) as PlaceReports['features'];
  const reportCounts = (Object.keys(featureReports) as Feature[])
    .map((f) => ({ f, r: featureReports[f]! }))
    .filter(({ r }) => r.problems > 0 || r.oks > 0);

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={{ padding: 20 }}>
      <AppText size={24} weight="700" accessibilityRole="header">
        {place.name}
      </AppText>
      <AppText color="sub" style={{ marginBottom: 12 }}>
        {[place.category, place.area].filter(Boolean).join(' · ')}
      </AppText>

      <Card style={{ borderColor: colors[verdictColor(a.verdict)], borderWidth: 3 }}>
        <AppText color={verdictColor(a.verdict)} size={20} weight="700">
          {v.icon} {v.label}
        </AppText>
        {a.verdict === 'check' && (
          <AppText size={14} style={{ marginTop: 6 }}>
            Some information is missing, old or reported as a problem. Please call the venue to confirm before
            travelling.
          </AppText>
        )}
        {a.verdict === 'check' && (
          <View style={{ marginTop: 10 }}>
            {phone ? (
              <BigButton title="📞 Call venue" onPress={() => openLink(`tel:${phone.replace(/[^\d+]/g, '')}`)} />
            ) : (
              <AppText color="sub" size={13}>
                No phone number is saved for this place. WhatsApp will ask you to choose a contact.
              </AppText>
            )}
            <BigButton
              title="WhatsApp the OKU question"
              variant="outline"
              onPress={() => openLink(whatsAppUrl(question, phone))}
              style={{ marginTop: 8 }}
              hint="Opens WhatsApp with a message already written"
            />
          </View>
        )}
      </Card>

      <AppText size={20} weight="700" accessibilityRole="header" style={{ marginVertical: 8 }}>
        Your needs at this place
      </AppText>
      {profile.needs.length === 0 && <AppText color="sub">You have not chosen any needs yet.</AppText>}
      {profile.needs.map((f) => {
        const info = place.features[f];
        const st = describeNeed(a, f);
        return (
          <Card key={f} style={{ padding: 12 }} accessible accessibilityLabel={`${FEATURE_LABELS[f]}: ${st.long}`}>
            <AppText weight="600">{FEATURE_LABELS[f]}</AppText>
            <AppText color={st.tone} weight="700">
              {st.sym} {st.long}
            </AppText>
            {info ? (
              <AppText color="sub" size={13}>
                {describeSource(info.source)} · {describeAge(info.verifiedOn)}
              </AppText>
            ) : (
              <AppText color="sub" size={13}>
                No information about this yet
              </AppText>
            )}
            {!!info?.note && (
              <AppText size={13} style={{ marginTop: 2 }}>
                {info.note}
              </AppText>
            )}
          </Card>
        );
      })}

      {(reportCounts.length > 0 || (placeReports?.general ?? 0) > 0) && (
        <Card style={{ padding: 12 }}>
          <AppText weight="700">Visitor reports (last {REPORT_DAYS} days)</AppText>
          {reportCounts.map(({ f, r }) => (
            <AppText key={f} size={14}>
              {FEATURE_LABELS[f]}: {r.problems} reported a problem, {r.oks} said it was fine
            </AppText>
          ))}
          {(placeReports?.general ?? 0) > 0 && (
            <AppText size={14}>
              {placeReports!.general} other problem report{placeReports!.general === 1 ? '' : 's'} (for example wrong
              information)
            </AppText>
          )}
        </Card>
      )}

      {!!place.info && (
        <Card style={{ padding: 12 }}>
          <AppText weight="700">Note from a map volunteer</AppText>
          <AppText size={14}>{place.info}</AppText>
          <AppText color="sub" size={13}>
            Written on OpenStreetMap. Not checked by us.
          </AppText>
        </Card>
      )}

      <AppText size={20} weight="700" accessibilityRole="header" style={{ marginTop: 12, marginBottom: 8 }}>
        Directions
      </AppText>
      <BigButton
        title="Plan my route"
        onPress={() => navigation.navigate('Route', { placeId: place.id })}
        style={{ marginBottom: 12 }}
        hint="Draws a route on the map using your route settings"
      />
      {place.route.length > 0 && (
        <>
          <AppText color="sub" size={13} style={{ marginBottom: 8 }}>
            Written directions below are from our demo data.
          </AppText>
          {place.route.map((s, i) => (
            <Card key={i} style={{ padding: 12 }}>
              <AppText>
                {i + 1}. {s.text}
              </AppText>
              {!!s.warning && (
                <View style={{ marginTop: 6 }}>
                  <AppText color="warn" weight="700">
                    ⚠ {s.warning}
                  </AppText>
                </View>
              )}
            </Card>
          ))}
          <SpeechControls
            title="🔊 Read directions aloud"
            intro={`Directions to ${place.name}.`}
            steps={place.route.map((s) => (s.warning ? `${s.text} Warning: ${s.warning}` : s.text))}
          />
        </>
      )}
      <BigButton
        title="Open in Google Maps"
        onPress={() => openDirections(place)}
        variant="outline"
        style={{ marginTop: 12 }}
      />
      {!!place.osmUrl && (
        <BigButton
          title="View on OpenStreetMap"
          onPress={() => openLink(place.osmUrl!)}
          variant="outline"
          style={{ marginTop: 12 }}
          hint="Opens the map page, where volunteers can correct the information"
        />
      )}

      <ReportSheet place={place} onSent={() => reload(true)} />

      <Card style={{ borderColor: colors.bad, borderWidth: 3, marginTop: 20 }}>
        <AppText size={20} weight="700" accessibilityRole="header" style={{ marginBottom: 8 }}>
          Emergency
        </AppText>
        <BigButton title="Call 999" onPress={() => openLink('tel:999')} />
        <BigButton
          title="Share my location on WhatsApp"
          variant="outline"
          onPress={shareLocation}
          style={{ marginTop: 8 }}
          hint="Writes a help message with your location. You choose who gets it."
        />
      </Card>
    </ScrollView>
  );
}
