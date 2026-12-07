import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, ScrollView, View } from 'react-native';
import { Camera, GeoJSONSource, Layer, Map as MapView, Marker, UserLocation } from '@maplibre/maplibre-react-native';
import type { LineLayerStyle } from '@maplibre/maplibre-react-native';
import * as Location from 'expo-location';
import * as Speech from 'expo-speech';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppText, BigButton, Card } from '../../components/ui';
import { useProfile, useTheme } from '../../context/ProfileContext';
import { VERDICT_TEXT, assessPlace } from '../../services/accessibility';
import { getPlace } from '../../services/placeStore';
import { RouteFetchError, RouteResult, fetchRoute } from '../../services/routing';
import { describePrefs, formatDistance, formatDuration } from '../../utils/routePrefs';
import { SpeechControls } from './SpeechControls';
import { OSM_MAP_STYLE, PLACE_ZOOM, USER_ZOOM, openDirections } from './helpers';
import { usePlaceReports } from './hooks';
import { Coords, NavStack } from './navTypes';

/** One colored/dashed line on the map (MapLibre draws lines as a ShapeSource + LineLayer). */
function RouteLine({
  id,
  coords,
  color,
  width,
  dash,
  cap,
}: {
  id: string;
  coords: Coords[];
  color: string;
  width: number;
  dash?: number[];
  cap?: 'butt' | 'round';
}) {
  const style: LineLayerStyle = { lineColor: color, lineWidth: width };
  if (dash) style.lineDasharray = dash;
  if (cap) style.lineCap = cap;
  return (
    <GeoJSONSource
      id={id}
      data={{
        type: 'Feature',
        properties: {},
        geometry: { type: 'LineString', coordinates: coords.map((c) => [c.longitude, c.latitude]) },
      }}
    >
      <Layer id={`${id}-line`} type="line" style={style} />
    </GeoJSONSource>
  );
}

const LEVEL_COLOR = { ok: 'primary', steep: 'bad', unknown: 'sub' } as const;
/** Show a dotted "not on a mapped path" line when the route starts or ends further than this from the real start or end. */
const CONNECTOR_MIN_M = 40;

export default function RouteScreen({ route, navigation }: NativeStackScreenProps<NavStack, 'Route'>) {
  const { profile } = useProfile();
  const { colors } = useTheme();
  const place = getPlace(route.params.placeId);
  const ids = useMemo(() => (place ? [place.id] : []), [place]);
  const { reports } = usePlaceReports(ids);
  const cameraRef = useRef<React.ElementRef<typeof Camera>>(null);
  const [state, setState] = useState<'loading' | 'done' | 'error'>('loading');
  const [result, setResult] = useState<RouteResult | null>(null);
  const [error, setError] = useState('');
  const [origin, setOrigin] = useState<Coords | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [needOrigin, setNeedOrigin] = useState(false);
  const [manualOrigin, setManualOrigin] = useState<Coords | null>(null);
  const [draftOrigin, setDraftOrigin] = useState<Coords | null>(null);
  const prefs = profile.routePrefs;

  useEffect(() => {
    if (!place) return;
    let cancelled = false;
    (async () => {
      setState('loading');
      setResult(null);
      Speech.stop();
      try {
        let here = manualOrigin;
        if (!here) {
          setOrigin(null);
          try {
            const perm = await Location.requestForegroundPermissionsAsync();
            if (perm.status === 'granted') {
              const pos = await Location.getCurrentPositionAsync({});
              here = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
            }
          } catch {
            // GPS unavailable: fall through to the manual picker
          }
        }
        if (cancelled) return;
        if (!here) {
          setNeedOrigin(true);
          setError('Your location is not available. Choose a start point on the map instead.');
          setState('error');
          return;
        }
        setOrigin(here);
        const r = await fetchRoute(here, { latitude: place.lat, longitude: place.lng }, prefs);
        if (cancelled) return;
        setResult(r);
        setState('done');
      } catch (e) {
        if (cancelled) return;
        setError(e instanceof RouteFetchError ? e.message : 'Could not make a route.');
        setState('error');
      }
    })();
    return () => {
      cancelled = true;
      Speech.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place?.id, attempt, manualOrigin, JSON.stringify(prefs)]);

  useEffect(() => {
    if (state !== 'done' || !result) return;
    const pts = result.pieces.flatMap((p) => p.coordinates);
    if (origin) pts.push(origin);
    if (pts.length) {
      const lngs = pts.map((p) => p.longitude);
      const lats = pts.map((p) => p.latitude);
      cameraRef.current?.fitBounds(
        [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)],
        { padding: { top: 50, right: 50, bottom: 50, left: 50 }, duration: 500 }
      );
    }
  }, [state, result, origin]);

  if (!place) return null;
  const a = assessPlace(place, profile.needs, new Date(), reports[place.id]);

  const openPicker = () => {
    setDraftOrigin(manualOrigin);
    setNeedOrigin(true);
  };
  const useDraftOrigin = () => {
    if (!draftOrigin) return;
    setNeedOrigin(false);
    setManualOrigin(draftOrigin);
  };
  const retryWithGps = () => {
    setManualOrigin(null);
    setAttempt((n) => n + 1);
  };

  const destination = { latitude: place.lat, longitude: place.lng };
  const fallbackLine = origin ? [origin, destination] : [];

  // Dotted lines for the parts of the way that are NOT on a mapped path
  const firstPoint = result?.pieces[0]?.coordinates[0];
  const lastPiece = result?.pieces[result.pieces.length - 1];
  const lastPoint = lastPiece?.coordinates[lastPiece.coordinates.length - 1];
  const startConnector =
    state === 'done' && origin && firstPoint && (result?.start_gap_m ?? 0) > CONNECTOR_MIN_M ? [origin, firstPoint] : null;
  const endConnector =
    state === 'done' && lastPoint && (result?.end_gap_m ?? 0) > CONNECTOR_MIN_M ? [lastPoint, destination] : null;

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={{ padding: 20 }}>
      <BigButton
        title="← Back to map"
        variant="outline"
        onPress={() => navigation.popToTop()}
        style={{ marginBottom: 12 }}
        hint="Return to the places screen"
      />

      <AppText size={22} weight="700" accessibilityRole="header">
        Route to {place.name}
      </AppText>
      <AppText color="sub" size={13} style={{ marginBottom: 10 }}>
        {describePrefs(prefs)}
      </AppText>

      {a.verdict !== 'suitable' && (
        <Card style={{ borderColor: colors[a.verdict === 'check' ? 'warn' : 'bad'], borderWidth: 3 }}>
          <AppText weight="700" color={a.verdict === 'check' ? 'warn' : 'bad'}>
            {VERDICT_TEXT[a.verdict].icon} {VERDICT_TEXT[a.verdict].label}
          </AppText>
          <AppText size={14}>This route only shows the way there. It does not make the place suitable.</AppText>
        </Card>
      )}

      {state === 'done' && !!result?.fallback_note && (
        <Card style={{ borderColor: colors.bad, borderWidth: 3 }} accessibilityLiveRegion="polite">
          <AppText weight="700" color="bad">
            ✕ Not a step-free route
          </AppText>
          <AppText style={{ marginTop: 4 }}>{result.fallback_note}</AppText>
        </Card>
      )}

      <View
        style={{ height: 300, borderRadius: 16, overflow: 'hidden', marginBottom: 12 }}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <MapView style={{ flex: 1 }} mapStyle={OSM_MAP_STYLE}>
          <Camera ref={cameraRef} initialViewState={{ center: [destination.longitude, destination.latitude], zoom: USER_ZOOM }} />
          <UserLocation />
          <Marker id="destination" lngLat={[destination.longitude, destination.latitude]} anchor="center">
            <View
              style={{
                width: 34,
                height: 34,
                borderRadius: 17,
                backgroundColor: colors.bad,
                borderWidth: 3,
                borderColor: '#FFFFFF',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AppText weight="700" style={{ color: '#FFFFFF' }}>D</AppText>
            </View>
          </Marker>
          {manualOrigin && (
            <Marker id="start" lngLat={[manualOrigin.longitude, manualOrigin.latitude]} anchor="center">
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  backgroundColor: colors.ok,
                  borderWidth: 3,
                  borderColor: '#FFFFFF',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <AppText weight="700" style={{ color: '#FFFFFF' }}>S</AppText>
              </View>
            </Marker>
          )}
          {state === 'done' &&
            result?.pieces.map((piece, i) => (
              <RouteLine
                key={i}
                id={`piece-${i}`}
                coords={piece.coordinates}
                color={colors[LEVEL_COLOR[piece.level]]}
                width={piece.level === 'ok' ? 6 : 7}
                dash={piece.level === 'steep' ? [14, 8] : piece.level === 'unknown' ? [2, 10] : undefined}
                cap={piece.level === 'unknown' ? 'round' : 'butt'}
              />
            ))}
          {startConnector && (
            <RouteLine id="start-connector" coords={startConnector} color={colors.sub} width={4} dash={[2, 10]} />
          )}
          {endConnector && (
            <RouteLine id="end-connector" coords={endConnector} color={colors.sub} width={4} dash={[2, 10]} />
          )}
          {state === 'done' &&
            result?.rest_points.map((r) => (
              <Marker key={r.at_m} id={`rest-${r.at_m}`} lngLat={[r.longitude, r.latitude]} anchor="center">
                <View
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 15,
                    backgroundColor: colors.primary,
                    borderWidth: 2,
                    borderColor: '#FFFFFF',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <AppText size={14} weight="700" style={{ color: colors.onPrimary }}>
                    R
                  </AppText>
                </View>
              </Marker>
            ))}
          {state === 'error' && fallbackLine.length > 0 && (
            <RouteLine id="fallback" coords={fallbackLine} color={colors.sub} width={4} dash={[2, 10]} />
          )}
        </MapView>
      </View>

      {state === 'loading' && (
        <Card accessibilityLiveRegion="polite">
          <AppText weight="700">Finding a route…</AppText>
          <AppText color="sub" size={14}>
            This can take up to a minute if the server was asleep.
          </AppText>
        </Card>
      )}

      {state === 'error' && (
        <Card style={{ borderColor: colors.bad, borderWidth: 3 }} accessibilityLiveRegion="polite">
          <AppText weight="700" color="bad">
            ✕ No route available
          </AppText>
          <AppText style={{ marginTop: 4 }}>{error}</AppText>
          <AppText size={14} style={{ marginTop: 8 }}>
            The dotted grey line is only a straight line to the place. It is NOT a safe path.
            {place.route.length > 0 ? ' Use the written directions below from our demo data, and ' : ' '}
            Check the way before you go.
          </AppText>
          <BigButton title="Try again with my location" onPress={retryWithGps} style={{ marginTop: 10 }} />
          <BigButton title="Choose start point on map" variant="outline" onPress={openPicker} style={{ marginTop: 8 }} />
        </Card>
      )}

      {state === 'done' && result && (
        <>
          <Card>
            <AppText size={20} weight="700">
              {formatDistance(result.distance_m)} · about {formatDuration(result.duration_s)}
            </AppText>
            <AppText color="sub" size={14} style={{ marginTop: 4 }}>
              {result.profile === 'wheelchair' ? 'Wheelchair route (step-free)' : 'Walking route (steps may be included)'}
              {result.max_slope_label ? ` · steepest part ${result.max_slope_label}` : ''}
              {result.ascent_m !== null ? ` · up ${Math.round(result.ascent_m)} m` : ''}
              {result.descent_m !== null ? ` · down ${Math.round(result.descent_m)} m` : ''}
            </AppText>
            {!result.slope_limit_applied && result.profile === 'wheelchair' && (
              <AppText color="warn" size={14} weight="700" style={{ marginTop: 6 }}>
                ⚠ The route service did not apply your slope limit. Check the slopes shown.
              </AppText>
            )}
          </Card>

          {result.warnings.map((w, i) => (
            <Card key={i} style={{ borderColor: colors.warn, borderWidth: 2, padding: 12 }}>
              <AppText color="warn" weight="700">
                ⚠ {w}
              </AppText>
            </Card>
          ))}
        </>
      )}

      {(state === 'done' || state === 'error') && (
        <Card style={{ padding: 12 }}>
          <AppText size={14}>
            ⚠ {result?.data_note ?? 'Route data may be incomplete. Please check the path on site.'}
          </AppText>
        </Card>
      )}

      {((state === 'done' && result) || place.route.length > 0) && (
        <AppText size={20} weight="700" accessibilityRole="header" style={{ marginVertical: 8 }}>
          Directions
        </AppText>
      )}
      {state === 'done' && result
        ? result.steps.map((s, i) => (
            <Card key={i} style={{ padding: 12 }}>
              <AppText>
                {i + 1}. {s.text}
                {s.distance_m > 0 ? ` (${formatDistance(s.distance_m)})` : ''}
              </AppText>
            </Card>
          ))
        : place.route.map((s, i) => (
            <Card key={i} style={{ padding: 12 }}>
              <AppText>
                {i + 1}. {s.text}
              </AppText>
              {!!s.warning && (
                <AppText color="warn" weight="700" style={{ marginTop: 6 }}>
                  ⚠ {s.warning}
                </AppText>
              )}
            </Card>
          ))}

      {state === 'done' && result && (
        <>
          <SpeechControls
            key={`${result.distance_m}-${result.steps.length}`}
            title="🔊 Read route aloud"
            intro={[
              `Route to ${place.name}. ${formatDistance(result.distance_m)}, about ${formatDuration(result.duration_s)}.`,
              ...(result.fallback_note ? ['Warning: ' + result.fallback_note] : []),
              ...result.warnings.map((w) => 'Warning: ' + w),
            ].join(' ')}
            steps={result.steps.map((s) => s.text)}
            outro={result.data_note}
          />
          <BigButton title="Change start point" variant="outline" onPress={openPicker} style={{ marginTop: 12 }} />
        </>
      )}
      <BigButton
        title="Open in Google Maps"
        variant="outline"
        onPress={() => openDirections(place)}
        style={{ marginTop: 12 }}
      />

      <Modal visible={needOrigin} animationType="slide" onRequestClose={() => setNeedOrigin(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg, padding: 20 }}>
          <AppText size={22} weight="700" accessibilityRole="header">
            Choose your start point
          </AppText>
          <AppText color="sub" size={14} style={{ marginVertical: 8 }}>
            Tap the map where you will start, then press “Use this point”. Choose a spot on a street or footpath.
          </AppText>
          <View style={{ flex: 1, borderRadius: 16, overflow: 'hidden', marginBottom: 12 }}>
            <MapView
              style={{ flex: 1 }}
              mapStyle={OSM_MAP_STYLE}
              onPress={(e) => {
                const [lng, lat] = e.nativeEvent.lngLat;
                setDraftOrigin({ latitude: lat, longitude: lng });
              }}
            >
              <Camera
                initialViewState={{
                  center: [manualOrigin?.longitude ?? destination.longitude, manualOrigin?.latitude ?? destination.latitude],
                  zoom: PLACE_ZOOM,
                }}
              />
              <Marker id="destination" lngLat={[destination.longitude, destination.latitude]} anchor="center">
                <View
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 17,
                    backgroundColor: colors.bad,
                    borderWidth: 3,
                    borderColor: '#FFFFFF',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <AppText weight="700" style={{ color: '#FFFFFF' }}>D</AppText>
                </View>
              </Marker>
              {draftOrigin && (
                <Marker id="draft-start" lngLat={[draftOrigin.longitude, draftOrigin.latitude]} anchor="center">
                  <View
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 17,
                      backgroundColor: colors.ok,
                      borderWidth: 3,
                      borderColor: '#FFFFFF',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <AppText weight="700" style={{ color: '#FFFFFF' }}>S</AppText>
                  </View>
                </Marker>
              )}
            </MapView>
          </View>
          <AppText size={14} style={{ marginBottom: 8 }} accessibilityLiveRegion="polite">
            {draftOrigin ? 'Start point selected.' : 'No start point selected yet.'}
          </AppText>
          {draftOrigin && <BigButton title="Use this point" onPress={useDraftOrigin} />}
          <BigButton title="Cancel" variant="outline" onPress={() => setNeedOrigin(false)} style={{ marginTop: 8 }} />
        </SafeAreaView>
      </Modal>
    </ScrollView>
  );
}
