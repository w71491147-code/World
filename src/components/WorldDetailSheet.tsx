import React, { Suspense, lazy, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Box,
  Check,
  ChevronDown,
  ChevronUp,
  Code2,
  Edit3,
  Globe,
  Lock,
  Orbit,
  Trash2,
  User,
} from 'lucide-react';
import type { GraphicsQuality, PortalConnection, World } from '../types/multiverse';
import { buildThreeSceneSpec } from '../services/threeSceneSpec';
import { CATEGORY_META } from './WorldCard';
import { SafeImage } from './SafeImage';

const WorldPreview3D = lazy(() =>
  import('./WorldPreview3D').then((m) => ({ default: m.WorldPreview3D }))
);

interface WorldDetailSheetProps {
  world: World;
  ownerName: string;
  allWorlds: World[];
  connectedPortals: PortalConnection[];
  performanceMode: boolean;
  graphicsQuality: GraphicsQuality;
  onChangeGraphicsQuality: (quality: GraphicsQuality) => void;
  onClose: () => void;
  onToggleFavorite: (worldId: string) => void;
  onEdit: (world: World) => void;
  onDelete: (worldId: string) => void;
  onEnterPortal: (portal: PortalConnection, fromWorldId: string) => void;
  onConnectPortal: (fromWorldId: string) => void;
}

const PRIVACY_LABELS: Record<World['privacy'], string> = {
  private: 'Private (Local)',
  'local-shared': 'Public (Local)',
  'public-draft': 'Public (Local)',
};

export const WorldDetailSheet: React.FC<WorldDetailSheetProps> = ({
  world,
  ownerName,
  allWorlds,
  connectedPortals,
  performanceMode,
  graphicsQuality,
  onChangeGraphicsQuality,
  onClose,
  onToggleFavorite,
  onEdit,
  onDelete,
  onEnterPortal,
  onConnectPortal,
}) => {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showThreeSpec, setShowThreeSpec] = useState(false);
  const [showPreview3D, setShowPreview3D] = useState(false);

  const threeSpec = buildThreeSceneSpec(world);
  const worldLookup = new Map(allWorlds.map((w) => [w.id, w]));
  const catMeta = CATEGORY_META[world.category] ?? CATEGORY_META.Adventure;
  const CategoryIcon = catMeta.icon;
  const isOwned = !world.isStarter;
  const isPublic = world.privacy !== 'private';
  const customRules = world.rules.customRules ?? [];
  const brightness = Math.max(0.72, Math.min(1.22, 0.65 + world.environment.ambientLight * 0.4));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={world.name}
      className="fixed inset-0 z-40 overflow-y-auto bg-[#04050c] sm:bg-black/80 sm:backdrop-blur-md"
    >
      <div className="min-h-screen sm:min-h-0 sm:max-w-4xl sm:mx-auto sm:my-6 bg-[#070a18] sm:rounded-3xl sm:border sm:border-indigo-300/18 overflow-hidden shadow-2xl animate-pz-fade-up">
        {/* Large Cinematic Cover with subtle live lighting reflection */}
        <div className="relative h-72 sm:h-96 w-full overflow-hidden">
          <div className="h-full w-full" style={{ filter: `brightness(${brightness.toFixed(2)})` }}>
            <SafeImage
              src={world.coverImage}
              alt={world.name}
              loading="eager"
              fallbackTitle={world.name}
              className="h-full w-full object-cover"
            />
          </div>
          {/* Subtle fog/atmosphere tint matching builder setting */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundColor: world.environment.skyColor,
              opacity: Math.min(0.42, world.environment.fogDensity * 0.42),
            }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#070a18] via-[#070a18]/38 to-[#04050c]/45"
          />

          {/* Top Floating Controls */}
          <div className="absolute inset-x-0 top-0 pt-safe px-4 py-3 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-2 rounded-xl bg-[#050714]/78 hover:bg-[#0b1026] border border-white/15 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-md transition min-h-[44px]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleFavorite(world.id)}
              aria-label={world.isFavorite ? 'Remove favorite' : 'Add favorite'}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold border backdrop-blur-md transition min-h-[44px] ${
                world.isFavorite
                  ? 'bg-violet-600 border-violet-300/50 text-white'
                  : 'bg-[#050714]/78 border-white/15 text-slate-100 hover:bg-[#0b1026]'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${world.isFavorite ? 'fill-current' : ''}`} />
              <span>{world.isFavorite ? 'Saved' : 'Favorite'}</span>
            </button>
          </div>

          {/* Title & Identity Overlay */}
          <div className="absolute bottom-5 left-4 right-4 sm:left-8 sm:right-8">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-200/90">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <CategoryIcon className={`h-3.5 w-3.5 ${catMeta.iconColor}`} />
                {world.category}
              </span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span className="inline-flex items-center gap-1">
                <User className="h-3.5 w-3.5 text-slate-300" />
                {isOwned ? ownerName : `Starter Realm (${ownerName})`}
              </span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span className="inline-flex items-center gap-1">
                {isPublic ? (
                  <Globe className="h-3.5 w-3.5 text-sky-300" />
                ) : (
                  <Lock className="h-3.5 w-3.5 text-slate-300" />
                )}
                {PRIVACY_LABELS[world.privacy]}
              </span>
            </div>
            <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-bold tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.75)]">
              {world.name}
            </h1>
          </div>
        </div>

        {/* Content Body */}
        <div className="px-4 sm:px-8 pt-4 pb-10 space-y-7">
          {/* Primary Action Row */}
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setShowPreview3D(true)}
              className="pz-btn-violet inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white transition min-h-[46px]"
            >
              <Box className="h-4 w-4" />
              <span>Preview in 3D</span>
            </button>

            <button
              type="button"
              onClick={() => onEdit(world)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-indigo-200/20 px-4 py-3 text-sm font-semibold text-white transition min-h-[46px]"
            >
              <Edit3 className="h-4 w-4 text-violet-300" />
              <span>Edit World</span>
            </button>

            <button
              type="button"
              onClick={() => onConnectPortal(world.id)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] border border-indigo-200/18 px-4 py-3 text-sm font-medium text-white transition min-h-[46px]"
            >
              <Orbit className="h-4 w-4 text-sky-300" />
              <span>Connect Portal</span>
            </button>

            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-400/25 px-4 py-3 text-sm font-medium text-red-300 transition min-h-[46px]"
              >
                <Trash2 className="h-4 w-4" />
                <span>Delete</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onDelete(world.id)}
                  className="rounded-xl bg-red-600 hover:bg-red-500 px-4 py-3 text-sm font-semibold text-white transition min-h-[46px]"
                >
                  Confirm Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-xl bg-white/10 hover:bg-white/15 px-3.5 py-3 text-sm text-slate-200 transition min-h-[46px]"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          {/* Description */}
          <section>
            <h2 className="font-display text-sm font-semibold text-slate-200 mb-2">
              About This World
            </h2>
            <p className="text-sm sm:text-[15px] leading-relaxed text-slate-300 max-w-2xl">
              {world.description || 'No description added yet.'}
            </p>
          </section>

          {/* Environment & Lighting Grid */}
          <section className="pt-5 border-t border-indigo-200/12">
            <h2 className="font-display text-sm font-semibold text-white mb-3.5">
              Environment & Lighting
            </h2>
            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
              <div className="rounded-xl bg-white/[0.03] border border-indigo-200/10 p-3.5">
                <dt className="text-xs text-slate-400">Atmosphere</dt>
                <dd className="text-slate-100 mt-1 font-medium">{world.environment.atmosphere}</dd>
              </div>
              <div className="rounded-xl bg-white/[0.03] border border-indigo-200/10 p-3.5">
                <dt className="text-xs text-slate-400">Terrain</dt>
                <dd className="text-slate-100 mt-1 font-medium">{world.environment.terrain}</dd>
              </div>
              <div className="rounded-xl bg-white/[0.03] border border-indigo-200/10 p-3.5">
                <dt className="text-xs text-slate-400">Gravity</dt>
                <dd className="text-slate-100 mt-1 font-mono tabular-nums">
                  {world.environment.gravity}
                </dd>
              </div>
              <div className="rounded-xl bg-white/[0.03] border border-indigo-200/10 p-3.5">
                <dt className="text-xs text-slate-400">Lighting Mood</dt>
                <dd className="text-slate-100 mt-1 font-medium">
                  {world.environment.lightingMood ?? 'Balanced'}
                </dd>
              </div>
              <div className="rounded-xl bg-white/[0.03] border border-indigo-200/10 p-3.5">
                <dt className="text-xs text-slate-400">Ambient / Fog</dt>
                <dd className="text-slate-100 mt-1 font-mono tabular-nums text-xs">
                  {world.environment.ambientLight.toFixed(1)} · {Math.round(world.environment.fogDensity * 100)}%
                </dd>
              </div>
              <div className="rounded-xl bg-white/[0.03] border border-indigo-200/10 p-3.5">
                <dt className="text-xs text-slate-400">Sky Tint</dt>
                <dd className="mt-1 flex items-center gap-2 text-slate-100 font-mono text-xs">
                  <span
                    className="h-3.5 w-3.5 rounded-sm border border-white/25 shrink-0"
                    style={{ backgroundColor: world.environment.skyColor }}
                  />
                  {world.environment.skyColor}
                </dd>
              </div>
            </dl>
          </section>

          {/* World Rules */}
          <section className="pt-5 border-t border-indigo-200/12">
            <h2 className="font-display text-sm font-semibold text-white mb-3.5">
              World Rules
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-sm">
              <div className="rounded-xl bg-white/[0.03] border border-indigo-200/10 p-3 flex items-center gap-2 text-slate-200">
                {world.rules.allowPortals ? (
                  <Globe className="h-4 w-4 text-sky-400 shrink-0" />
                ) : (
                  <Lock className="h-4 w-4 text-slate-500 shrink-0" />
                )}
                <span className="truncate">
                  {world.rules.allowPortals ? 'Portals On' : 'Portals Off'}
                </span>
              </div>
              <div className="rounded-xl bg-white/[0.03] border border-indigo-200/10 p-3 text-slate-200 truncate">
                Flight: {world.rules.allowFlight ? 'Enabled' : 'Grounded'}
              </div>
              <div className="rounded-xl bg-white/[0.03] border border-indigo-200/10 p-3 text-slate-200 truncate">
                Physics: {world.rules.physicsPreset}
              </div>
              <div className="rounded-xl bg-white/[0.03] border border-indigo-200/10 p-3 text-slate-200 truncate">
                Weather: {world.rules.weatherEffects ? 'Active' : 'Calm'}
              </div>
            </div>

            {customRules.length > 0 && (
              <ul className="mt-4 space-y-2">
                {customRules.map((rule, index) => (
                  <li
                    key={`${rule}-${index}`}
                    className="flex items-start gap-2.5 rounded-xl bg-white/[0.03] border border-indigo-200/10 px-3.5 py-2.5 text-sm text-slate-200"
                  >
                    <Check className="h-4 w-4 text-violet-400 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{rule}</span>
                  </li>
                ))}
              </ul>
            )}

            {world.rules.customNotes && (
              <p className="mt-3 text-xs leading-relaxed text-slate-400">
                {world.rules.customNotes}
              </p>
            )}
          </section>

          {/* Connected Portals */}
          <section className="pt-5 border-t border-indigo-200/12">
            <h2 className="font-display text-sm font-semibold text-white mb-3.5">
              Connected Portals ({connectedPortals.length})
            </h2>
            {connectedPortals.length === 0 ? (
              <div className="rounded-2xl bg-white/[0.03] border border-indigo-200/10 p-5 text-sm text-slate-400">
                No portals link to this world yet. Tap Connect Portal above to link another local realm.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {connectedPortals.map((portal) => {
                  const destId =
                    portal.fromWorldId === world.id ? portal.toWorldId : portal.fromWorldId;
                  const destination = worldLookup.get(destId);
                  if (!destination) return null;
                  return (
                    <button
                      key={portal.id}
                      type="button"
                      onClick={() => onEnterPortal(portal, world.id)}
                      className="group flex items-center gap-3.5 rounded-2xl bg-white/[0.04] hover:bg-violet-500/16 border border-indigo-200/12 hover:border-violet-400/50 p-3 text-left transition min-h-[70px]"
                    >
                      <SafeImage
                        src={destination.coverImage}
                        alt={destination.name}
                        className="h-12 w-14 rounded-xl object-cover shrink-0 transition-transform duration-200 group-hover:scale-105"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold text-white truncate">
                          {portal.name}
                        </div>
                        <div className="text-xs text-slate-400 truncate">
                          {destination.name} · {portal.bidirectional ? 'Two-way' : 'One-way'}
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-sky-300 shrink-0 pr-1">
                        Enter
                        <ArrowRight className="h-4 w-4" />
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Phase 2 Three.js readiness inspector */}
          <section className="pt-5 border-t border-indigo-200/12">
            <button
              type="button"
              onClick={() => setShowThreeSpec((prev) => !prev)}
              className="w-full flex items-center justify-between text-left text-xs font-medium text-slate-300 hover:text-white transition py-2 min-h-[44px]"
            >
              <span className="inline-flex items-center gap-2">
                <Code2 className="h-4 w-4 text-violet-400" />
                3D Scene Spec (active preview parameters)
              </span>
              {showThreeSpec ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
            {showThreeSpec && (
              <pre className="mt-2 overflow-x-auto rounded-xl bg-[#050712] border border-indigo-200/12 p-3.5 text-[11px] leading-relaxed font-mono text-sky-200/90">
                {JSON.stringify(threeSpec, null, 2)}
              </pre>
            )}
          </section>
        </div>
      </div>

      {showPreview3D && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-[#05060f]">
              <div className="h-9 w-9 rounded-full border-2 border-slate-700 border-t-sky-400 border-r-violet-400 animate-pz-spin-fast" />
              <span className="text-xs font-medium text-slate-300">Loading 3D World Preview…</span>
            </div>
          }
        >
          <WorldPreview3D
            world={world}
            performanceMode={performanceMode}
            graphicsQuality={graphicsQuality}
            onChangeGraphicsQuality={onChangeGraphicsQuality}
            onClose={() => setShowPreview3D(false)}
          />
        </Suspense>
      )}
    </div>
  );
};
