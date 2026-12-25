import type { World } from '../types/multiverse';

export interface ThreeSceneSpec {
  worldId: string;
  worldName: string;
  engineTarget: 'threejs-phase-2';
  sky: {
    hexColor: string;
    fogDensity: number;
    hasRingedPlanet: boolean;
    timeCycle: string;
  };
  physics: {
    gravityY: number;
    preset: string;
    allowFlight: boolean;
  };
  lighting: {
    ambientIntensity: number;
    keyLightHex: string;
    rimLightHex: string;
  };
  terrain: {
    preset: string;
    weatherEnabled: boolean;
  };
  portalsEnabled: boolean;
}

const GRAVITY_MAP: Record<World['environment']['gravity'], number> = {
  'Zero-G': 0,
  'Low (0.35g)': -3.4,
  'Standard (1g)': -9.81,
  'Heavy (1.8g)': -17.6,
};

/**
 * Generates a deterministic scene manifest from a Phase 1 World record so
 * Phase 2 Three.js scenes can load worlds without schema migration.
 */
export function buildThreeSceneSpec(world: World): ThreeSceneSpec {
  const rimByAtmosphere: Record<World['environment']['atmosphere'], string> = {
    'Nebula Night': '#7c3aed',
    'Storm Dusk': '#6366f1',
    'Bioluminescent Mist': '#2dd4bf',
    'Solar Eclipse': '#f59e0b',
    'Sapphire Void': '#38bdf8',
    'Neon Twilight': '#3b82f6',
  };

  return {
    worldId: world.id,
    worldName: world.name,
    engineTarget: 'threejs-phase-2',
    sky: {
      hexColor: world.environment.skyColor,
      fogDensity: Number((world.environment.fogDensity * 0.025).toFixed(4)),
      hasRingedPlanet: world.environment.hasRingedPlanet,
      timeCycle: world.environment.timeCycle,
    },
    physics: {
      gravityY: GRAVITY_MAP[world.environment.gravity] ?? -9.81,
      preset: world.rules.physicsPreset,
      allowFlight: world.rules.allowFlight,
    },
    lighting: {
      ambientIntensity: world.environment.ambientLight,
      keyLightHex: '#e0e7ff',
      rimLightHex: rimByAtmosphere[world.environment.atmosphere] ?? '#7c3aed',
    },
    terrain: {
      preset: world.environment.terrain,
      weatherEnabled: world.rules.weatherEffects,
    },
    portalsEnabled: world.rules.allowPortals,
  };
}
