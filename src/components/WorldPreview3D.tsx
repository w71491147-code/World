import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Box,
  ChevronDown,
  ChevronUp,
  Compass,
  Move,
  RotateCcw,
  Sliders,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { GraphicsQuality, World } from '../types/multiverse';
import { GRAPHICS_QUALITY_OPTIONS } from '../utils/graphicsQuality';
import {
  mountWorldPreviewScene,
  type CameraSnapshot,
  type WorldPreviewController,
} from '../scene/worldPreviewScene';

interface WorldPreview3DProps {
  world: World;
  performanceMode: boolean;
  graphicsQuality: GraphicsQuality;
  onChangeGraphicsQuality: (quality: GraphicsQuality) => void;
  onClose: () => void;
}

function formatFogLabel(fogDensity: number): string {
  if (fogDensity < 0.25) return 'Light';
  if (fogDensity < 0.55) return 'Medium';
  return 'Dense';
}

export const WorldPreview3D: React.FC<WorldPreview3DProps> = ({
  world,
  performanceMode,
  graphicsQuality,
  onChangeGraphicsQuality,
  onClose,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<WorldPreviewController | null>(null);
  const savedCameraRef = useRef<CameraSnapshot | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [showDock, setShowDock] = useState(true);
  const [showSpecs, setShowSpecs] = useState(false);

  const worldRef = useRef(world);
  worldRef.current = world;
  const perfRef = useRef(performanceMode);
  perfRef.current = performanceMode;

  // Rebuild scene seamlessly when quality tier changes, preserving camera angle & zoom
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    if (controllerRef.current) {
      savedCameraRef.current = controllerRef.current.getCameraState();
      controllerRef.current.dispose();
      controllerRef.current = null;
    }

    try {
      const controller = mountWorldPreviewScene(container, worldRef.current, {
        quality: graphicsQuality,
        performanceMode: perfRef.current,
        initialCamera: savedCameraRef.current,
        onContextLost: () => {
          setWebglError('Graphics context paused by device. Reopen the preview to continue.');
        },
        onContextRestored: () => {
          setWebglError(null);
        },
      });
      controllerRef.current = controller;
      setWebglError(null);
    } catch {
      setWebglError('3D preview requires WebGL, which is unavailable on this device.');
    }

    return () => {
      if (controllerRef.current) {
        savedCameraRef.current = controllerRef.current.getCameraState();
        controllerRef.current.dispose();
        controllerRef.current = null;
      }
    };
  }, [graphicsQuality, performanceMode]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === '+' || event.key === '=') {
        controllerRef.current?.zoomBy(0.82);
      } else if (event.key === '-') {
        controllerRef.current?.zoomBy(1.22);
      } else if (event.key === 'r' || event.key === 'R') {
        controllerRef.current?.resetView();
      } else if (event.key === 'h' || event.key === 'H') {
        setShowDock((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const fogLabel = formatFogLabel(world.environment.fogDensity);
  const lightingLabel = world.environment.lightingMood ?? 'Balanced';
  const qualityLabel =
    GRAPHICS_QUALITY_OPTIONS.find((opt) => opt.value === graphicsQuality)?.label ?? 'Low';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`3D preview of ${world.name}`}
      className="fixed inset-0 z-50 bg-[#05060f] overflow-hidden select-none"
    >
      {/* Dedicated WebGL Mount Container — isolated from React HUD updates */}
      <div
        ref={mountRef}
        className="absolute inset-0 h-full w-full touch-none"
        aria-label="Interactive 3D world canvas"
      />

      {/* Fallback when WebGL is unavailable */}
      {webglError && (
        <div className="absolute inset-0 z-10 flex items-center justify-center p-6 bg-[#05060f]">
          <div className="w-full max-w-sm rounded-2xl border border-indigo-200/20 bg-[#0b1024] p-6 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-violet-500/20 text-violet-300">
              <Box className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-white">3D Preview Unavailable</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{webglError}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full pz-btn-violet rounded-xl py-3 text-sm font-semibold text-white min-h-[44px]"
            >
              Back to World Details
            </button>
          </div>
        </div>
      )}

      {/* Top Navigation Bar — solid translucent surface (no backdrop-blur over WebGL) */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 pt-safe px-3 sm:px-5 py-3 flex items-center justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 rounded-xl bg-[#070a18]/90 hover:bg-[#111730] border border-indigo-200/22 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-lg transition min-h-[44px] shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </button>

          <div className="min-w-0 rounded-xl bg-[#070a18]/88 border border-indigo-200/18 px-3 py-2 shadow-lg">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-violet-300">
              <Box className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                {world.environment.terrain} · {qualityLabel} · 30 FPS
              </span>
            </div>
            <h1 className="font-display text-sm sm:text-base font-bold text-white truncate leading-tight">
              {world.name}
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={() => controllerRef.current?.resetView()}
          aria-label="Reset camera view"
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-xl bg-[#070a18]/90 hover:bg-[#111730] border border-indigo-200/22 px-3.5 py-2.5 text-xs font-semibold text-slate-100 shadow-lg transition min-h-[44px] shrink-0"
        >
          <RotateCcw className="h-4 w-4 text-sky-300" />
          <span className="hidden sm:inline">Reset</span>
        </button>
      </header>

      {/* Collapsible Bottom Control Dock — keeps center 3D viewport unobstructed */}
      {!webglError && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 pb-safe px-3 sm:px-5 pb-3 flex flex-col items-center">
          <button
            type="button"
            onClick={() => setShowDock((prev) => !prev)}
            className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 rounded-lg bg-[#070a18]/90 hover:bg-[#121833] border border-indigo-200/20 px-3 py-1.5 text-[11px] font-medium text-slate-200 shadow-md transition min-h-[34px]"
          >
            {showDock ? (
              <>
                <ChevronDown className="h-3.5 w-3.5 text-violet-300" />
                <span>Hide Controls</span>
              </>
            ) : (
              <>
                <ChevronUp className="h-3.5 w-3.5 text-violet-300" />
                <span>Show Controls</span>
              </>
            )}
          </button>

          {showDock && (
            <div className="pointer-events-auto w-full max-w-2xl rounded-2xl bg-[#070a18]/92 border border-indigo-200/22 shadow-2xl overflow-hidden">
              {/* Optional expanded world environment specs */}
              {showSpecs && (
                <dl className="grid grid-cols-3 sm:grid-cols-6 gap-2 px-3.5 pt-3 pb-2.5 border-b border-indigo-200/12 text-[11px]">
                  <div className="min-w-0">
                    <dt className="text-slate-400">Type</dt>
                    <dd className="text-white font-medium truncate">{world.category}</dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-slate-400">Terrain</dt>
                    <dd className="text-white font-medium truncate">{world.environment.terrain}</dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-slate-400">Sky Tint</dt>
                    <dd className="flex items-center gap-1.5 text-white font-mono truncate">
                      <span
                        className="h-2.5 w-2.5 rounded-sm border border-white/30 shrink-0"
                        style={{ backgroundColor: world.environment.skyColor }}
                      />
                      <span className="truncate">{world.environment.skyColor}</span>
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-slate-400">Fog</dt>
                    <dd className="text-white font-medium truncate">
                      {fogLabel} ({Math.round(world.environment.fogDensity * 100)}%)
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-slate-400">Lighting</dt>
                    <dd className="text-white font-medium truncate">{lightingLabel}</dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-slate-400">Gravity</dt>
                    <dd className="text-white font-mono truncate">{world.environment.gravity}</dd>
                  </div>
                </dl>
              )}

              {/* Graphics preset row: Low / Medium / High */}
              <div className="px-3 pt-2.5 pb-1.5 flex items-center justify-between gap-2 border-b border-indigo-200/10">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-300 shrink-0">
                  <Sliders className="h-3.5 w-3.5 text-sky-300" />
                  <span>Graphics</span>
                </span>

                <div
                  role="group"
                  aria-label="3D graphics quality"
                  className="flex items-center rounded-xl bg-white/[0.06] border border-indigo-200/14 p-0.5 gap-0.5"
                >
                  {GRAPHICS_QUALITY_OPTIONS.map((opt) => {
                    const active = opt.value === graphicsQuality;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => onChangeGraphicsQuality(opt.value)}
                        aria-pressed={active}
                        className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold transition min-h-[30px] ${
                          active
                            ? 'bg-violet-600 text-white shadow'
                            : 'text-slate-300 hover:text-white hover:bg-white/[0.08]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-slate-400 shrink-0">
                  <Move className="h-3.5 w-3.5 text-sky-300" />
                  <span>Drag · Pinch</span>
                </span>
              </div>

              {/* Primary camera & info control row */}
              <div className="px-3 py-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => controllerRef.current?.nudgeOrbit(-0.48, 0)}
                    aria-label="Rotate left"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-indigo-200/18 text-white transition"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => controllerRef.current?.nudgeOrbit(0.48, 0)}
                    aria-label="Rotate right"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-indigo-200/18 text-white transition"
                  >
                    <ArrowLeft className="h-4 w-4 rotate-180" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowSpecs((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 h-10 text-xs font-semibold border transition ${
                      showSpecs
                        ? 'bg-violet-600/35 border-violet-300/50 text-white'
                        : 'bg-white/[0.07] hover:bg-white/[0.14] border-indigo-200/18 text-slate-200'
                    }`}
                  >
                    <Compass className="h-3.5 w-3.5 text-violet-300" />
                    <span>World Info</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => controllerRef.current?.zoomBy(1.22)}
                    aria-label="Zoom out"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-indigo-200/18 text-white transition"
                  >
                    <ZoomOut className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => controllerRef.current?.zoomBy(0.82)}
                    aria-label="Zoom in"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600/85 hover:bg-violet-500 border border-violet-300/45 text-white transition"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
