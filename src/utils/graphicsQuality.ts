import type { GraphicsQuality } from '../types/multiverse';

interface CapacitorWindow extends Window {
  Capacitor?: {
    isNativePlatform?: () => boolean;
  };
}

export function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export function detectMobileDevice(): boolean {
  try {
    const win = window as CapacitorWindow;
    if (win.Capacitor?.isNativePlatform?.()) return true;
    if (window.matchMedia?.('(pointer: coarse)').matches) return true;
    return /Android|webOS|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  } catch {
    return false;
  }
}

export function isAndroidDevice(): boolean {
  try {
    const win = window as CapacitorWindow;
    if (win.Capacitor?.isNativePlatform?.()) return true;
    return /Android/i.test(navigator.userAgent);
  } catch {
    return false;
  }
}

export function getDefaultGraphicsQuality(): GraphicsQuality {
  if (isAndroidDevice() || detectMobileDevice()) return 'low';
  return 'medium';
}

export function resolveGraphicsQuality(
  saved: GraphicsQuality | undefined,
  performanceMode: boolean,
): GraphicsQuality {
  if (saved === 'low' || saved === 'medium' || saved === 'high') {
    return saved;
  }
  if (performanceMode) return 'low';
  return getDefaultGraphicsQuality();
}

export const GRAPHICS_QUALITY_OPTIONS: Array<{
  value: GraphicsQuality;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    value: 'low',
    label: 'Low',
    shortLabel: 'Low',
    description: 'Best battery & smoothest 30 FPS on Android phones (default).',
  },
  {
    value: 'medium',
    label: 'Medium',
    shortLabel: 'Med',
    description: 'Higher-detail textures, layered waterfalls, portal glow, and richer stars.',
  },
  {
    value: 'high',
    label: 'High',
    shortLabel: 'High',
    description: 'Maximum textures, dynamic shadows, dual mist layers, and animated nebula sky.',
  },
];
