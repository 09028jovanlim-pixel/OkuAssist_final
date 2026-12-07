import { Place } from '../types';

/**
 * DEMO DATA ONLY. These places are fictional so nobody relies on made-up facts.
 * Replace with your backend / crowdsourced accessibility database.
 */
export const PLACES: Place[] = [
  {
    id: 'mall-1',
    name: 'Pusat Beli-Belah Contoh',
    category: 'Shopping mall',
    area: 'Seremban (demo)',
    lat: 2.7258,
    lng: 101.9378,
    features: {
      ramp: { status: 'yes', verifiedOn: '2026-10-20', source: 'official' },
      workingLift: { status: 'no', verifiedOn: '2026-11-25', source: 'community' },
      accessibleToilet: { status: 'yes', verifiedOn: '2026-10-20', source: 'official' },
      smoothPath: { status: 'yes', verifiedOn: '2026-09-01', source: 'community' },
      wideDoors: { status: 'yes', verifiedOn: '2026-10-20', source: 'official' },
      autoDoor: { status: 'yes', verifiedOn: '2026-10-20', source: 'official' },
      okuParking: { status: 'yes', verifiedOn: '2026-10-20', source: 'official' },
      tactilePaving: { status: 'yes', verifiedOn: '2026-10-20', source: 'official' },
      visualAlerts: { status: 'yes', verifiedOn: '2026-10-20', source: 'official' },
    },
    route: [
      { text: 'Drop-off at the main entrance on Level G.' },
      { text: 'Use the side ramp to the right of the stairs.' },
      {
        text: 'Take the lift to Level 1.',
        warning: 'Lift was reported out of service on 25 Nov 2026. Ask at the information counter.',
      },
      { text: 'Accessible toilet is beside the food court.' },
    ],
  },
  {
    id: 'clinic-1',
    name: 'Klinik Kesihatan Contoh',
    category: 'Clinic',
    area: 'Kuala Pilah (demo)',
    lat: 2.7389,
    lng: 102.2494,
    features: {
      ramp: { status: 'yes', verifiedOn: '2026-11-10', source: 'official' },
      workingLift: { status: 'yes', verifiedOn: '2026-11-10', source: 'official' },
      accessibleToilet: { status: 'yes', verifiedOn: '2026-11-10', source: 'official' },
      smoothPath: { status: 'yes', verifiedOn: '2026-11-10', source: 'official' },
      wideDoors: { status: 'yes', verifiedOn: '2026-11-10', source: 'official' },
      autoDoor: { status: 'no', verifiedOn: '2026-11-10', source: 'official' },
      okuParking: { status: 'yes', verifiedOn: '2026-11-10', source: 'official' },
      tactilePaving: { status: 'unknown', source: 'community' },
      visualAlerts: { status: 'yes', verifiedOn: '2026-11-10', source: 'official' },
      quietSpace: { status: 'yes', verifiedOn: '2026-11-10', source: 'community' },
    },
    route: [
      { text: 'OKU parking is directly in front of the building.' },
      { text: 'Level ramp to the front door (no stairs).' },
      { text: 'Door is manual and heavy; ask the guard for help.' },
      { text: 'Registration counter is on the left, lowered counter available.' },
    ],
  },
  {
    id: 'station-1',
    name: 'Stesen KTM Contoh',
    category: 'Train station',
    area: 'Nilai (demo)',
    lat: 2.8135,
    lng: 101.7936,
    features: {
      ramp: { status: 'yes', verifiedOn: '2025-03-02', source: 'community' },
      workingLift: { status: 'unknown', source: 'community' },
      accessibleToilet: { status: 'unknown', source: 'community' },
      smoothPath: { status: 'no', verifiedOn: '2026-08-15', source: 'community' },
      tactilePaving: { status: 'yes', verifiedOn: '2025-03-02', source: 'community' },
      audioSignals: { status: 'unknown', source: 'community' },
      visualAlerts: { status: 'yes', verifiedOn: '2026-08-15', source: 'ai-photo' },
    },
    route: [
      {
        text: 'Walk from the car park to the station entrance.',
        warning: 'Pavement is broken in places. Wheelchair users should avoid the east footpath.',
      },
      { text: 'Use the ramp to the platform.' },
    ],
  },
  {
    id: 'park-1',
    name: 'Taman Rekreasi Contoh',
    category: 'Park',
    area: 'Rembau (demo)',
    lat: 2.5883,
    lng: 102.0961,
    features: {
      ramp: { status: 'yes', verifiedOn: '2026-10-01', source: 'official' },
      smoothPath: { status: 'yes', verifiedOn: '2026-10-01', source: 'official' },
      accessibleToilet: { status: 'yes', verifiedOn: '2026-10-01', source: 'official' },
      okuParking: { status: 'yes', verifiedOn: '2026-10-01', source: 'official' },
      quietSpace: { status: 'yes', verifiedOn: '2026-10-01', source: 'community' },
      tactilePaving: { status: 'no', verifiedOn: '2026-10-01', source: 'official' },
      visualAlerts: { status: 'yes', verifiedOn: '2026-10-01', source: 'official' },
    },
    route: [
      { text: 'OKU parking is next to the main gate.' },
      { text: 'Follow the paved loop path (flat, 1.2 km).' },
      { text: 'Accessible toilet is at the midpoint of the loop.' },
    ],
  },
];

export const getPlace = (id: string) => PLACES.find((p) => p.id === id);
