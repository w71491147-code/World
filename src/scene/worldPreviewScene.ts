import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { GraphicsQuality, World } from '../types/multiverse';
import { buildThreeSceneSpec } from '../services/threeSceneSpec';
import { detectMobileDevice, detectSoftwareGl } from '../utils/graphicsQuality';

export interface CameraSnapshot {
  position: [number, number, number];
  target: [number, number, number];
}

export interface WorldPreviewController {
  zoomBy: (deltaScale: number) => void;
  nudgeOrbit: (deltaAzimuth: number, deltaPolar: number) => void;
  resetView: () => void;
  getCameraState: () => CameraSnapshot;
  setVisible: (visible: boolean) => void;
  dispose: () => void;
}

export interface WorldPreviewOptions {
  quality: GraphicsQuality;
  performanceMode: boolean;
  initialCamera?: CameraSnapshot | null;
  onContextLost?: () => void;
  onContextRestored?: () => void;
}

interface QualityProfile {
  pixelRatio: number;
  antialias: boolean;
  shadows: boolean;
  shadowMapSize: number;
  texSize: number;
  bumpMap: boolean;
  islandRadialSegs: number;
  islandHeightSegs: number;
  islandCount: number;
  dualWaterfallLayer: boolean;
  waterfallMistCount: number;
  portalPointLight: boolean;
  citadelPointLight: boolean;
  starCount: number;
  cloudCount: number;
  highClouds: boolean;
  moteCount: number;
  nebulaAnimated: boolean;
  ringSegs: number;
  planetSegs: number;
  torusSegs: number;
  skySegs: number;
  extraHeroCrystals: number;
  useStandardTerrain: boolean;
}

interface FloatingBody {
  group: THREE.Group;
  baseY: number;
  amplitude: number;
  speed: number;
  phase: number;
}

interface MistSpriteInfo {
  sprite: THREE.Sprite;
  baseScale: number;
  baseY: number;
  speed: number;
  phase: number;
}

interface GlowSpriteInfo {
  sprite: THREE.Sprite;
  baseScale: number;
}

interface IslandPlacement {
  x: number;
  y: number;
  z: number;
  radius: number;
  depth: number;
  kind: 'hero' | 'portal' | 'satellite' | 'tiny';
}

// Keep 30 FPS ceiling across all presets to protect Android battery & thermals
const TARGET_FPS = 30;
const MIN_FRAME_MS = 1000 / TARGET_FPS;

// Reusable scratch objects to keep render loop allocation-free
const _scratchSpherical = new THREE.Spherical();
const _scratchOffset = new THREE.Vector3();
const _scratchDir = new THREE.Vector3();
const _scratchColor = new THREE.Color();
const _dummy = new THREE.Object3D();

function getQualityProfile(
  quality: GraphicsQuality,
  performanceMode: boolean,
  isMobile: boolean,
  isSoftwareGl: boolean,
): QualityProfile {
  if (quality === 'high') {
    return {
      pixelRatio: isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5),
      antialias: !isSoftwareGl,
      shadows: !isSoftwareGl && !performanceMode,
      shadowMapSize: isMobile ? 512 : 1024,
      texSize: 512,
      bumpMap: true,
      islandRadialSegs: 15,
      islandHeightSegs: 5,
      islandCount: 8,
      dualWaterfallLayer: true,
      waterfallMistCount: 3,
      portalPointLight: true,
      citadelPointLight: true,
      starCount: 360,
      cloudCount: 28,
      highClouds: true,
      moteCount: 76,
      nebulaAnimated: true,
      ringSegs: 44,
      planetSegs: 22,
      torusSegs: 32,
      skySegs: 20,
      extraHeroCrystals: 8,
      useStandardTerrain: true,
    };
  }
  if (quality === 'medium') {
    return {
      pixelRatio: isSoftwareGl ? 1 : isMobile ? 1.0 : Math.min(window.devicePixelRatio || 1, 1.25),
      antialias: !isSoftwareGl && !isMobile,
      shadows: false,
      shadowMapSize: 512,
      texSize: 256,
      bumpMap: true,
      islandRadialSegs: 12,
      islandHeightSegs: 4,
      islandCount: 7,
      dualWaterfallLayer: true,
      waterfallMistCount: 2,
      portalPointLight: true,
      citadelPointLight: false,
      starCount: 210,
      cloudCount: 20,
      highClouds: false,
      moteCount: 44,
      nebulaAnimated: true,
      ringSegs: 34,
      planetSegs: 18,
      torusSegs: 26,
      skySegs: 16,
      extraHeroCrystals: 5,
      useStandardTerrain: true,
    };
  }
  // Low (Default on Android phones)
  return {
    pixelRatio: isSoftwareGl ? 1 : performanceMode ? 0.75 : isMobile ? 0.9 : 1.0,
    antialias: false,
    shadows: false,
    shadowMapSize: 512,
    texSize: 128,
    bumpMap: false,
    islandRadialSegs: 9,
    islandHeightSegs: 3,
    islandCount: 6,
    dualWaterfallLayer: false,
    waterfallMistCount: 1,
    portalPointLight: false,
    citadelPointLight: false,
    starCount: 110,
    cloudCount: 14,
    highClouds: false,
    moteCount: 24,
    nebulaAnimated: false,
    ringSegs: 28,
    planetSegs: 14,
    torusSegs: 20,
    skySegs: 14,
    extraHeroCrystals: 3,
    useStandardTerrain: false,
  };
}

function createSeededRandom(seedText: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedText.length; i++) {
    h ^= seedText.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let state = h >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function parseHexSafe(hex: string | undefined, fallback: string): THREE.Color {
  try {
    return new THREE.Color(hex && /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : fallback);
  } catch {
    return new THREE.Color(fallback);
  }
}

function getTerrainPalette(world: World) {
  switch (world.environment.terrain) {
    case 'Obsidian Canyons':
      return {
        rock: 0x2b243b,
        rockWarm: 0x3b2d4f,
        rockDark: 0x130f1e,
        top: 0x3c3254,
        topHighlight: 0x5c4782,
        lip: 0x4b386c,
        accent: 0xa855f7,
        emissive: 0x7c3aed,
        metal: 0x2c2b45,
        foliage: 0x6d42b3,
        water: 0x9b87ff,
      };
    case 'Orbital Metropolis':
      return {
        rock: 0x34314f,
        rockWarm: 0x4a4068,
        rockDark: 0x15162a,
        top: 0x3b4d6e,
        topHighlight: 0x5973a1,
        lip: 0x425b78,
        accent: 0x8b5cf6,
        emissive: 0x38bdf8,
        metal: 0x465278,
        foliage: 0x6d4aff,
        water: 0x7dd3fc,
      };
    case 'Ancient Canopy':
      return {
        rock: 0x423846,
        rockWarm: 0x584952,
        rockDark: 0x1f1c28,
        top: 0x2d6960,
        topHighlight: 0x469682,
        lip: 0x2f7d68,
        accent: 0x2dd4bf,
        emissive: 0x14b8a6,
        metal: 0x3c5863,
        foliage: 0x249e8a,
        water: 0x67e8f9,
      };
    case 'Volcanic Spires':
      return {
        rock: 0x34262c,
        rockWarm: 0x4f3234,
        rockDark: 0x160f14,
        top: 0x442d34,
        topHighlight: 0x6e3a38,
        lip: 0x9a3412,
        accent: 0xf97316,
        emissive: 0xf59e0b,
        metal: 0x3f2e34,
        foliage: 0xc2410c,
        water: 0xfdba74,
      };
    case 'Crystal Observatory':
      return {
        rock: 0x303854,
        rockWarm: 0x485278,
        rockDark: 0x151a2e,
        top: 0x435682,
        topHighlight: 0x6b86bf,
        lip: 0x5173a8,
        accent: 0x38bdf8,
        emissive: 0x60a5fa,
        metal: 0x96a7cc,
        foliage: 0x38bdf8,
        water: 0x93c5fd,
      };
    case 'Floating Islands':
    default:
      return {
        rock: 0x453b52,
        rockWarm: 0x5d4c66,
        rockDark: 0x201b2c,
        top: 0x3d735c,
        topHighlight: 0x62a37c,
        lip: 0x387857,
        accent: 0x9f5cff,
        emissive: 0x7c3aed,
        metal: 0x4d5478,
        foliage: 0x7c4cc4,
        water: 0x8fd6ff,
      };
  }
}

function getLightingMoodMultipliers(mood: World['environment']['lightingMood']) {
  switch (mood) {
    case 'Noir':
      return { hemi: 0.62, key: 1.0, rim: 1.65, keyColor: 0xcbd5ff, exposure: 0.96 };
    case 'Radiant':
      return { hemi: 1.28, key: 1.95, rim: 1.2, keyColor: 0xfff0d4, exposure: 1.18 };
    case 'Ultraviolet':
      return { hemi: 0.92, key: 1.3, rim: 2.2, keyColor: 0xe6d6ff, exposure: 1.14 };
    case 'Eclipse':
      return { hemi: 0.58, key: 1.5, rim: 2.05, keyColor: 0xffcfa0, exposure: 1.0 };
    case 'Balanced':
    default:
      return { hemi: 0.98, key: 1.55, rim: 1.45, keyColor: 0xf6eeff, exposure: 1.1 };
  }
}

/** Multi-layered cliff strata texture with moss/mineral lip and vertical water stains */
function makeRockTexture(
  palette: ReturnType<typeof getTerrainPalette>,
  size: number,
  rand: () => number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const base = new THREE.Color(palette.rock);
    const warm = new THREE.Color(palette.rockWarm);
    const dark = new THREE.Color(palette.rockDark);
    const lip = new THREE.Color(palette.lip);

    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, `#${warm.getHexString()}`);
    grad.addColorStop(0.28, `#${base.getHexString()}`);
    grad.addColorStop(1, `#${dark.getHexString()}`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Sedimentary cliff bands
    const bands = Math.max(24, Math.floor(size / 5));
    for (let i = 0; i < bands; i++) {
      const y = rand() * size;
      const h = (1 + rand() * 3.8) * (size / 128);
      ctx.fillStyle =
        i % 3 === 0
          ? 'rgba(255,245,255,0.08)'
          : i % 2 === 0
            ? 'rgba(0,0,0,0.22)'
            : 'rgba(130,110,185,0.07)';
      ctx.fillRect(0, y, size, h);
    }

    // Cracked facets & vertical erosion streaks
    const facets = Math.max(60, Math.floor(size * 0.7));
    for (let i = 0; i < facets; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const w = (2 + rand() * 9) * (size / 128);
      const h = (2 + rand() * 11) * (size / 128);
      ctx.fillStyle = i % 4 === 0 ? 'rgba(255,255,255,0.07)' : 'rgba(10,6,20,0.18)';
      ctx.fillRect(x, y, w, h);
    }

    // Vertical dark fissure lines
    const cracks = Math.max(10, Math.floor(size / 16));
    ctx.strokeStyle = 'rgba(8,5,16,0.34)';
    ctx.lineWidth = Math.max(1, size / 180);
    for (let i = 0; i < cracks; i++) {
      let cx = rand() * size;
      let cy = rand() * size * 0.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      for (let s = 0; s < 5; s++) {
        cx += (rand() - 0.5) * size * 0.08;
        cy += size * (0.08 + rand() * 0.08);
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }

    // Moss / mineral overhang bleeding softly down top cliff rim
    const lipGrad = ctx.createLinearGradient(0, 0, 0, size * 0.22);
    lipGrad.addColorStop(0, `rgba(${Math.round(lip.r * 255)},${Math.round(lip.g * 255)},${Math.round(lip.b * 255)},0.78)`);
    lipGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = lipGrad;
    ctx.fillRect(0, 0, size, size * 0.22);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/** Matching rock bump/height map for oblique light carving on Medium & High */
function makeRockBumpTexture(size: number, rand: () => number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);
    const count = Math.floor(size * 0.9);
    for (let i = 0; i < count; i++) {
      const shade = 65 + Math.floor(rand() * 145);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(
        rand() * size,
        rand() * size,
        (3 + rand() * 10) * (size / 128),
        (1.5 + rand() * 5) * (size / 128),
      );
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/** Terrain-matched island top deck texture (meadow tufts, city grid, magma cracks, frost plates) */
function makeTopDeckTexture(
  terrain: World['environment']['terrain'],
  palette: ReturnType<typeof getTerrainPalette>,
  size: number,
  rand: () => number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const base = new THREE.Color(palette.top);
    const hi = new THREE.Color(palette.topHighlight);
    const accent = new THREE.Color(palette.accent);

    const radGrad = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.55);
    radGrad.addColorStop(0, `#${hi.getHexString()}`);
    radGrad.addColorStop(1, `#${base.getHexString()}`);
    ctx.fillStyle = radGrad;
    ctx.fillRect(0, 0, size, size);

    if (terrain === 'Orbital Metropolis') {
      ctx.strokeStyle = `rgba(${Math.round(accent.r * 255)},${Math.round(accent.g * 255)},255,0.28)`;
      ctx.lineWidth = Math.max(1, size / 180);
      const step = size / 10;
      for (let i = 0; i <= 10; i++) {
        ctx.beginPath();
        ctx.moveTo(i * step, 0);
        ctx.lineTo(i * step, size);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * step);
        ctx.lineTo(size, i * step);
        ctx.stroke();
      }
    } else if (terrain === 'Volcanic Spires') {
      ctx.strokeStyle = `rgba(${Math.round(accent.r * 255)},${Math.round(accent.g * 255)},20,0.48)`;
      ctx.lineWidth = Math.max(1.5, size / 128);
      for (let i = 0; i < 8; i++) {
        let cx = rand() * size;
        let cy = rand() * size;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        for (let s = 0; s < 5; s++) {
          cx += (rand() - 0.5) * size * 0.2;
          cy += (rand() - 0.5) * size * 0.2;
          ctx.lineTo(cx, cy);
        }
        ctx.stroke();
      }
    } else {
      // Organic moss/meadow speckles & pale stone patches
      const count = Math.floor(size * 0.95);
      for (let i = 0; i < count; i++) {
        ctx.fillStyle =
          i % 5 === 0
            ? 'rgba(220,255,235,0.12)'
            : i % 3 === 0
              ? 'rgba(15,28,22,0.14)'
              : `rgba(${Math.round(hi.r * 255)},${Math.round(hi.g * 255)},${Math.round(hi.b * 255)},0.22)`;
        const r = (1.5 + rand() * 5) * (size / 128);
        ctx.beginPath();
        ctx.arc(rand() * size, rand() * size, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Realistic cascading waterfall texture with foam streaks & soft edges */
function makeWaterfallTexture(waterHex: number, size: number): THREE.CanvasTexture {
  const w = Math.max(64, Math.floor(size / 2));
  const h = size;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, w, h);
    const wc = new THREE.Color(waterHex);
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, 'rgba(180,220,255,0)');
    grad.addColorStop(0.18, `rgba(${Math.round(wc.r * 255)},${Math.round(wc.g * 255)},255,0.42)`);
    grad.addColorStop(0.45, 'rgba(235,248,255,0.88)');
    grad.addColorStop(0.55, 'rgba(255,255,255,0.92)');
    grad.addColorStop(0.82, `rgba(${Math.round(wc.r * 255)},${Math.round(wc.g * 255)},255,0.42)`);
    grad.addColorStop(1, 'rgba(180,220,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Repeating bright foam curtains
    const streaks = 18;
    for (let i = 0; i < streaks; i++) {
      const x = w * 0.1 + (i * w * 0.8) / streaks;
      const sw = Math.max(1.2, (w / 42) * (0.7 + (i % 3) * 0.45));
      const y = (i * h * 0.27) % h;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.72)' : 'rgba(200,235,255,0.45)';
      ctx.fillRect(x, y, sw, h * 0.22);
      ctx.fillRect(x, (y + h * 0.5) % h, sw, h * 0.18);
    }

    // Subtle soft bottom fade so cascade dissolves cleanly into the mist
    ctx.globalCompositeOperation = 'destination-in';
    const mask = ctx.createLinearGradient(0, 0, 0, h);
    mask.addColorStop(0, 'rgba(255,255,255,0.95)');
    mask.addColorStop(0.75, 'rgba(255,255,255,0.88)');
    mask.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = mask;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makePlanetTexture(rimColor: THREE.Color, skyColor: THREE.Color, size: number): THREE.CanvasTexture {
  const w = Math.max(128, size);
  const h = Math.max(64, Math.floor(size / 2));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const base = skyColor.clone().lerp(rimColor, 0.5).lerp(new THREE.Color(0xdfd4fa), 0.42);
    ctx.fillStyle = `#${base.getHexString()}`;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 18; i++) {
      const y = (i / 18) * h;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(24,14,52,0.16)';
      ctx.fillRect(0, y, w, (2 + (i % 4) * 2.5) * (h / 128));
    }
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,248,255,0.12)' : 'rgba(25,15,52,0.22)';
      ctx.beginPath();
      ctx.arc(
        (i * 53 * (w / 256)) % w,
        h * 0.1 + ((i * 37 * (h / 128)) % (h * 0.8)),
        (3 + (i % 5) * 3.5) * (h / 128),
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRingTexture(accentHex: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 8;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const c = new THREE.Color(accentHex).lerp(new THREE.Color(0xf0e8ff), 0.55);
    for (let x = 0; x < 256; x++) {
      const t = x / 255;
      const edge = Math.sin(t * Math.PI);
      const band = 0.5 + 0.5 * Math.sin(t * 36) * Math.cos(t * 11);
      const gap = t > 0.54 && t < 0.6 ? 0.18 : 1;
      const a = Math.max(0, Math.min(1, edge * band * gap * 0.78));
      ctx.fillStyle = `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${a.toFixed(3)})`;
      ctx.fillRect(x, 0, 1, 8);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePortalVortexTexture(accentHex: number, size: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const half = size / 2;
    const c = new THREE.Color(accentHex);
    const grad = ctx.createRadialGradient(half, half, size * 0.04, half, half, half * 0.96);
    grad.addColorStop(0, 'rgba(255,255,255,0.98)');
    grad.addColorStop(0.24, `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},255,0.86)`);
    grad.addColorStop(0.65, 'rgba(92,38,198,0.58)');
    grad.addColorStop(0.88, 'rgba(135,220,255,0.92)');
    grad.addColorStop(1, 'rgba(135,220,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = Math.max(1.5, size / 70);
    for (let i = 0; i < 6; i++) {
      const start = (i * Math.PI * 2) / 6;
      ctx.beginPath();
      ctx.arc(half, half, half * (0.24 + i * 0.115), start, start + Math.PI * 0.92);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGlowHaloTexture(hex: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const c = new THREE.Color(hex);
    const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    grad.addColorStop(0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.22, `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},0.75)`);
    grad.addColorStop(0.55, `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},0.22)`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSoftMistTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(235,245,255,0.9)');
    grad.addColorStop(0.45, 'rgba(205,215,255,0.45)');
    grad.addColorStop(1, 'rgba(180,195,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createIslandGeometry(
  radius: number,
  depth: number,
  radialSegs: number,
  heightSegs: number,
  rand: () => number,
): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(radius, depth, radialSegs, heightSegs, false);
  geo.rotateX(Math.PI);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const normH = (y + depth / 2) / depth;
    const r = Math.hypot(x, z);
    if (normH > 0.96) {
      pos.setY(i, depth / 2 + (r < radius * 0.65 ? (rand() - 0.5) * 0.14 : 0));
      if (r > 0.01) {
        const edgeNoise = 0.88 + Math.sin(Math.atan2(z, x) * 5 + radius) * 0.12 + (rand() - 0.5) * 0.07;
        pos.setX(i, x * edgeNoise);
        pos.setZ(i, z * edgeNoise);
      }
    } else if (normH > 0.06) {
      const crag = 0.8 + Math.sin(Math.atan2(z, x) * 5 + normH * 4) * 0.14 + (rand() - 0.5) * 0.2;
      const shoulder = normH > 0.66 ? 1.08 : normH > 0.35 ? 0.92 : 0.72;
      pos.setX(i, x * crag * shoulder);
      pos.setZ(i, z * crag * shoulder);
      pos.setY(i, y + (rand() - 0.5) * depth * 0.05);
    } else {
      pos.setX(i, x + (rand() - 0.5) * radius * 0.1);
      pos.setZ(i, z + (rand() - 0.5) * radius * 0.1);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/** Cinematic GLSL sky dome with diagonal nebula ribbon and planet/solar horizon glow */
function buildSkyDome(
  skyColor: THREE.Color,
  horizonColor: THREE.Color,
  rimColor: THREE.Color,
  skySegs: number,
): { mesh: THREE.Mesh; uniforms: { uTime: { value: number } } } {
  const uniforms = {
    uTopColor: { value: skyColor.clone().multiplyScalar(0.45) },
    uMidColor: { value: skyColor.clone().lerp(rimColor, 0.36) },
    uHorizonColor: { value: horizonColor.clone() },
    uBottomColor: { value: skyColor.clone().lerp(horizonColor, 0.4).multiplyScalar(0.55) },
    uNebulaColor: { value: rimColor.clone().lerp(new THREE.Color(0xc4b5fd), 0.38) },
    uSunDir: { value: new THREE.Vector3(17, 13.5, -36).normalize() },
    uTime: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uBottomColor;
      uniform vec3 uNebulaColor;
      uniform vec3 uSunDir;
      uniform float uTime;
      varying vec3 vWorldDir;

      void main() {
        float h = vWorldDir.y;
        vec3 col;
        if (h >= 0.0) {
          vec3 midBlend = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.36, h));
          col = mix(midBlend, uTopColor, smoothstep(0.28, 0.88, h));
        } else {
          col = mix(uHorizonColor, uBottomColor, smoothstep(0.0, 0.55, -h));
        }

        // Subtle diagonal cosmic nebula / aurora ribbon
        float band = exp(-pow((vWorldDir.y - 0.18 - vWorldDir.x * 0.25) * 3.6, 2.0));
        float wave = 0.55 + 0.45 * sin(vWorldDir.x * 5.2 + vWorldDir.z * 3.4 + uTime * 0.22);
        col += uNebulaColor * band * wave * 0.18 * smoothstep(-0.1, 0.15, h);

        // Soft glowing atmospheric halo behind the distant planet/moon
        float sunDot = max(0.0, dot(vWorldDir, uSunDir));
        col += uNebulaColor * pow(sunDot, 10.0) * 0.34;
        col += vec3(0.92, 0.9, 1.0) * pow(sunDot, 42.0) * 0.26;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return {
    mesh: new THREE.Mesh(new THREE.SphereGeometry(92, skySegs, Math.max(8, skySegs - 4)), mat),
    uniforms,
  };
}

function buildCitadelStructure(
  terrain: World['environment']['terrain'],
  metalMat: THREE.Material,
  stoneMat: THREE.Material,
  glowMat: THREE.Material,
  crystalMat: THREE.Material,
  haloTex: THREE.CanvasTexture,
  accentHex: number,
  castShadow: boolean,
  torusSegs: number,
  rand: () => number,
): { group: THREE.Group; spinParts: THREE.Object3D[]; glowSprites: GlowSpriteInfo[] } {
  const group = new THREE.Group();
  const spinParts: THREE.Object3D[] = [];
  const glowSprites: GlowSpriteInfo[] = [];

  const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 0.46, 8), stoneMat);
  basePlate.position.y = 0.28;
  group.add(basePlate);

  const makeGlowSprite = (x: number, y: number, z: number, scale: number, opacity: number) => {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: haloTex,
        color: new THREE.Color(accentHex).lerp(new THREE.Color(0xffffff), 0.35),
        transparent: true,
        opacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    sprite.position.set(x, y, z);
    sprite.scale.set(scale, scale, 1);
    group.add(sprite);
    glowSprites.push({ sprite, baseScale: scale });
  };

  if (terrain === 'Orbital Metropolis') {
    const towerSpecs = [
      { x: 0, z: 0, r: 0.72, h: 4.8, spire: true },
      { x: -1.35, z: -0.45, r: 0.44, h: 2.8, spire: true },
      { x: 1.25, z: -0.55, r: 0.42, h: 3.1, spire: true },
      { x: -0.85, z: 1.05, r: 0.36, h: 2.0, spire: false },
      { x: 0.95, z: 0.92, r: 0.34, h: 2.2, spire: false },
    ];
    for (const spec of towerSpecs) {
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(spec.r * 0.78, spec.r, spec.h, 6),
        metalMat,
      );
      body.position.set(spec.x, 0.46 + spec.h / 2, spec.z);
      body.castShadow = castShadow;
      group.add(body);

      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(spec.r * 0.85, spec.r * 0.85, 0.14, 6),
        glowMat,
      );
      band.position.set(spec.x, 0.46 + spec.h * 0.72, spec.z);
      group.add(band);

      if (spec.spire) {
        const needle = new THREE.Mesh(
          new THREE.ConeGeometry(spec.r * 0.48, spec.h * 0.48, 5),
          metalMat,
        );
        needle.position.set(spec.x, 0.46 + spec.h + spec.h * 0.24, spec.z);
        group.add(needle);
      }
    }
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.22, 10.5, 6),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(accentHex).lerp(new THREE.Color(0xffffff), 0.45),
        transparent: true,
        opacity: 0.58,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    beam.position.set(0, 8.2, 0);
    group.add(beam);
    makeGlowSprite(0, 3.8, 0, 5.2, 0.58);
  } else if (terrain === 'Crystal Observatory') {
    const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.08, 6, torusSegs), metalMat);
    ringOuter.position.y = 3.1;
    ringOuter.rotation.x = Math.PI * 0.22;
    group.add(ringOuter);
    spinParts.push(ringOuter);

    const ringInner = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.06, 6, Math.max(16, torusSegs - 4)), glowMat);
    ringInner.position.y = 3.1;
    ringInner.rotation.y = Math.PI * 0.35;
    group.add(ringInner);
    spinParts.push(ringInner);

    const coreOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.76, 0), crystalMat);
    coreOrb.position.y = 3.1;
    group.add(coreOrb);
    spinParts.push(coreOrb);
    makeGlowSprite(0, 3.1, 0, 4.6, 0.65);

    const shardGeo = new THREE.OctahedronGeometry(0.54, 0);
    const shards = new THREE.InstancedMesh(shardGeo, crystalMat, 6);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      _dummy.position.set(Math.cos(a) * 1.9, 1.45, Math.sin(a) * 1.9);
      _dummy.rotation.set(0, a, (rand() - 0.5) * 0.25);
      _dummy.scale.set(0.55, 2.2 + rand() * 0.85, 0.55);
      _dummy.updateMatrix();
      shards.setMatrixAt(i, _dummy.matrix);
    }
    shards.instanceMatrix.needsUpdate = true;
    shards.computeBoundingSphere();
    group.add(shards);
  } else if (terrain === 'Volcanic Spires' || terrain === 'Obsidian Canyons') {
    const spireGeo = new THREE.ConeGeometry(1, 1, 5);
    const spires = new THREE.InstancedMesh(spireGeo, stoneMat, 6);
    for (let i = 0; i < 6; i++) {
      const isCenter = i === 0;
      const a = (i / 5) * Math.PI * 2 + rand() * 0.3;
      const d = isCenter ? 0 : 1.15 + rand() * 1.05;
      const h = isCenter ? 5.5 : 2.1 + rand() * 2.1;
      const r = isCenter ? 1.1 : 0.45 + rand() * 0.38;
      _dummy.position.set(Math.cos(a) * d, 0.3 + h / 2, Math.sin(a) * d);
      _dummy.rotation.set((rand() - 0.5) * 0.12, rand() * Math.PI, (rand() - 0.5) * 0.12);
      _dummy.scale.set(r, h, r);
      _dummy.updateMatrix();
      spires.setMatrixAt(i, _dummy.matrix);
    }
    spires.instanceMatrix.needsUpdate = true;
    spires.computeBoundingSphere();
    spires.castShadow = castShadow;
    group.add(spires);

    const coreCrown = new THREE.Mesh(new THREE.OctahedronGeometry(0.52, 0), glowMat);
    coreCrown.position.y = 4.9;
    group.add(coreCrown);
    spinParts.push(coreCrown);
    makeGlowSprite(0, 4.9, 0, 4.2, 0.62);
  } else {
    const sanctum = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.8, 0.88, 7), stoneMat);
    sanctum.position.y = 0.72;
    group.add(sanctum);

    const pillarGeo = new THREE.CylinderGeometry(0.16, 0.22, 2.2, 5);
    const pillars = new THREE.InstancedMesh(pillarGeo, metalMat, 4);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      _dummy.position.set(Math.cos(a) * 1.35, 1.8, Math.sin(a) * 1.35);
      _dummy.rotation.set(0, a, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      pillars.setMatrixAt(i, _dummy.matrix);
    }
    pillars.instanceMatrix.needsUpdate = true;
    pillars.computeBoundingSphere();
    group.add(pillars);

    const crownRing = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.12, 6, Math.max(18, torusSegs - 4)), metalMat);
    crownRing.rotation.x = Math.PI / 2;
    crownRing.position.y = 2.9;
    group.add(crownRing);

    const floatingCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), crystalMat);
    floatingCrystal.scale.set(0.85, 1.65, 0.85);
    floatingCrystal.position.y = 4.05;
    group.add(floatingCrystal);
    spinParts.push(floatingCrystal);
    makeGlowSprite(0, 4.05, 0, 4.4, 0.62);
  }

  return { group, spinParts, glowSprites };
}

function buildPortalGate(
  metalMat: THREE.Material,
  glowMat: THREE.Material,
  vortexTex: THREE.CanvasTexture,
  haloTex: THREE.CanvasTexture,
  accentHex: number,
  castShadow: boolean,
  torusSegs: number,
  dualLayer: boolean,
): { group: THREE.Group; spinParts: THREE.Object3D[]; glowSprites: GlowSpriteInfo[] } {
  const group = new THREE.Group();
  const spinParts: THREE.Object3D[] = [];
  const glowSprites: GlowSpriteInfo[] = [];

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.42, 1.8), metalMat);
  plinth.position.y = 0.3;
  group.add(plinth);

  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.24, 8, torusSegs), metalMat);
  outerRing.position.y = 2.05;
  outerRing.castShadow = castShadow;
  group.add(outerRing);

  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.08, 6, Math.max(18, torusSegs - 4)), glowMat);
  innerRing.position.y = 2.05;
  group.add(innerRing);
  spinParts.push(innerRing);

  const nodeGeo = new THREE.BoxGeometry(0.28, 0.4, 0.36);
  const nodes = new THREE.InstancedMesh(nodeGeo, metalMat, 6);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    _dummy.position.set(Math.cos(a) * 1.65, 2.05 + Math.sin(a) * 1.65, 0);
    _dummy.rotation.set(0, 0, a + Math.PI / 2);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    nodes.setMatrixAt(i, _dummy.matrix);
  }
  nodes.instanceMatrix.needsUpdate = true;
  nodes.computeBoundingSphere();
  group.add(nodes);

  // Additive portal vortex core
  const vortexMat = new THREE.MeshBasicMaterial({
    map: vortexTex,
    transparent: true,
    opacity: 0.94,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    color: new THREE.Color(accentHex).lerp(new THREE.Color(0xffffff), 0.38),
  });
  const vortex = new THREE.Mesh(new THREE.CircleGeometry(1.36, Math.max(16, torusSegs - 6)), vortexMat);
  vortex.position.y = 2.05;
  group.add(vortex);
  spinParts.push(vortex);

  if (dualLayer) {
    const innerVortex = new THREE.Mesh(
      new THREE.CircleGeometry(1.08, Math.max(14, torusSegs - 8)),
      vortexMat.clone(),
    );
    innerVortex.position.set(0, 2.05, 0.04);
    group.add(innerVortex);
    spinParts.push(innerVortex);
  }

  // Soft corona halo sprite behind portal gate (cheap cinematic bloom substitute)
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: haloTex,
      color: new THREE.Color(accentHex).lerp(new THREE.Color(0x90d5ff), 0.32),
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  halo.position.set(0, 2.05, -0.15);
  halo.scale.set(6.2, 6.2, 1);
  group.add(halo);
  glowSprites.push({ sprite: halo, baseScale: 6.2 });

  return { group, spinParts, glowSprites };
}

function addWaterfallAssembly(
  parent: THREE.Group,
  x: number,
  topY: number,
  z: number,
  width: number,
  height: number,
  waterfallMat: THREE.MeshBasicMaterial,
  waterfallMatSecondary: THREE.MeshBasicMaterial | null,
  mistTex: THREE.CanvasTexture,
  mistCount: number,
  mistList: MistSpriteInfo[],
  rotX = -0.05,
) {
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(width, height), waterfallMat);
  sheet.position.set(x, topY - height / 2, z);
  sheet.rotation.x = rotX;
  parent.add(sheet);

  if (waterfallMatSecondary) {
    const sheet2 = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.78, height * 0.96), waterfallMatSecondary);
    sheet2.position.set(x, topY - height / 2 + 0.08, z + 0.08);
    sheet2.rotation.x = rotX;
    parent.add(sheet2);
  }

  // Foam crest cap where water spills off the island lip
  const crest = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: mistTex,
      color: 0xeef6ff,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
    }),
  );
  crest.position.set(x, topY + 0.02, z + 0.05);
  crest.scale.set(width * 1.65, width * 0.85, 1);
  parent.add(crest);

  // Soft animated mist spray clouds dissolving at the bottom of the waterfall
  for (let i = 0; i < mistCount; i++) {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: mistTex,
        color: 0xe4eaff,
        transparent: true,
        opacity: 0.48 - i * 0.09,
        depthWrite: false,
      }),
    );
    const scale = width * (2.1 + i * 0.65);
    const baseY = topY - height + 0.35 + i * 0.55;
    sprite.position.set(x + (i - (mistCount - 1) / 2) * width * 0.45, baseY, z + 0.16 + i * 0.08);
    sprite.scale.set(scale, scale * 0.65, 1);
    parent.add(sprite);
    mistList.push({
      sprite,
      baseScale: scale,
      baseY,
      speed: 1.15 + i * 0.3,
      phase: i * 1.7 + x,
    });
  }
}

export function mountWorldPreviewScene(
  container: HTMLElement,
  world: World,
  options: WorldPreviewOptions,
): WorldPreviewController {
  const { quality, performanceMode, initialCamera } = options;
  const spec = buildThreeSceneSpec(world);
  const rand = createSeededRandom(`${world.id}:${world.name}:${world.environment.terrain}`);
  const isSoftwareGl = detectSoftwareGl();
  const isMobile = detectMobileDevice();
  const profile = getQualityProfile(quality, performanceMode, isMobile, isSoftwareGl);

  const width = Math.max(1, container.clientWidth);
  const height = Math.max(1, container.clientHeight);

  const renderer = new THREE.WebGLRenderer({
    antialias: profile.antialias,
    powerPreference: quality === 'low' ? 'low-power' : 'high-performance',
    stencil: false,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const moodMul = getLightingMoodMultipliers(world.environment.lightingMood);
  renderer.toneMappingExposure = moodMul.exposure;
  renderer.setPixelRatio(profile.pixelRatio);
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = profile.shadows;
  if (profile.shadows) {
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.touchAction = 'none';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const palette = getTerrainPalette(world);
  const skyColor = parseHexSafe(world.environment.skyColor, '#140f2c');
  const rimColor = parseHexSafe(spec.lighting.rimLightHex, '#7c3aed');
  const horizonColor = skyColor.clone().lerp(rimColor, 0.36).lerp(new THREE.Color(0xa694d4), 0.25);
  scene.background = horizonColor;

  const fogFactor = THREE.MathUtils.clamp(0.004 + world.environment.fogDensity * 0.022, 0.004, 0.03);
  scene.fog = new THREE.FogExp2(horizonColor.getHex(), fogFactor);

  // Studio PMREM reflections for metallic citadel towers, observatory rings, and crystals
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(44, width / height, 0.4, 155);
  const defaultCameraPos = new THREE.Vector3(0, 7.6, 22.5);
  const defaultTarget = new THREE.Vector3(0, 0.9, 0);
  if (initialCamera) {
    camera.position.set(...initialCamera.position);
  } else {
    camera.position.copy(defaultCameraPos);
  }

  const controls = new OrbitControls(camera, renderer.domElement);
  if (initialCamera) {
    controls.target.set(...initialCamera.target);
  } else {
    controls.target.copy(defaultTarget);
  }
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.14;
  controls.enablePan = false;
  controls.rotateSpeed = 0.85;
  controls.zoomSpeed = 1.05;
  controls.minDistance = 8.5;
  controls.maxDistance = 42;
  controls.minPolarAngle = 0.24;
  controls.maxPolarAngle = Math.PI * 0.62;
  controls.touches = {
    ONE: THREE.TOUCH.ROTATE,
    TWO: THREE.TOUCH.DOLLY_ROTATE,
  };
  controls.update();

  // Atmospheric 3-point lighting rig
  const ambientFactor = THREE.MathUtils.clamp(world.environment.ambientLight, 0.2, 1.5);
  scene.add(
    new THREE.HemisphereLight(
      skyColor.clone().lerp(new THREE.Color(0xcbd7ff), 0.62).getHex(),
      palette.rockDark,
      moodMul.hemi * (0.62 + ambientFactor * 0.55),
    ),
  );

  const keyLight = new THREE.DirectionalLight(
    moodMul.keyColor,
    moodMul.key * (0.7 + ambientFactor * 0.45),
  );
  keyLight.position.set(16, 24, 14);
  if (profile.shadows) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(profile.shadowMapSize, profile.shadowMapSize);
    keyLight.shadow.camera.near = 4;
    keyLight.shadow.camera.far = 55;
    const d = 16;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0006;
    keyLight.shadow.normalBias = 0.03;
  }
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(rimColor.getHex(), moodMul.rim);
  rimLight.position.set(-18, 9, -15);
  scene.add(rimLight);

  // Cinematic sky dome with diagonal nebula & horizon glow
  const sky = buildSkyDome(skyColor, horizonColor, rimColor, profile.skySegs);
  scene.add(sky.mesh);

  // Multi-colored starfield (vertexColors: ice blue, warm white, soft violet)
  const starPositions = new Float32Array(profile.starCount * 3);
  const starColors = new Float32Array(profile.starCount * 3);
  for (let i = 0; i < profile.starCount; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(rand() * 0.92 + 0.04);
    const r = 68 + rand() * 15;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi);
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const tint = i % 3 === 0 ? 0xcce8ff : i % 3 === 1 ? 0xf8f2ff : 0xd9bfff;
    _scratchColor.setHex(tint);
    starColors[i * 3] = _scratchColor.r;
    starColors[i * 3 + 1] = _scratchColor.g;
    starColors[i * 3 + 2] = _scratchColor.b;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
  const starMat = new THREE.PointsMaterial({
    size: quality === 'high' ? 0.56 : 0.48,
    vertexColors: true,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    fog: false,
  });
  scene.add(new THREE.Points(starGeo, starMat));

  // Distant planet/moon with soft atmospheric rim glow shell + optional rings
  const planetTex = makePlanetTexture(rimColor, skyColor, profile.texSize);
  const planetGroup = new THREE.Group();
  planetGroup.position.set(17, 13.5, -36);
  const planetMesh = new THREE.Mesh(
    new THREE.SphereGeometry(5.6, profile.planetSegs, Math.max(10, profile.planetSegs - 4)),
    new THREE.MeshLambertMaterial({
      map: planetTex,
      emissive: horizonColor.clone().multiplyScalar(0.32),
      fog: false,
    }),
  );
  planetGroup.add(planetMesh);

  // Subtle atmospheric planet rim glow
  planetGroup.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(6.15, profile.planetSegs, Math.max(10, profile.planetSegs - 4)),
      new THREE.MeshBasicMaterial({
        color: rimColor.clone().lerp(new THREE.Color(0xe0d4ff), 0.4),
        transparent: true,
        opacity: 0.2,
        side: THREE.BackSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false,
      }),
    ),
  );

  let ringTex: THREE.CanvasTexture | null = null;
  if (world.environment.hasRingedPlanet) {
    ringTex = makeRingTexture(palette.accent);
    const ringGeo = new THREE.RingGeometry(7.2, 11.4, profile.ringSegs);
    const pos = ringGeo.attributes.position;
    const uv = ringGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const dist = Math.hypot(pos.getX(i), pos.getY(i));
      uv.setXY(i, (dist - 7.2) / (11.4 - 7.2), 0.5);
    }
    const ring = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({
        map: ringTex,
        transparent: true,
        opacity: 0.82,
        side: THREE.DoubleSide,
        depthWrite: false,
        fog: false,
      }),
    );
    ring.rotation.x = Math.PI * 0.42;
    ring.rotation.y = Math.PI * 0.16;
    planetGroup.add(ring);
  }
  scene.add(planetGroup);

  // Realistic procedural terrain textures
  const rockTex = makeRockTexture(palette, profile.texSize, rand);
  const topTex = makeTopDeckTexture(world.environment.terrain, palette, profile.texSize, rand);
  const rockBumpTex = profile.bumpMap ? makeRockBumpTexture(Math.min(256, profile.texSize), rand) : null;
  const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  rockTex.anisotropy = maxAniso;
  topTex.anisotropy = maxAniso;

  const rockMat = profile.useStandardTerrain
    ? new THREE.MeshStandardMaterial({
        map: rockTex,
        bumpMap: rockBumpTex,
        bumpScale: 0.18,
        roughness: 0.86,
        metalness: 0.08,
        flatShading: true,
      })
    : new THREE.MeshLambertMaterial({ map: rockTex, flatShading: true });

  const topMat = profile.useStandardTerrain
    ? new THREE.MeshStandardMaterial({
        map: topTex,
        roughness: 0.78,
        metalness: 0.06,
        flatShading: true,
      })
    : new THREE.MeshLambertMaterial({ map: topTex, flatShading: true });

  const metalMat = new THREE.MeshStandardMaterial({
    color: palette.metal,
    roughness: 0.32,
    metalness: 0.82,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: palette.accent,
    emissive: palette.emissive,
    emissiveIntensity: 1.9,
    roughness: 0.22,
    metalness: 0.2,
  });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(palette.accent).lerp(new THREE.Color(0xeef6ff), 0.45),
    emissive: palette.emissive,
    emissiveIntensity: 0.72,
    roughness: 0.14,
    metalness: 0.2,
    transparent: true,
    opacity: 0.9,
  });
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x3b2d3b });
  const foliageMat = new THREE.MeshLambertMaterial({ color: palette.foliage, flatShading: true });

  // Waterfall, glow halo, and mist textures
  const waterfallTex = makeWaterfallTexture(palette.water, Math.min(256, profile.texSize));
  const waterfallMat = new THREE.MeshBasicMaterial({
    map: waterfallTex,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const waterfallTex2 = profile.dualWaterfallLayer
    ? makeWaterfallTexture(palette.accent, Math.min(256, profile.texSize))
    : null;
  const waterfallMat2 = waterfallTex2
    ? new THREE.MeshBasicMaterial({
        map: waterfallTex2,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    : null;
  const mistTex = makeSoftMistTexture();
  const haloTex = makeGlowHaloTexture(palette.accent);

  // Shared geometries for batched instancing
  const sharedChunkGeo = new THREE.DodecahedronGeometry(1, 0);
  const sharedVeinGeo = new THREE.OctahedronGeometry(1, 0);
  const sharedTrunkGeo = new THREE.CylinderGeometry(0.08, 0.16, 1.2, 5);
  const sharedCanopyGeo = new THREE.DodecahedronGeometry(0.55, 0);

  // Island placements scaled by quality preset
  const allPlacements: IslandPlacement[] = [
    { x: 0, y: 0.2, z: 0, radius: 4.9, depth: 7.2, kind: 'hero' },
    { x: 7.8, y: -0.7, z: 1.6, radius: 2.8, depth: 4.6, kind: 'portal' },
    { x: -7.5, y: -0.5, z: 1.2, radius: 2.6, depth: 4.4, kind: 'satellite' },
    { x: -4.1, y: -2.2, z: 6.1, radius: 1.7, depth: 2.9, kind: 'satellite' },
    { x: 4.6, y: -1.9, z: 6.4, radius: 1.85, depth: 3.2, kind: 'satellite' },
    { x: -8.2, y: 3.1, z: -5.8, radius: 1.45, depth: 2.5, kind: 'tiny' },
    { x: 9.1, y: 2.8, z: -5.4, radius: 1.55, depth: 2.7, kind: 'tiny' },
    { x: 0.4, y: -3.8, z: 9.1, radius: 0.92, depth: 1.75, kind: 'tiny' },
  ];
  const placements = allPlacements.slice(0, profile.islandCount);

  const floatingBodies: FloatingBody[] = [];
  const spinParts: THREE.Object3D[] = [];
  const glowSprites: GlowSpriteInfo[] = [];
  const mistSprites: MistSpriteInfo[] = [];
  let portalLight: THREE.PointLight | null = null;
  let citadelLight: THREE.PointLight | null = null;
  let vortexTex: THREE.CanvasTexture | null = null;

  placements.forEach((p, idx) => {
    const island = new THREE.Group();
    island.position.set(p.x, p.y, p.z);

    const rockGeo = createIslandGeometry(
      p.radius,
      p.depth,
      profile.islandRadialSegs,
      profile.islandHeightSegs,
      rand,
    );
    const rockMesh = new THREE.Mesh(rockGeo, rockMat);
    rockMesh.position.y = -p.depth / 2;
    rockMesh.receiveShadow = profile.shadows;
    rockMesh.castShadow = profile.shadows && p.kind !== 'tiny';
    island.add(rockMesh);

    const capGeo = new THREE.CylinderGeometry(
      p.radius * 0.96,
      p.radius * 1.01,
      Math.max(0.28, p.radius * 0.09),
      profile.islandRadialSegs,
    );
    const capMesh = new THREE.Mesh(capGeo, topMat);
    capMesh.position.y = 0.08;
    capMesh.receiveShadow = profile.shadows;
    island.add(capMesh);

    if (p.kind === 'hero' || p.kind === 'portal') {
      const chunkCount = p.kind === 'hero' ? 4 : 2;
      const chunks = new THREE.InstancedMesh(sharedChunkGeo, rockMat, chunkCount);
      for (let i = 0; i < chunkCount; i++) {
        const a = (i / chunkCount) * Math.PI * 2 + rand() * 0.45;
        const d = p.radius * (0.5 + rand() * 0.24);
        const s = p.radius * 0.22;
        _dummy.position.set(Math.cos(a) * d, -p.depth * (0.28 + rand() * 0.24), Math.sin(a) * d);
        _dummy.scale.set(s * (0.8 + rand() * 0.55), s * (1.2 + rand() * 0.8), s * (0.8 + rand() * 0.55));
        _dummy.rotation.set(rand(), rand(), rand());
        _dummy.updateMatrix();
        chunks.setMatrixAt(i, _dummy.matrix);
      }
      chunks.instanceMatrix.needsUpdate = true;
      chunks.computeBoundingSphere();
      island.add(chunks);

      const veinCount = p.kind === 'hero' ? 4 : 2;
      const veins = new THREE.InstancedMesh(sharedVeinGeo, glowMat, veinCount);
      for (let i = 0; i < veinCount; i++) {
        const a = (i / veinCount) * Math.PI * 2 + 0.35;
        const s = p.radius * 0.07;
        _dummy.position.set(Math.cos(a) * p.radius * 0.8, -p.depth * 0.22, Math.sin(a) * p.radius * 0.8);
        _dummy.scale.set(s * 0.82, s * 2.0, s * 0.82);
        _dummy.rotation.set(0, a, 0);
        _dummy.updateMatrix();
        veins.setMatrixAt(i, _dummy.matrix);
      }
      veins.instanceMatrix.needsUpdate = true;
      veins.computeBoundingSphere();
      island.add(veins);
    }

    if (p.kind === 'hero') {
      const citadel = buildCitadelStructure(
        world.environment.terrain,
        metalMat,
        rockMat,
        glowMat,
        crystalMat,
        haloTex,
        palette.accent,
        profile.shadows,
        profile.torusSegs,
        rand,
      );
      island.add(citadel.group);
      spinParts.push(...citadel.spinParts);
      glowSprites.push(...citadel.glowSprites);

      if (profile.citadelPointLight) {
        citadelLight = new THREE.PointLight(palette.emissive, 2.2, 14, 2);
        citadelLight.position.set(0, 3.8, 0.8);
        island.add(citadelLight);
      }

      // Instanced glowing surface crystal clusters around the sanctuary rim
      if (profile.extraHeroCrystals > 0) {
        const crystals = new THREE.InstancedMesh(sharedVeinGeo, crystalMat, profile.extraHeroCrystals);
        for (let i = 0; i < profile.extraHeroCrystals; i++) {
          const a = (i / profile.extraHeroCrystals) * Math.PI * 2 + 0.25;
          const d = 2.95 + rand() * 0.95;
          const h = 0.55 + rand() * 0.65;
          _dummy.position.set(Math.cos(a) * d, 0.16 + h * 0.55, Math.sin(a) * d);
          _dummy.rotation.set((rand() - 0.5) * 0.25, a, (rand() - 0.5) * 0.25);
          _dummy.scale.set(0.22 + rand() * 0.14, h, 0.22 + rand() * 0.14);
          _dummy.updateMatrix();
          crystals.setMatrixAt(i, _dummy.matrix);
        }
        crystals.instanceMatrix.needsUpdate = true;
        crystals.computeBoundingSphere();
        island.add(crystals);
      }

      // Instanced hero-island trees (trunk + 2 canopy tiers)
      const treeCount = 4;
      const trunks = new THREE.InstancedMesh(sharedTrunkGeo, trunkMat, treeCount);
      const canopies = new THREE.InstancedMesh(sharedCanopyGeo, foliageMat, treeCount * 2);
      for (let i = 0; i < treeCount; i++) {
        const a = i * 1.55 + 0.6;
        const tx = Math.cos(a) * 3.7;
        const tz = Math.sin(a) * 3.7;
        const sc = 0.78 + rand() * 0.26;
        _dummy.position.set(tx, 0.18 + 0.6 * sc, tz);
        _dummy.rotation.set(0, a, (rand() - 0.5) * 0.14);
        _dummy.scale.set(sc, sc, sc);
        _dummy.updateMatrix();
        trunks.setMatrixAt(i, _dummy.matrix);

        _dummy.position.set(tx, 0.18 + 1.32 * sc, tz);
        _dummy.rotation.set(0, a, 0);
        _dummy.scale.set(1.25 * sc, 0.68 * sc, 1.1 * sc);
        _dummy.updateMatrix();
        canopies.setMatrixAt(i * 2, _dummy.matrix);

        _dummy.position.set(tx + 0.3 * sc, 0.18 + 1.15 * sc, tz + 0.16 * sc);
        _dummy.scale.set(0.76 * sc, 0.48 * sc, 0.74 * sc);
        _dummy.updateMatrix();
        canopies.setMatrixAt(i * 2 + 1, _dummy.matrix);
      }
      trunks.instanceMatrix.needsUpdate = true;
      trunks.computeBoundingSphere();
      canopies.instanceMatrix.needsUpdate = true;
      canopies.computeBoundingSphere();
      island.add(trunks);
      island.add(canopies);

      addWaterfallAssembly(
        island,
        0.35,
        0.08,
        p.radius * 0.92,
        1.5,
        7.3,
        waterfallMat,
        waterfallMat2,
        mistTex,
        profile.waterfallMistCount,
        mistSprites,
      );
    } else if (p.kind === 'portal') {
      if (world.rules.allowPortals) {
        vortexTex = makePortalVortexTexture(palette.accent, Math.min(256, profile.texSize));
        const gate = buildPortalGate(
          metalMat,
          glowMat,
          vortexTex,
          haloTex,
          palette.accent,
          profile.shadows,
          profile.torusSegs,
          quality !== 'low',
        );
        gate.group.position.set(0, 0.18, 0);
        gate.group.rotation.y = -0.45;
        island.add(gate.group);
        spinParts.push(...gate.spinParts);
        glowSprites.push(...gate.glowSprites);

        if (profile.portalPointLight) {
          portalLight = new THREE.PointLight(palette.accent, 2.8, 13, 2);
          portalLight.position.set(0, 2.4, 0.65);
          island.add(portalLight);
        }
      } else {
        const shard = new THREE.Mesh(sharedVeinGeo, crystalMat);
        shard.scale.set(0.62, 1.9, 0.62);
        shard.position.y = 1.6;
        island.add(shard);
        spinParts.push(shard);
      }

      addWaterfallAssembly(
        island,
        0.55,
        0.08,
        p.radius * 0.88,
        0.72,
        4.7,
        waterfallMat,
        waterfallMat2,
        mistTex,
        Math.max(1, profile.waterfallMistCount - 1),
        mistSprites,
      );
    } else if (p.kind === 'satellite') {
      const sc = 0.8 + rand() * 0.3;
      const trunk = new THREE.Mesh(sharedTrunkGeo, trunkMat);
      trunk.position.set(0, 0.16 + 0.6 * sc, 0);
      trunk.scale.setScalar(sc);
      island.add(trunk);

      const crown = new THREE.Mesh(sharedCanopyGeo, foliageMat);
      crown.position.set(0, 0.16 + 1.32 * sc, 0);
      crown.scale.set(1.28 * sc, 0.72 * sc, 1.15 * sc);
      island.add(crown);

      if (idx === 2) {
        addWaterfallAssembly(
          island,
          -0.2,
          0.06,
          p.radius * 0.9,
          0.62,
          4.2,
          waterfallMat,
          waterfallMat2,
          mistTex,
          1,
          mistSprites,
        );
      }
    }

    scene.add(island);
    floatingBodies.push({
      group: island,
      baseY: p.y,
      amplitude: p.kind === 'hero' ? 0.14 : 0.2 + (idx % 3) * 0.08,
      speed: 0.52 + rand() * 0.3,
      phase: idx * 1.15,
    });
  });

  // Slender arched energy bridges linking hero island to flanking realms
  const bridgeMat = new THREE.MeshStandardMaterial({
    color: palette.metal,
    emissive: palette.emissive,
    emissiveIntensity: 0.32,
    roughness: 0.45,
    metalness: 0.68,
  });
  const addBridge = (start: THREE.Vector3, end: THREE.Vector3) => {
    const mid = start.clone().lerp(end, 0.5);
    mid.y += 0.52;
    const curve = new THREE.CatmullRomCurve3([start, mid, end]);
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.12, 5, false), bridgeMat));
  };
  addBridge(new THREE.Vector3(3.9, 0.35, 0.7), new THREE.Vector3(5.6, -0.45, 1.3));
  addBridge(new THREE.Vector3(-4.0, 0.35, 0.5), new THREE.Vector3(-5.6, -0.25, 1.0));

  // Cinematic sea of clouds below the archipelago (single InstancedMesh call)
  const cloudGeo = new THREE.IcosahedronGeometry(1, quality === 'high' ? 1 : 0);
  const cloudMat = new THREE.MeshLambertMaterial({
    color: horizonColor.clone().lerp(new THREE.Color(0xefe8ff), 0.36),
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
  });
  const cloudMesh = new THREE.InstancedMesh(cloudGeo, cloudMat, profile.cloudCount);
  for (let i = 0; i < profile.cloudCount; i++) {
    const angle = (i / profile.cloudCount) * Math.PI * 2 + rand() * 0.45;
    const radius = 6 + rand() * 31;
    _dummy.position.set(Math.cos(angle) * radius, -9.0 - rand() * 4.8, Math.sin(angle) * radius);
    _dummy.scale.set(4.8 + rand() * 5.2, 1.15 + rand() * 1.25, 4.0 + rand() * 4.5);
    _dummy.rotation.set(0, rand() * Math.PI, 0);
    _dummy.updateMatrix();
    cloudMesh.setMatrixAt(i, _dummy.matrix);
    _scratchColor
      .copy(horizonColor)
      .lerp(rimColor, rand() * 0.25)
      .lerp(new THREE.Color(0xf4eeff), 0.22 + rand() * 0.24);
    cloudMesh.setColorAt(i, _scratchColor);
  }
  cloudMesh.instanceMatrix.needsUpdate = true;
  if (cloudMesh.instanceColor) cloudMesh.instanceColor.needsUpdate = true;
  cloudMesh.computeBoundingSphere();
  scene.add(cloudMesh);

  // High preset adds subtle drifting upper atmospheric wisps
  let highCloudMesh: THREE.InstancedMesh | null = null;
  if (profile.highClouds) {
    highCloudMesh = new THREE.InstancedMesh(cloudGeo, cloudMat, 10);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + rand() * 0.5;
      const r = 18 + rand() * 24;
      _dummy.position.set(Math.cos(a) * r, 8.5 + rand() * 7.5, Math.sin(a) * r - 8);
      _dummy.scale.set(5.5 + rand() * 5, 0.75 + rand() * 0.65, 3.2 + rand() * 3.5);
      _dummy.rotation.set(0, a, 0);
      _dummy.updateMatrix();
      highCloudMesh.setMatrixAt(i, _dummy.matrix);
      _scratchColor.copy(rimColor).lerp(new THREE.Color(0xf3ebff), 0.55);
      highCloudMesh.setColorAt(i, _scratchColor);
    }
    highCloudMesh.instanceMatrix.needsUpdate = true;
    if (highCloudMesh.instanceColor) highCloudMesh.instanceColor.needsUpdate = true;
    highCloudMesh.computeBoundingSphere();
    scene.add(highCloudMesh);
  }

  // Atmospheric weather motes
  let moteTex: THREE.CanvasTexture | null = null;
  let motePoints: THREE.Points | null = null;
  if (world.rules.weatherEffects && profile.moteCount > 0) {
    moteTex = makeGlowHaloTexture(palette.accent);
    const motePos = new Float32Array(profile.moteCount * 3);
    for (let i = 0; i < profile.moteCount; i++) {
      motePos[i * 3] = (rand() - 0.5) * 26;
      motePos[i * 3 + 1] = -2.5 + rand() * 11.5;
      motePos[i * 3 + 2] = (rand() - 0.5) * 22;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const moteMat = new THREE.PointsMaterial({
      map: moteTex,
      color: new THREE.Color(palette.accent).lerp(new THREE.Color(0xffffff), 0.48),
      size: 0.48,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.76,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    motePoints = new THREE.Points(moteGeo, moteMat);
    scene.add(motePoints);
  }

  let transitionTargetDist: number | null = null;
  let transitionAzimuthDelta = 0;
  let transitionPolarDelta = 0;
  let resetGoal: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null;

  const cancelTransitions = () => {
    transitionTargetDist = null;
    transitionAzimuthDelta = 0;
    transitionPolarDelta = 0;
    resetGoal = null;
  };
  controls.addEventListener('start', cancelTransitions);

  let disposed = false;
  let contextLost = false;
  let externallyVisible = true;
  let inViewport = true;
  let pageVisible = document.visibilityState !== 'hidden';
  let frameId = 0;
  let timerId = 0;
  let lastRenderTime = 0;
  let lastSimTime = performance.now();
  let elapsed = 0;

  const shouldRender = () => !disposed && !contextLost && externallyVisible && inViewport && pageVisible;

  const stopLoop = () => {
    if (frameId) {
      cancelAnimationFrame(frameId);
      frameId = 0;
    }
    if (timerId) {
      window.clearTimeout(timerId);
      timerId = 0;
    }
  };

  const afterDraw = (cb: () => void) => {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== 'function') {
      timerId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (!shouldRender()) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        timerId = window.setTimeout(poll, 6);
      } else {
        if (sync) gl.deleteSync(sync);
        timerId = window.setTimeout(cb, 80);
      }
    };
    timerId = window.setTimeout(poll, 6);
  };

  const tick = (now: number) => {
    frameId = 0;
    if (!shouldRender()) return;

    // Enforce 30 FPS ceiling across all graphics presets
    if (!isSoftwareGl && lastRenderTime > 0 && now - lastRenderTime < MIN_FRAME_MS - 1) {
      frameId = requestAnimationFrame(tick);
      return;
    }
    lastRenderTime = now;

    const delta = Math.min(0.08, Math.max(0.001, (now - lastSimTime) / 1000));
    lastSimTime = now;
    elapsed += delta;

    for (let i = 0; i < floatingBodies.length; i++) {
      const b = floatingBodies[i];
      b.group.position.y = b.baseY + Math.sin(elapsed * b.speed + b.phase) * b.amplitude;
    }

    for (let i = 0; i < spinParts.length; i++) {
      const part = spinParts[i];
      part.rotation.z += delta * (i % 2 === 0 ? 0.48 : -0.34);
      if (i === 0 && world.environment.terrain === 'Crystal Observatory') {
        part.rotation.y += delta * 0.22;
      }
    }

    // Subtle breathing glow on portal & citadel halos
    for (let i = 0; i < glowSprites.length; i++) {
      const { sprite, baseScale } = glowSprites[i];
      const pulse = 1 + Math.sin(elapsed * 1.9 + i * 1.3) * 0.08;
      sprite.scale.set(baseScale * pulse, baseScale * pulse, 1);
    }

    // Soft rising mist beneath waterfalls
    for (let i = 0; i < mistSprites.length; i++) {
      const m = mistSprites[i];
      const wave = Math.sin(elapsed * m.speed + m.phase);
      m.sprite.position.y = m.baseY + wave * 0.22;
      const sc = m.baseScale * (1 + wave * 0.1);
      m.sprite.scale.set(sc, sc * 0.65, 1);
    }

    // Dual-speed waterfall flow
    waterfallTex.offset.y -= delta * 0.72;
    if (waterfallTex2) waterfallTex2.offset.y -= delta * 1.08;

    // Sky nebula drift & star shimmer
    if (profile.nebulaAnimated) {
      sky.uniforms.uTime.value = elapsed;
      starMat.opacity = 0.78 + Math.sin(elapsed * 1.4) * 0.12;
    }

    planetMesh.rotation.y += delta * 0.025;
    cloudMesh.rotation.y += delta * 0.014;
    if (highCloudMesh) highCloudMesh.rotation.y -= delta * 0.008;
    if (motePoints) {
      motePoints.rotation.y += delta * 0.04;
      motePoints.position.y = Math.sin(elapsed * 0.4) * 0.35;
    }
    if (portalLight) portalLight.intensity = 2.6 + Math.sin(elapsed * 2.2) * 0.35;
    if (citadelLight) citadelLight.intensity = 2.0 + Math.sin(elapsed * 1.7 + 0.8) * 0.3;

    if (resetGoal) {
      const alpha = 1 - Math.exp(-6.5 * delta);
      camera.position.lerp(resetGoal.pos, alpha);
      controls.target.lerp(resetGoal.target, alpha);
      if (
        camera.position.distanceTo(resetGoal.pos) < 0.06 &&
        controls.target.distanceTo(resetGoal.target) < 0.03
      ) {
        camera.position.copy(resetGoal.pos);
        controls.target.copy(resetGoal.target);
        resetGoal = null;
      }
    } else if (
      transitionTargetDist !== null ||
      Math.abs(transitionAzimuthDelta) > 0.001 ||
      Math.abs(transitionPolarDelta) > 0.001
    ) {
      _scratchOffset.copy(camera.position).sub(controls.target);
      _scratchSpherical.setFromVector3(_scratchOffset);

      if (transitionTargetDist !== null) {
        _scratchSpherical.radius = THREE.MathUtils.damp(
          _scratchSpherical.radius,
          transitionTargetDist,
          8,
          delta,
        );
        if (Math.abs(_scratchSpherical.radius - transitionTargetDist) < 0.05) {
          _scratchSpherical.radius = transitionTargetDist;
          transitionTargetDist = null;
        }
      }

      if (Math.abs(transitionAzimuthDelta) > 0.001) {
        const stepA = transitionAzimuthDelta * (1 - Math.exp(-10 * delta));
        _scratchSpherical.theta += stepA;
        transitionAzimuthDelta -= stepA;
      } else {
        transitionAzimuthDelta = 0;
      }

      if (Math.abs(transitionPolarDelta) > 0.001) {
        const stepP = transitionPolarDelta * (1 - Math.exp(-10 * delta));
        _scratchSpherical.phi = THREE.MathUtils.clamp(
          _scratchSpherical.phi + stepP,
          controls.minPolarAngle,
          controls.maxPolarAngle,
        );
        transitionPolarDelta -= stepP;
      } else {
        transitionPolarDelta = 0;
      }

      _scratchSpherical.radius = THREE.MathUtils.clamp(
        _scratchSpherical.radius,
        controls.minDistance,
        controls.maxDistance,
      );
      _scratchOffset.setFromSpherical(_scratchSpherical);
      camera.position.copy(controls.target).add(_scratchOffset);
    }

    controls.update();
    renderer.render(scene, camera);

    if (isSoftwareGl) {
      afterDraw(() => {
        if (shouldRender()) tick(performance.now());
      });
    } else if (shouldRender()) {
      frameId = requestAnimationFrame(tick);
    }
  };

  const syncLoop = () => {
    if (shouldRender()) {
      if (!frameId && !timerId) {
        lastSimTime = performance.now();
        lastRenderTime = 0;
        frameId = requestAnimationFrame(tick);
      }
    } else {
      stopLoop();
    }
  };

  const handleVisibilityChange = () => {
    pageVisible = document.visibilityState !== 'hidden';
    syncLoop();
  };
  document.addEventListener('visibilitychange', handleVisibilityChange);

  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      const entry = entries[0];
      inViewport = Boolean(entry && entry.isIntersecting);
      syncLoop();
    },
    { threshold: 0.01 },
  );
  intersectionObserver.observe(container);

  const handleContextLost = (event: Event) => {
    event.preventDefault();
    contextLost = true;
    stopLoop();
    options.onContextLost?.();
  };
  const handleContextRestored = () => {
    contextLost = false;
    options.onContextRestored?.();
    syncLoop();
  };
  renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
  renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

  const resizeObserver = new ResizeObserver((entries) => {
    const entry = entries[0];
    if (!entry) return;
    const w = Math.round(entry.contentRect.width);
    const h = Math.round(entry.contentRect.height);
    if (w <= 0 || h <= 0) {
      inViewport = false;
      syncLoop();
      return;
    }
    inViewport = true;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    syncLoop();
  });
  resizeObserver.observe(container);

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  if (shouldRender()) {
    renderer.render(scene, camera);
    lastRenderTime = performance.now();
  }
  syncLoop();

  return {
    zoomBy(deltaScale: number) {
      resetGoal = null;
      _scratchDir.copy(camera.position).sub(controls.target);
      const current = transitionTargetDist ?? _scratchDir.length();
      transitionTargetDist = THREE.MathUtils.clamp(
        current * deltaScale,
        controls.minDistance,
        controls.maxDistance,
      );
      syncLoop();
    },
    nudgeOrbit(deltaAzimuth: number, deltaPolar: number) {
      resetGoal = null;
      transitionAzimuthDelta += deltaAzimuth;
      transitionPolarDelta += deltaPolar;
      syncLoop();
    },
    resetView() {
      transitionTargetDist = null;
      transitionAzimuthDelta = 0;
      transitionPolarDelta = 0;
      resetGoal = { pos: defaultCameraPos.clone(), target: defaultTarget.clone() };
      syncLoop();
    },
    getCameraState(): CameraSnapshot {
      return {
        position: [camera.position.x, camera.position.y, camera.position.z],
        target: [controls.target.x, controls.target.y, controls.target.z],
      };
    },
    setVisible(visible: boolean) {
      externallyVisible = visible;
      syncLoop();
    },
    dispose() {
      disposed = true;
      stopLoop();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      intersectionObserver.disconnect();
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.removeEventListener('start', cancelTransitions);
      controls.dispose();

      const disposedGeos = new Set<THREE.BufferGeometry>();
      const disposedMats = new Set<THREE.Material>();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.InstancedMesh) {
          if (!disposedGeos.has(obj.geometry)) {
            disposedGeos.add(obj.geometry);
            obj.geometry.dispose();
          }
          const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of materials) {
            if (!disposedMats.has(m)) {
              disposedMats.add(m);
              m.dispose();
            }
          }
        } else if (obj instanceof THREE.Sprite) {
          if (!disposedMats.has(obj.material)) {
            disposedMats.add(obj.material);
            obj.material.dispose();
          }
        }
      });

      rockTex.dispose();
      topTex.dispose();
      rockBumpTex?.dispose();
      waterfallTex.dispose();
      waterfallTex2?.dispose();
      mistTex.dispose();
      haloTex.dispose();
      planetTex.dispose();
      ringTex?.dispose();
      vortexTex?.dispose();
      moteTex?.dispose();
      envTexture.dispose();

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
