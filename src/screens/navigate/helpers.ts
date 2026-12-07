import { Alert, Linking } from 'react-native';
import * as Location from 'expo-location';
import type { StyleSpecification } from '@maplibre/maplibre-react-native';
import { Verdict } from '../../services/accessibility';
import { Place } from '../../types';
import { Coords } from './navTypes';

export const verdictColor = (v: Verdict) => (v === 'suitable' ? 'ok' : v === 'check' ? 'warn' : 'bad');
export const ORDER: Record<Verdict, number> = { suitable: 0, check: 1, unsuitable: 2 };
export const VERDICTS: Verdict[] = ['suitable', 'check', 'unsuitable'];

export const DEFAULT_REGION = { latitude: 2.72, longitude: 102.05, latitudeDelta: 0.7, longitudeDelta: 0.7 };
export const USER_REGION = { latitudeDelta: 0.02, longitudeDelta: 0.02 };
export const PLACE_DELTA = { latitudeDelta: 0.01, longitudeDelta: 0.01 };
/** Map zoom levels (MapLibre): the whole region, the user's street, one place's surroundings. */
export const DEFAULT_ZOOM = 9;
export const USER_ZOOM = 14;
export const PLACE_ZOOM = 15;

/** Free OpenStreetMap tiles for the MapLibre maps: no API key, no account, no billing. */
export const OSM_MAP_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '© OpenStreetMap contributors',
    },
  },
  layers: [{ id: 'osm', type: 'raster', source: 'osm' }],
};
/** The map draws at most this many pins, nearest and best first. The list shows all of them. */
export const MAX_MARKERS = 150;

/** Straight-line distance in km (not a walking distance). */
export function distanceKm(from: Coords, lat: number, lng: number): number {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(lat - from.latitude);
  const dLng = rad(lng - from.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(from.latitude)) * Math.cos(rad(lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Opens Google Maps (or the browser) with walking directions. Warns first: maps don't know accessibility. */
export function openDirections(p: Place) {
  Alert.alert(
    'Before you go',
    "Google Maps does not know about lifts, ramps or broken paths. Check this place's details first.",
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Open directions',
        onPress: () =>
          Linking.openURL(
            `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}&travelmode=walking`
          ),
      },
    ]
  );
}

/** Opens a phone, WhatsApp or web link and tells the user if the device cannot. */
export function openLink(url: string) {
  Linking.openURL(url).catch(() => Alert.alert('Could not open', 'This device cannot open that link.'));
}

/** WhatsApp link with pre-filled text. Without a number, the user picks the contact. */
export function whatsAppUrl(text: string, phone?: string) {
  // wa.me needs the country code: a local Malaysian number 0x... becomes 60x...
  const digits = (phone ?? '').replace(/\D/g, '').replace(/^0/, '60');
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export async function shareLocation() {
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== 'granted') {
      Alert.alert('Location is off', 'Allow location access to share where you are.');
      return;
    }
    const { coords } = await Location.getCurrentPositionAsync({});
    openLink(
      whatsAppUrl(`I need help. My location: https://maps.google.com/?q=${coords.latitude},${coords.longitude}`)
    );
  } catch {
    Alert.alert('Location unavailable', 'Could not find your location. Call 999 if this is an emergency.');
  }
}
