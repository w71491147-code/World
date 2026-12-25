import type {
  AtmospherePreset,
  MultiverseData,
  PortalConnection,
  TerrainPreset,
  World,
  WorldCategory,
} from '../types/multiverse';

export const COVER_PRESETS: Array<{
  id: string;
  label: string;
  src: string;
  category: WorldCategory;
  atmosphere: AtmospherePreset;
  terrain: TerrainPreset;
  skyColor: string;
}> = [
  {
    id: 'void-realms',
    label: 'Void Realms',
    src: '/images/world-void-realms.jpg',
    category: 'Adventure',
    atmosphere: 'Storm Dusk',
    terrain: 'Obsidian Canyons',
    skyColor: '#120d26',
  },
  {
    id: 'cyber-nexus',
    label: 'Cyber Nexus',
    src: '/images/world-cyber-nexus.jpg',
    category: 'Sci-Fi',
    atmosphere: 'Neon Twilight',
    terrain: 'Orbital Metropolis',
    skyColor: '#0b1430',
  },
  {
    id: 'mystic-forest',
    label: 'Mystic Forest',
    src: '/images/world-mystic-forest.jpg',
    category: 'Fantasy',
    atmosphere: 'Bioluminescent Mist',
    terrain: 'Ancient Canopy',
    skyColor: '#091a24',
  },
  {
    id: 'dragon-spire',
    label: 'Dragon Spire',
    src: '/images/world-dragon-spire.jpg',
    category: 'Mystery',
    atmosphere: 'Solar Eclipse',
    terrain: 'Volcanic Spires',
    skyColor: '#171022',
  },
  {
    id: 'astral-citadel',
    label: 'Astral Citadel',
    src: '/images/world-astral-citadel.jpg',
    category: 'Sci-Fi',
    atmosphere: 'Sapphire Void',
    terrain: 'Crystal Observatory',
    skyColor: '#07122b',
  },
];

export const AVATAR_PRESETS: Array<{
  id: string;
  label: string;
  gradient: string;
  initials: string;
  accent: string;
}> = [
  {
    id: 'preset-obsidian',
    label: 'Void Voyager',
    gradient: 'from-violet-600 via-indigo-700 to-slate-950',
    initials: 'VV',
    accent: '#8b5cf6',
  },
  {
    id: 'preset-azure',
    label: 'Orbital Pilot',
    gradient: 'from-sky-500 via-blue-700 to-slate-950',
    initials: 'OP',
    accent: '#38bdf8',
  },
  {
    id: 'preset-nebula',
    label: 'Astral Architect',
    gradient: 'from-fuchsia-500 via-violet-700 to-indigo-950',
    initials: 'AA',
    accent: '#c084fc',
  },
  {
    id: 'preset-eclipse',
    label: 'Eclipse Warden',
    gradient: 'from-amber-500 via-violet-800 to-slate-950',
    initials: 'EW',
    accent: '#f59e0b',
  },
  {
    id: 'preset-emerald',
    label: 'Canopy Seeker',
    gradient: 'from-teal-400 via-cyan-800 to-slate-950',
    initials: 'CS',
    accent: '#2dd4bf',
  },
  {
    id: 'preset-zero',
    label: 'Zero Pioneer',
    gradient: 'from-indigo-400 via-blue-700 to-violet-950',
    initials: 'Z0',
    accent: '#818cf8',
  },
];

const nowIso = '2026-12-24T00:00:00.000Z';

export const STARTER_WORLDS: World[] = [
  {
    id: 'world-void-realms',
    name: 'Void Realms',
    description:
      'A suspended obsidian citadel drifting above lightning-carved abyssal canyons beneath a colossal ringed moon.',
    category: 'Adventure',
    coverImage: '/images/world-void-realms.jpg',
    environment: {
      atmosphere: 'Storm Dusk',
      terrain: 'Obsidian Canyons',
      gravity: 'Low (0.35g)',
      skyColor: '#120d26',
      fogDensity: 0.42,
      ambientLight: 0.55,
      hasRingedPlanet: true,
      timeCycle: 'Eternal Night',
    },
    rules: {
      allowPortals: true,
      allowFlight: true,
      physicsPreset: 'Floating',
      weatherEffects: true,
      customNotes: 'Jump arcs extend significantly across floating stone ridges.',
    },
    privacy: 'private',
    isFavorite: true,
    isStarter: true,
    coordinates: { x: 220, y: 205 },
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: 'world-cyber-nexus',
    name: 'Cyber Nexus',
    description:
      'Monolithic midnight glass spires connected by suspended rain-slick transit bridges under a deep nebula sky.',
    category: 'Sci-Fi',
    coverImage: '/images/world-cyber-nexus.jpg',
    environment: {
      atmosphere: 'Neon Twilight',
      terrain: 'Orbital Metropolis',
      gravity: 'Standard (1g)',
      skyColor: '#0b1430',
      fogDensity: 0.28,
      ambientLight: 0.8,
      hasRingedPlanet: false,
      timeCycle: 'Twilight',
    },
    rules: {
      allowPortals: true,
      allowFlight: false,
      physicsPreset: 'Realistic',
      weatherEffects: true,
      customNotes: 'Elevated walkways serve as primary transit routes between sectors.',
    },
    privacy: 'local-shared',
    isFavorite: false,
    isStarter: true,
    coordinates: { x: 520, y: 150 },
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: 'world-mystic-forest',
    name: 'Mystic Forest',
    description:
      'Ancient glowing canopy sanctuary perched along floating cliffs where silver waterfalls dissolve into starlit mist.',
    category: 'Fantasy',
    coverImage: '/images/world-mystic-forest.jpg',
    environment: {
      atmosphere: 'Bioluminescent Mist',
      terrain: 'Ancient Canopy',
      gravity: 'Standard (1g)',
      skyColor: '#091a24',
      fogDensity: 0.5,
      ambientLight: 0.72,
      hasRingedPlanet: true,
      timeCycle: 'Dynamic Cycle',
    },
    rules: {
      allowPortals: true,
      allowFlight: false,
      physicsPreset: 'Arcade',
      weatherEffects: true,
      customNotes: 'Bioluminescent flora intensifies during twilight transitions.',
    },
    privacy: 'private',
    isFavorite: false,
    isStarter: true,
    coordinates: { x: 355, y: 425 },
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: 'world-dragon-spire',
    name: 'Dragon Spire',
    description:
      'A basalt summit crowned by a suspended solar eclipse ring, approached across an ancient stone viaduct.',
    category: 'Mystery',
    coverImage: '/images/world-dragon-spire.jpg',
    environment: {
      atmosphere: 'Solar Eclipse',
      terrain: 'Volcanic Spires',
      gravity: 'Heavy (1.8g)',
      skyColor: '#171022',
      fogDensity: 0.36,
      ambientLight: 0.48,
      hasRingedPlanet: false,
      timeCycle: 'Eclipse',
    },
    rules: {
      allowPortals: true,
      allowFlight: true,
      physicsPreset: 'Realistic',
      weatherEffects: false,
      customNotes: 'Eclipse corona casts warm amber rim lighting across the viaduct.',
    },
    privacy: 'public-draft',
    isFavorite: false,
    isStarter: true,
    coordinates: { x: 765, y: 385 },
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: 'world-astral-citadel',
    name: 'Astral Citadel',
    description:
      'A serene floating stone observatory spanning sapphire cosmic clouds with panoramic views of a ringed giant.',
    category: 'Nature',
    coverImage: '/images/world-astral-citadel.jpg',
    environment: {
      atmosphere: 'Sapphire Void',
      terrain: 'Crystal Observatory',
      gravity: 'Zero-G',
      skyColor: '#07122b',
      fogDensity: 0.24,
      ambientLight: 0.9,
      hasRingedPlanet: true,
      timeCycle: 'Eternal Night',
    },
    rules: {
      allowPortals: true,
      allowFlight: true,
      physicsPreset: 'Floating',
      weatherEffects: false,
      customNotes: 'Hub realm ideal for linking distant worlds across the map.',
    },
    privacy: 'local-shared',
    isFavorite: false,
    isStarter: true,
    coordinates: { x: 675, y: 205 },
    createdAt: nowIso,
    updatedAt: nowIso,
  },
];

export const STARTER_PORTALS: PortalConnection[] = [
  {
    id: 'portal-starter-1',
    name: 'Obsidian Rift',
    fromWorldId: 'world-void-realms',
    toWorldId: 'world-cyber-nexus',
    bidirectional: true,
    energyColor: 'electric-blue',
    notes: 'Direct link between the Void Citadel and the upper metropolis spire.',
    createdAt: nowIso,
  },
  {
    id: 'portal-starter-2',
    name: 'Canopy Gate',
    fromWorldId: 'world-void-realms',
    toWorldId: 'world-mystic-forest',
    bidirectional: true,
    energyColor: 'cyan',
    notes: 'Descends from the storm ridge into the bioluminescent waterfalls.',
    createdAt: nowIso,
  },
  {
    id: 'portal-starter-3',
    name: 'Sapphire Bridge',
    fromWorldId: 'world-cyber-nexus',
    toWorldId: 'world-astral-citadel',
    bidirectional: true,
    energyColor: 'violet',
    notes: 'Primary observatory route for long-range reality mapping.',
    createdAt: nowIso,
  },
];

export function createInitialMultiverseData(): MultiverseData {
  return {
    schemaVersion: 1,
    worlds: STARTER_WORLDS.map((w) => ({ ...w, environment: { ...w.environment }, rules: { ...w.rules }, coordinates: { ...w.coordinates } })),
    portals: STARTER_PORTALS.map((p) => ({ ...p })),
    portalHistory: [],
    profile: {
      username: 'Zero Builder',
      handle: '@zerobuilder',
      bio: 'Designing connected realms across my local multiverse.',
      avatarId: 'preset-obsidian',
      profileCustomized: false,
      updatedAt: nowIso,
    },
    settings: {
      performanceMode: false,
      reducedSplash: false,
      showGridOnMap: true,
      portalSoundCues: false,
    },
    tracking: {
      exploredWorldIds: [],
      mapVisited: false,
      userCreatedWorldCount: 0,
      userCreatedPortalCount: 0,
    },
  };
}
