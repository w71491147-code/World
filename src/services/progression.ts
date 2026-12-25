import type {
  AchievementStatus,
  LevelProgress,
  MissionStatus,
  MultiverseData,
} from '../types/multiverse';

const LEVEL_THRESHOLDS = [0, 500, 1100, 1800, 2600, 3600];
const RANK_TITLES = [
  'Observer',
  'Pathfinder',
  'World Shaper',
  'Portal Weaver',
  'Rift Architect',
  'Multiverse Master',
];

export function computeMissions(data: MultiverseData): MissionStatus[] {
  const createdCount = data.tracking.userCreatedWorldCount;
  const exploredCount = data.tracking.exploredWorldIds.length;
  const portalCount = data.tracking.userCreatedPortalCount;
  const travelCount = data.portalHistory.length;
  const favCount = data.worlds.filter((w) => w.isFavorite).length;
  const mapOpened = data.tracking.mapVisited ? 1 : 0;
  const profileUpdated = data.profile.profileCustomized ? 1 : 0;

  return [
    {
      id: 'create-first-world',
      title: 'Create your first world',
      description: 'Use the 5-step builder to craft and save a custom realm locally.',
      xpReward: 500,
      progress: Math.min(createdCount, 1),
      target: 1,
      completed: createdCount >= 1,
      accent: 'violet',
      actionRoute: 'create',
      actionLabel: 'Create World',
    },
    {
      id: 'explore-three-worlds',
      title: 'Explore three worlds',
      description: 'Open full details for three distinct worlds inside Explore.',
      xpReward: 300,
      progress: Math.min(exploredCount, 3),
      target: 3,
      completed: exploredCount >= 3,
      accent: 'blue',
      actionRoute: 'explore',
      actionLabel: 'Explore Worlds',
    },
    {
      id: 'connect-two-worlds',
      title: 'Connect two worlds',
      description: 'Forge a new portal link between any two local realities.',
      xpReward: 400,
      progress: Math.min(portalCount, 1),
      target: 1,
      completed: portalCount >= 1,
      accent: 'amber',
      actionRoute: 'portals',
      actionLabel: 'Open Portals',
    },
    {
      id: 'travel-portal',
      title: 'Travel through a portal',
      description: 'Enter any saved portal to step into its destination world.',
      xpReward: 250,
      progress: Math.min(travelCount, 1),
      target: 1,
      completed: travelCount >= 1,
      accent: 'blue',
      actionRoute: 'portals',
      actionLabel: 'Enter Portal',
    },
    {
      id: 'build-three-worlds',
      title: 'Expand your multiverse',
      description: 'Create three custom worlds to unlock architect status.',
      xpReward: 600,
      progress: Math.min(createdCount, 3),
      target: 3,
      completed: createdCount >= 3,
      accent: 'lime',
      actionRoute: 'create',
      actionLabel: 'Build More',
    },
    {
      id: 'favorite-two-worlds',
      title: 'Curate two favorites',
      description: 'Bookmark two worlds you want quick access to from Profile.',
      xpReward: 200,
      progress: Math.min(favCount, 2),
      target: 2,
      completed: favCount >= 2,
      accent: 'violet',
      actionRoute: 'explore',
      actionLabel: 'Browse Realms',
    },
    {
      id: 'open-multiverse-map',
      title: 'Survey the multiverse map',
      description: 'Switch Explore into interactive map view to inspect portal routes.',
      xpReward: 150,
      progress: mapOpened,
      target: 1,
      completed: mapOpened >= 1,
      accent: 'blue',
      actionRoute: 'explore',
      actionLabel: 'View Map',
    },
    {
      id: 'customize-profile',
      title: 'Personalize your identity',
      description: 'Update your username or avatar in your explorer profile.',
      xpReward: 150,
      progress: profileUpdated,
      target: 1,
      completed: profileUpdated >= 1,
      accent: 'lime',
      actionRoute: 'profile',
      actionLabel: 'Edit Profile',
    },
  ];
}

export function computeLevelProgress(missions: MissionStatus[]): LevelProgress {
  const totalXp = missions.reduce((sum, m) => sum + (m.completed ? m.xpReward : 0), 0);

  let levelIndex = 0;
  for (let i = 0; i < LEVEL_THRESHOLDS.length; i++) {
    if (totalXp >= LEVEL_THRESHOLDS[i]) {
      levelIndex = i;
    }
  }

  const levelStart = LEVEL_THRESHOLDS[levelIndex];
  const nextThreshold = LEVEL_THRESHOLDS[levelIndex + 1] ?? levelStart + 1000;
  const currentLevelXp = totalXp - levelStart;
  const needed = Math.max(1, nextThreshold - levelStart);
  const percentage = Math.min(100, Math.round((currentLevelXp / needed) * 100));

  return {
    level: levelIndex + 1,
    rankTitle: RANK_TITLES[levelIndex] ?? 'Explorer',
    totalXp,
    currentLevelXp,
    nextLevelXp: needed,
    percentage,
  };
}

export function computeAchievements(
  data: MultiverseData,
  missions: MissionStatus[]
): AchievementStatus[] {
  const completedCount = missions.filter((m) => m.completed).length;

  return [
    {
      id: 'first-spark',
      title: 'First Creation',
      requirement: 'Create 1 custom world',
      unlocked: data.tracking.userCreatedWorldCount >= 1,
      tier: 'core',
    },
    {
      id: 'realm-scout',
      title: 'Realm Scout',
      requirement: 'Explore 3 distinct worlds',
      unlocked: data.tracking.exploredWorldIds.length >= 3,
      tier: 'explorer',
    },
    {
      id: 'rift-linker',
      title: 'Rift Linker',
      requirement: 'Connect 2 worlds via portal',
      unlocked: data.tracking.userCreatedPortalCount >= 1,
      tier: 'core',
    },
    {
      id: 'portal-walker',
      title: 'Portal Walker',
      requirement: 'Record 3 portal jumps',
      unlocked: data.portalHistory.length >= 3,
      tier: 'explorer',
    },
    {
      id: 'star-cartographer',
      title: 'Cartographer',
      requirement: 'Survey the multiverse map',
      unlocked: data.tracking.mapVisited,
      tier: 'explorer',
    },
    {
      id: 'architect',
      title: 'Architect',
      requirement: 'Complete 5 missions',
      unlocked: completedCount >= 5,
      tier: 'architect',
    },
  ];
}
