import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, FlatList, Pressable, ScrollView, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Camera, Map as MapView, UserLocation } from '@maplibre/maplibre-react-native';
import * as Location from 'expo-location';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppText, BigButton } from '../../components/ui';
import { useProfile, useTheme } from '../../context/ProfileContext';
import { assessPlace } from '../../services/accessibility';
import { describePrefs } from '../../utils/routePrefs';
import { Place } from '../../types';
import { DEFAULT_FILTERS, FilterState, FiltersPanel, activeFilterCount } from './FiltersPanel';
import { Legend } from './Legend';
import { PlaceCard, PlaceItem } from './PlaceCard';
import { PlaceMarker } from './PlaceMarker';
import { PlacesStatus } from './PlacesStatus';
import { ToggleButton } from './ToggleButton';
import { DEFAULT_REGION, DEFAULT_ZOOM, MAX_MARKERS, OSM_MAP_STYLE, ORDER, PLACE_ZOOM, USER_ZOOM, distanceKm } from './helpers';
import { usePlaceReports, usePlaces } from './hooks';
import { Coords, NavStack } from './navTypes';

/** Moving the map further than this from the last searched spot loads the new area automatically. */
const AUTO_SEARCH_M = 900;

export default function PlacesScreen({ navigation }: NativeStackScreenProps<NavStack, 'List'>) {
  const { profile } = useProfile();
  const { colors, scale } = useTheme();
  const [mode, setMode] = useState<'map' | 'list'>('map');
  const [me, setMe] = useState<Coords | null>(null);
  const [locState, setLocState] = useState<'asking' | 'ok' | 'denied'>('asking');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const { places, status, info, error, load, showDemo } = usePlaces(filters.search);
  const [mapReady, setMapReady] = useState(false);
  const cameraRef = useRef<React.ElementRef<typeof Camera>>(null);
  const regionRef = useRef<Coords | null>(null);
  const centerRef = useRef<Coords | null>(null); // the last place we searched around
  // the map starts here once; later moves are done imperatively with the Camera
  const initialCenter = useRef<[number, number]>([
    DEFAULT_REGION.longitude,
    DEFAULT_REGION.latitude,
  ]);
  const filterCount = activeFilterCount(filters);
  const query = filters.search.trim().toLowerCase();
  const matchesSearch = (p: Place) =>
    !query || [p.name, p.category, p.area].some((text) => text && text.toLowerCase().includes(query));

  // Screen-reader users get the list by default: a map is hard to use without sight.
  useEffect(() => {
    AccessibilityInfo.isScreenReaderEnabled().then((on) => on && setMode('list'));
  }, []);

  // Ask for location once. If refused, the user can still search any area on the map.
  useEffect(() => {
    (async () => {
      try {
        const perm = await Location.requestForegroundPermissionsAsync();
        if (perm.status !== 'granted') {
          setLocState('denied');
          return;
        }
        const pos = await Location.getCurrentPositionAsync({});
        setMe({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
        setLocState('ok');
      } catch {
        setLocState('denied');
      }
    })();
  }, []);

  // First search: around the user
  useEffect(() => {
    if (me && !centerRef.current) {
      centerRef.current = me;
      load(me, filters.radius);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me]);

  // A different search radius searches the same centre again
  useEffect(() => {
    if (centerRef.current) load(centerRef.current, filters.radius);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.radius]);

  /** Move the camera to a place (zoom 15 shows one place's surroundings). */
  const flyTo = useCallback((lat: number, lng: number, zoom = PLACE_ZOOM, duration = 400) => {
    cameraRef.current?.easeTo({ center: [lng, lat], zoom, duration });
  }, []);

  // Centre the map on the user once both are ready
  useEffect(() => {
    if (!mapReady || !me) return;
    flyTo(me.latitude, me.longitude, USER_ZOOM);
  }, [mapReady, me, flyTo]);

  // A new map is created each time the map view is shown again
  useEffect(() => {
    if (mode !== 'map') {
      setMapReady(false);
      lastFit.current = ''; // the new map must zoom to the search results again
    }
  }, [mode]);

  const ids = useMemo(() => places.map((p) => p.id), [places]);
  const { reports } = usePlaceReports(ids);

  const all: PlaceItem[] = useMemo(
    () =>
      places.map((p) => ({
        p,
        a: assessPlace(p, profile.needs, new Date(), reports[p.id]),
        km: me ? distanceKm(me, p.lat, p.lng) : null,
      })),
    [places, profile.needs, me, reports]
  );

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const { p } of all) counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
    return [...counts.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
  }, [all]);

  const items = useMemo(
    () =>
      all
        .filter(
          ({ p, a }) =>
            matchesSearch(p) &&
            (!filters.category || p.category === filters.category) &&
            (!filters.verdict || a.verdict === filters.verdict) &&
            (!filters.need || p.features[filters.need]?.status === 'yes') &&
            (!filters.onlyWithInfo || Object.keys(p.features).length > 0)
        )
        .sort((x, y) => {
          const byVerdict = ORDER[x.a.verdict] - ORDER[y.a.verdict];
          // Without a location both distances are equal, so suitability decides
          const byDistance = x.km === y.km ? 0 : (x.km ?? Infinity) - (y.km ?? Infinity);
          return filters.sortBy === 'distance' ? byDistance || byVerdict : byVerdict || byDistance;
        }),
    [all, filters, query]
  );

  const selected = items.find((i) => i.p.id === selectedId) ?? null;
  // The map draws a limited number of pins; the selected place is always drawn
  const markerItems = useMemo(() => {
    const first = items.slice(0, MAX_MARKERS);
    return selected && !first.includes(selected) ? [...first, selected] : first;
  }, [items, selected]);

  const select = useCallback(
    (p: Place) => {
      setSelectedId(p.id);
      flyTo(p.lat, p.lng);
    },
    [flyTo]
  );

  // Waze-like: while searching, the map zooms so that all results are on screen (single result: zoom onto it)
  const fitKey = `${query}|${items.length}|${items[0]?.p.id ?? ''}`;
  const lastFit = useRef('');
  useEffect(() => {
    if (mode !== 'map' || !mapReady || query.length < 2 || items.length === 0) return;
    if (lastFit.current === fitKey) return;
    lastFit.current = fitKey;
    if (items.length === 1) {
      flyTo(items[0].p.lat, items[0].p.lng);
    } else {
      const lngs = items.map(({ p }) => p.lng);
      const lats = items.map(({ p }) => p.lat);
      cameraRef.current?.fitBounds(
        [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)],
        { padding: { top: 120, right: 48, bottom: 240, left: 48 }, duration: 500 }
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, mapReady, fitKey]);

  const backToMap = () => {
    setSelectedId(null);
    if (me) flyTo(me.latitude, me.longitude, USER_ZOOM);
    else flyTo(DEFAULT_REGION.latitude, DEFAULT_REGION.longitude, DEFAULT_ZOOM);
  };

  const retry = () => {
    if (centerRef.current) load(centerRef.current, filters.radius);
  };

  const searchHere = () => {
    const r = regionRef.current;
    const center = r ? { latitude: r.latitude, longitude: r.longitude } : me;
    if (!center) return;
    centerRef.current = center;
    setSelectedId(null);
    load(center, filters.radius);
  };

  /** Takes the user back to their own location and loads the places around it. */
  const goToMe = () => {
    if (!me) return;
    flyTo(me.latitude, me.longitude, USER_ZOOM);
    const far =
      !centerRef.current || distanceKm(me, centerRef.current.latitude, centerRef.current.longitude) * 1000 > AUTO_SEARCH_M;
    if (far && info?.source !== 'demo') {
      centerRef.current = me;
      setSelectedId(null);
      load(me, filters.radius);
    }
  };

  const summaryText = `Showing ${items.length} of ${all.length} places`;
  const openDetail = (id: string) => navigation.navigate('Detail', { placeId: id });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <View style={{ paddingHorizontal: 20, paddingTop: 12 }}>
        <AppText size={28} weight="700" accessibilityRole="header">
          Places for you
        </AppText>
        <Pressable
          onPress={() => navigation.navigate('RouteSettings')}
          accessibilityRole="button"
          accessibilityLabel={`Route settings. ${describePrefs(profile.routePrefs)}`}
          accessibilityHint="Change step-free, slope, distance and rest point settings"
          style={{
            minHeight: 56,
            justifyContent: 'center',
            borderWidth: 2,
            borderColor: colors.border,
            borderRadius: 14,
            paddingHorizontal: 14,
            marginVertical: 8,
          }}
        >
          <AppText weight="700" size={15}>
            âš™ Route settings (tap to change)
          </AppText>
          <AppText color="sub" size={13}>
            {describePrefs(profile.routePrefs)}
          </AppText>
        </Pressable>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            borderWidth: 2,
            borderColor: colors.border,
            borderRadius: 14,
            backgroundColor: colors.card,
            paddingLeft: 12,
            paddingRight: 4,
            marginBottom: 10,
          }}
        >
          <AppText size={16}>ðŸ”</AppText>
          <TextInput
            value={filters.search}
            onChangeText={(text) => setFilters({ ...filters, search: text })}
            placeholder="Search by name, type or area"
            placeholderTextColor={colors.sub}
            accessibilityLabel="Search places"
            accessibilityHint="Searches all our checked places everywhere; the map zooms to the results"
            returnKeyType="search"
            autoCorrect={false}
            autoCapitalize="none"
            style={{
              flex: 1,
              minHeight: 48,
              paddingHorizontal: 8,
              fontSize: 16 * scale,
              color: colors.text,
            }}
          />
          {!!filters.search && (
            <Pressable
              onPress={() => setFilters({ ...filters, search: '' })}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              style={{ minHeight: 48, paddingHorizontal: 10, justifyContent: 'center' }}
            >
              <AppText size={18} color="sub">
                âœ•
              </AppText>
            </Pressable>
          )}
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
          <ToggleButton grow label="Map" selected={mode === 'map'} onPress={() => setMode('map')} hint="Show places on a map" />
          <ToggleButton
            grow
            label="List"
            selected={mode === 'list'}
            onPress={() => setMode('list')}
            hint="Show places as a list. Best for screen readers."
          />
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
          <ToggleButton
            grow
            label={filterCount ? `Filters (${filterCount})` : 'Filters'}
            selected={showFilters}
            expanded={showFilters}
            onPress={() => setShowFilters((v) => !v)}
            hint="Search area, sort, and filter by type, suitability or one need"
          />
          <ToggleButton
            grow
            label="Key"
            selected={showKey}
            expanded={showKey}
            onPress={() => setShowKey((v) => !v)}
            hint="Explain the pins and route lines"
          />
        </View>
        {status === 'ready' && (
          <AppText color="sub" size={14} style={{ marginBottom: 6 }} accessibilityLiveRegion="polite">
            {summaryText}
          </AppText>
        )}
      </View>

      {(showFilters || showKey) && (
        <ScrollView style={{ maxHeight: 320 }} contentContainerStyle={{ paddingHorizontal: 20 }}>
          {showFilters && (
            <FiltersPanel
              value={filters}
              onChange={setFilters}
              categories={categories}
              myNeeds={profile.needs}
              hasLocation={!!me}
            />
          )}
          {showKey && <Legend />}
        </ScrollView>
      )}

      {mode === 'list' ? (
        <FlatList
          data={items}
          keyExtractor={(it) => it.p.id}
          initialNumToRender={8}
          windowSize={7}
          contentContainerStyle={{ padding: 20, paddingTop: 4 }}
          ListHeaderComponent={
            // while searching, the results speak for themselves: the status box only says where the unfiltered list came from
            query ? null : (
              <PlacesStatus
                status={status}
                info={info}
                error={error}
                locState={locState}
                canRetry={!!centerRef.current}
                onRetry={retry}
                onDemo={showDemo}
              />
            )
          }
          ListEmptyComponent={
            status === 'ready' ? (
              <AppText color="sub">
                No places match. Try other words, clear the search, or use fewer filters.
              </AppText>
            ) : null
          }
          renderItem={({ item }) => (
            <PlaceCard item={item} needs={profile.needs} onPress={() => openDetail(item.p.id)} />
          )}
        />
      ) : (
        <View style={{ flex: 1 }}>
          {/* The map is hidden from screen readers; the List view is their route. */}
          <View
            style={{ flex: 1, marginHorizontal: 20, borderRadius: 16, overflow: 'hidden' }}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <MapView
              style={{ flex: 1 }}
              mapStyle={OSM_MAP_STYLE}
              onDidFinishLoadingMap={() => setMapReady(true)}
              onRegionDidChange={(e) => {
                const [lng, lat] = e.nativeEvent.center;
                regionRef.current = { latitude: lat, longitude: lng };
                // panning the map far from the last searched spot loads that area by itself
                const centre = { latitude: lat, longitude: lng };
                if (
                  centerRef.current &&
                  info?.source !== 'demo' &&
                  distanceKm(centre, centerRef.current.latitude, centerRef.current.longitude) * 1000 > AUTO_SEARCH_M
                ) {
                  centerRef.current = centre;
                  setSelectedId(null);
                  load(centre, filters.radius);
                }
              }}
              onPress={() => setSelectedId(null)}
            >
              <Camera ref={cameraRef} initialViewState={{ center: initialCenter.current, zoom: DEFAULT_ZOOM }} />
              <UserLocation />
              {markerItems.map(({ p, a }) => (
                <PlaceMarker
                  key={p.id}
                  place={p}
                  verdict={a.verdict}
                  selected={selectedId === p.id}
                  onPress={() => select(p)}
                />
              ))}
            </MapView>
          </View>

          {/* The panel under the map is short while browsing (big map) and grows only for a place card */}
          {(() => {
            const panelMax = selected ? 340 : 160;
            return (
              <>
          {/* Bigger than the small native button, works on iOS too, and is described for screen readers */}
          {!!me && (
            <Pressable
              onPress={goToMe}
              accessibilityRole="button"
              accessibilityLabel="Back to my location"
              accessibilityHint="Moves the map back to where you are and loads the places around you"
              style={({ pressed }) => ({
                position: 'absolute',
                right: 32,
                bottom: panelMax + 16,
                width: 56,
                height: 56,
                borderRadius: 28,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: colors.card,
                borderWidth: 2,
                borderColor: colors.primary,
                opacity: pressed ? 0.8 : 1,
              })}
            >
              <Ionicons name="locate" size={30} color={colors.primary} />
            </Pressable>
          )}

          <ScrollView style={{ maxHeight: panelMax }} contentContainerStyle={{ padding: 20, paddingTop: 12 }}>
            {selected ? (
              <>
                <BigButton title="â† Back to map" variant="outline" onPress={backToMap} style={{ marginBottom: 8 }} />
                <PlaceCard item={selected} needs={profile.needs} onPress={() => openDetail(selected.p.id)} />
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <BigButton title="Details" onPress={() => openDetail(selected.p.id)} style={{ flex: 1 }} />
                  <BigButton
                    title="Route"
                    variant="outline"
                    onPress={() => navigation.navigate('Route', { placeId: selected.p.id })}
                    style={{ flex: 1 }}
                    hint="Plan a route that follows your route settings"
                  />
                </View>
              </>
            ) : (
              <>
                {!query && (
                  <PlacesStatus
                    status={status}
                    info={info}
                    error={error}
                    locState={locState}
                    canRetry={!!centerRef.current}
                    onRetry={retry}
                    onDemo={showDemo}
                  />
                )}
                {markerItems.length < items.length && (
                  <AppText color="sub" size={13} style={{ marginBottom: 6 }}>
                    The map shows the first {MAX_MARKERS} places. Use the List to see all {items.length}.
                  </AppText>
                )}
                {status === 'ready' && items.length > 0 && (
                  <AppText color="sub" style={{ marginBottom: 8 }}>
                    Tap a pin to see how well that place suits you.
                  </AppText>
                )}
                {info?.source !== 'demo' && status !== 'loading' && (
                  <BigButton
                    title="Search this area"
                    variant="outline"
                    onPress={searchHere}
                    hint="Reloads the places around the middle of the map. Moving the map far also loads by itself."
                  />
                )}
              </>
            )}
          </ScrollView>
              </>
            );
          })()}
        </View>
      )}
    </SafeAreaView>
  );
}
