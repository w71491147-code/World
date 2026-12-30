export type AppRoute =
  | 'home'
  | 'explore'
  | 'create'
  | 'portals'
  | 'missions'
  | 'profile'
  | 'settings';

export type WorldCategory =
  | 'Adventure'
  | 'Fantasy'
  | 'Sci-Fi'
  | 'Mystery'
  | 'Nature'
  | 'Cyber';

export type WorldPrivacy = 'private' | 'local-shared' | 'public-draft';

export type PortalEnergyColor = 'violet' | 'electric-blue' | 'cyan' | 'amber';

export type AtmospherePreset =
  | 'Nebula Night'
  | 'Storm Dusk'
  | 'Bioluminescent Mist'
  | 'Solar Eclipse'
  | 'Sapphire Void'
  | 'Neon Twilight';

export type GravityPreset = 'Zero-G' | 'Low (0.35g)' | 'Standard (1g)' | 'Heavy (1.8g)';

export type TerrainPreset =
  | 'Floating Islands'
  | 'Obsidian Canyons'
  | 'Orbital Metropolis'
  | 'Ancient Canopy'
  | 'Volcanic Spires'
  | 'Crystal Observatory';

export type LightingMood = 'Balanced' | 'Noir' | 'Radiant' | 'Ultraviolet' | 'Eclipse';

export interface WorldEnvironment {
  atmosphere: AtmospherePreset;
  terrain: TerrainPreset;
  gravity: GravityPreset;
  skyColor: string;
  fogDensity: number; // 0 to 1, ready for Three.js FogExp2
  ambientLight: number; // 0.1 to 1.5
  lightingMood?: LightingMood;
  hasRingedPlanet: boolean;
  timeCycle: 'Eternal Night' | 'Twilight' | 'Dynamic Cycle' | 'Eclipse';
}

export interface WorldRules {
  allowPortals: boolean;
  allowFlight: boolean;
  physicsPreset: 'Realistic' | 'Arcade' | 'Floating';
  weatherEffects: boolean;
  customNotes: string;
  customRules?: string[];
}

export interface MapCoordinates {
  x: number; // 0 to 1000 logical map coordinate
  y: number; // 0 to 600 logical map coordinate
}

export interface World {
  id: string;
  name: string;
  description: string;
  category: WorldCategory;
  coverImage: string;
  environment: WorldEnvironment;
  rules: WorldRules;
  privacy: WorldPrivacy;
  isFavorite: boolean;
  isStarter: boolean; // Distinguishes starter realms from user-created realms
  coordinates: MapCoordinates;
  createdAt: string;
  updatedAt: string;
}

export interface PortalConnection {
  id: string;
  name: string;
  fromWorldId: string;
  toWorldId: string;
  bidirectional: boolean;
  energyColor: PortalEnergyColor;
  notes: string;
  createdAt: string;
}

export interface PortalHistoryEntry {
  id: string;
  portalId: string | null;
  portalName: string;
  fromWorldId: string;
  toWorldId: string;
  energyColor: PortalEnergyColor;
  visitedAt: string;
}

export interface UserProfile {
  username: string;
  handle: string;
  bio: string;
  avatarId: string; // Preset key or data URL for uploaded image
  profileCustomized: boolean;
  updatedAt: string;
}

export type GraphicsQuality = 'low' | 'medium' | 'high';

export interface AppSettings {
  performanceMode: boolean; // Disables backdrop blurs & ambient loops for low-RAM Android devices
  reducedSplash: boolean;
  showGridOnMap: boolean;
  portalSoundCues: boolean;
  graphicsQuality?: GraphicsQuality;
}

export interface TrackingState {
  exploredWorldIds: string[];
  mapVisited: boolean;
  userCreatedWorldCount: number;
  userCreatedPortalCount: number;
}

export interface MultiverseData {
  schemaVersion: number;
  worlds: World[];
  portals: PortalConnection[];
  portalHistory: PortalHistoryEntry[];
  profile: UserProfile;
  settings: AppSettings;
  tracking: TrackingState;
}

export interface MissionStatus {
  id: string;
  title: string;
  description: string;
  xpReward: number;
  progress: number;
  target: number;
  completed: boolean;
  accent: 'violet' | 'blue' | 'lime' | 'amber';
  actionRoute: AppRoute;
  actionLabel: string;
}

export interface AchievementStatus {
  id: string;
  title: string;
  requirement: string;
  unlocked: boolean;
  tier: 'core' | 'explorer' | 'architect';
}

export interface LevelProgress {
  level: number;
  rankTitle: string;
  totalXp: number;
  currentLevelXp: number;
  nextLevelXp: number;
  percentage: number;
}
