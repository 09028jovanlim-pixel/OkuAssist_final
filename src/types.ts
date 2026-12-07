export type Disability = 'wheelchair' | 'visual' | 'hearing' | 'cognitive' | 'dexterity';

export type Feature =
  | 'ramp'
  | 'workingLift'
  | 'accessibleToilet'
  | 'smoothPath'
  | 'wideDoors'
  | 'autoDoor'
  | 'tactilePaving'
  | 'audioSignals'
  | 'visualAlerts'
  | 'quietSpace'
  | 'okuParking';

export type FeatureStatus = 'yes' | 'no' | 'unknown';

export interface FeatureInfo {
  status: FeatureStatus;
  /** ISO date of last verification */
  verifiedOn?: string;
  source: 'official' | 'community' | 'ai-photo' | 'osm';
  /** extra explanation shown to the user, e.g. why a feature counts as not available */
  note?: string;
}

export interface Place {
  id: string;
  name: string;
  category: string;
  area: string;
  lat: number;
  lng: number;
  features: Partial<Record<Feature, FeatureInfo>>;
  route: RouteStep[];
  phone?: string;
  /** link to the place on OpenStreetMap, for places that came from there */
  osmUrl?: string;
  /** free text written by a map volunteer (not checked) */
  info?: string;
}

export interface RouteStep {
  text: string;
  /** Accessibility warning attached to this step, if any */
  warning?: string;
}

export type MaxSlope = 'gentle' | 'moderate' | 'any';

/** How the user wants routes planned. null distance = no limit / no rest reminders. */
export interface RoutePrefs {
  stepFree: boolean;
  maxSlope: MaxSlope;
  /** longest total route accepted, in metres */
  maxDistanceM: number | null;
  /** show a rest point after this many metres */
  restEveryM: number | null;
}

export interface UserProfile {
  name: string;
  disabilities: Disability[];
  needs: Feature[];
  textScale: 1 | 1.25 | 1.5;
  highContrast: boolean;
  speakReplies: boolean;
  onboarded: boolean;
  routePrefs: RoutePrefs;
}

export interface Task {
  id: string;
  title: string;
  /** "HH:MM" or empty */
  time: string;
  /** "YYYY-MM-DD" */
  date: string;
  done: boolean;
}

export interface Alarm {
  id: string;
  label: string;
  hour: number;
  minute: number;
  enabled: boolean;
  /** id of the scheduled phone notification; missing means "not scheduled" */
  notificationId?: string;
}

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
}

export type PostCategory = 'tip' | 'report' | 'question';

export interface PostComment {
  id: string;
  authorId: string;
  author: string;
  text: string;
  createdAt: string;
}

export interface Post {
  id: string;
  authorId: string;
  author: string;
  category: PostCategory;
  text: string;
  createdAt: string;
  /** user ids who liked */
  likes: string[];
  comments: PostComment[];
}

export interface ChatMessage {
  id: string;
  from: 'user' | 'assistant';
  text: string;
}
