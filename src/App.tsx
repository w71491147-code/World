import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AppRoute,
  AppSettings,
  GraphicsQuality,
  MultiverseData,
  PortalConnection,
  PortalEnergyColor,
  UserProfile,
  World,
} from './types/multiverse';
import { localMultiverseRepository } from './services/storageAdapter';
import {
  computeAchievements,
  computeLevelProgress,
  computeMissions,
} from './services/progression';
import { resolveGraphicsQuality } from './utils/graphicsQuality';
import { createId } from './utils/imageUtils';
import { AppShell } from './components/AppShell';
import { PortalTransitOverlay } from './components/PortalTransitOverlay';
import { SplashScreen } from './components/SplashScreen';
import { WorldDetailSheet } from './components/WorldDetailSheet';
import { HomeScreen } from './screens/HomeScreen';

const CreateWorldScreen = lazy(() =>
  import('./screens/CreateWorldScreen').then((m) => ({ default: m.CreateWorldScreen }))
);
const ExploreScreen = lazy(() =>
  import('./screens/ExploreScreen').then((m) => ({ default: m.ExploreScreen }))
);
const MissionsScreen = lazy(() =>
  import('./screens/MissionsScreen').then((m) => ({ default: m.MissionsScreen }))
);
const PortalsScreen = lazy(() =>
  import('./screens/PortalsScreen').then((m) => ({ default: m.PortalsScreen }))
);
const ProfileScreen = lazy(() =>
  import('./screens/ProfileScreen').then((m) => ({ default: m.ProfileScreen }))
);
const SettingsScreen = lazy(() =>
  import('./screens/SettingsScreen').then((m) => ({ default: m.SettingsScreen }))
);

interface TransitState {
  portalName: string;
  originName: string;
  destinationName: string;
  color: PortalEnergyColor;
  destinationWorldId: string;
}

export default function App() {
  const [data, setData] = useState<MultiverseData>(() => localMultiverseRepository.load());
  const [activeRoute, setActiveRoute] = useState<AppRoute>('home');
  const [showSplash, setShowSplash] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedWorldId, setSelectedWorldId] = useState<string | null>(null);
  const [editingWorld, setEditingWorld] = useState<World | null>(null);
  const [portalOriginId, setPortalOriginId] = useState<string | null>(null);
  const [transit, setTransit] = useState<TransitState | null>(null);
  const [builderDirty, setBuilderDirty] = useState(false);
  const [pendingRoute, setPendingRoute] = useState<AppRoute | null>(null);
  const [toast, setToast] = useState<{ message: string; isError?: boolean } | null>(null);
  const transitTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (transitTimerRef.current !== null) {
        window.clearTimeout(transitTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((message: string, isError = false) => {
    setToast({ message, isError });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(id);
  }, [toast]);

  // Apply low-RAM performance mode class to document root
  useEffect(() => {
    document.documentElement.classList.toggle('perf-mode', data.settings.performanceMode);
  }, [data.settings.performanceMode]);

  const commitData = useCallback(
    (updater: (prev: MultiverseData) => MultiverseData) => {
      setData((prev) => {
        const next = updater(prev);
        const result = localMultiverseRepository.save(next);
        if (!result.ok && result.error) {
          showToast(result.error, true);
        }
        return next;
      });
    },
    [showToast]
  );

  const missions = useMemo(() => computeMissions(data), [data]);
  const levelProgress = useMemo(() => computeLevelProgress(missions), [missions]);
  const achievements = useMemo(() => computeAchievements(data, missions), [data, missions]);

  const selectedWorld = useMemo(
    () => (selectedWorldId ? data.worlds.find((w) => w.id === selectedWorldId) ?? null : null),
    [data.worlds, selectedWorldId]
  );

  const connectedPortalsForSelected = useMemo(() => {
    if (!selectedWorld) return [];
    return data.portals.filter(
      (p) =>
        p.fromWorldId === selectedWorld.id ||
        (p.bidirectional && p.toWorldId === selectedWorld.id)
    );
  }, [data.portals, selectedWorld]);

  const navigate = useCallback(
    (route: AppRoute) => {
      if (activeRoute === 'create' && route !== 'create' && builderDirty) {
        setPendingRoute(route);
        return;
      }
      if (route !== 'create') {
        setEditingWorld(null);
        setBuilderDirty(false);
      }
      setActiveRoute(route);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [activeRoute, builderDirty]
  );

  const handleOpenWorld = useCallback(
    (world: World) => {
      setSelectedWorldId(world.id);
      if (!data.tracking.exploredWorldIds.includes(world.id)) {
        commitData((prev) => ({
          ...prev,
          tracking: {
            ...prev.tracking,
            exploredWorldIds: prev.tracking.exploredWorldIds.includes(world.id)
              ? prev.tracking.exploredWorldIds
              : [...prev.tracking.exploredWorldIds, world.id],
          },
        }));
      }
    },
    [commitData, data.tracking.exploredWorldIds]
  );

  const handleToggleFavorite = useCallback(
    (worldId: string) => {
      commitData((prev) => ({
        ...prev,
        worlds: prev.worlds.map((w) =>
          w.id === worldId ? { ...w, isFavorite: !w.isFavorite } : w
        ),
      }));
    },
    [commitData]
  );

  const handleSaveWorld = useCallback(
    (world: World, isEdit: boolean) => {
      commitData((prev) => ({
        ...prev,
        worlds: isEdit
          ? prev.worlds.map((w) => (w.id === world.id ? world : w))
          : [world, ...prev.worlds],
        tracking: isEdit
          ? prev.tracking
          : {
              ...prev.tracking,
              userCreatedWorldCount: prev.tracking.userCreatedWorldCount + 1,
            },
      }));
      setBuilderDirty(false);
      setEditingWorld(null);
      setActiveRoute('explore');
      setSelectedWorldId(world.id);
      showToast(isEdit ? `Updated "${world.name}".` : `Created "${world.name}".`);
    },
    [commitData, showToast]
  );

  const handleDeleteWorld = useCallback(
    (worldId: string) => {
      const target = data.worlds.find((w) => w.id === worldId);
      commitData((prev) => ({
        ...prev,
        worlds: prev.worlds.filter((w) => w.id !== worldId),
        portals: prev.portals.filter(
          (p) => p.fromWorldId !== worldId && p.toWorldId !== worldId
        ),
      }));
      if (selectedWorldId === worldId) setSelectedWorldId(null);
      if (editingWorld?.id === worldId) {
        setBuilderDirty(false);
        setEditingWorld(null);
        setActiveRoute('explore');
      }
      showToast(target ? `Deleted "${target.name}".` : 'World deleted.');
    },
    [commitData, data.worlds, editingWorld, selectedWorldId, showToast]
  );

  const handleEditWorld = useCallback((world: World) => {
    setSelectedWorldId(null);
    setEditingWorld(world);
    setActiveRoute('create');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleCreatePortal = useCallback(
    (portal: PortalConnection) => {
      commitData((prev) => ({
        ...prev,
        portals: [portal, ...prev.portals],
        tracking: {
          ...prev.tracking,
          userCreatedPortalCount: prev.tracking.userCreatedPortalCount + 1,
        },
      }));
      showToast(`Portal "${portal.name}" saved.`);
    },
    [commitData, showToast]
  );

  const handleDeletePortal = useCallback(
    (portalId: string) => {
      commitData((prev) => ({
        ...prev,
        portals: prev.portals.filter((p) => p.id !== portalId),
      }));
      showToast('Portal connection removed.');
    },
    [commitData, showToast]
  );

  const handleEnterPortal = useCallback(
    (portal: PortalConnection, fromWorldId: string) => {
      const destinationId =
        portal.fromWorldId === fromWorldId ? portal.toWorldId : portal.fromWorldId;
      const destinationWorld = data.worlds.find((w) => w.id === destinationId);
      if (!destinationWorld) {
        showToast('Destination world no longer exists.', true);
        return;
      }

      const originWorld = data.worlds.find((w) => w.id === fromWorldId);
      setSelectedWorldId(null);
      setTransit({
        portalName: portal.name,
        originName: originWorld?.name ?? 'Current Realm',
        destinationName: destinationWorld.name,
        color: portal.energyColor,
        destinationWorldId: destinationWorld.id,
      });

      commitData((prev) => ({
        ...prev,
        portalHistory: [
          {
            id: createId('trip'),
            portalId: portal.id,
            portalName: portal.name,
            fromWorldId,
            toWorldId: destinationWorld.id,
            energyColor: portal.energyColor,
            visitedAt: new Date().toISOString(),
          },
          ...prev.portalHistory,
        ].slice(0, 50),
        tracking: {
          ...prev.tracking,
          exploredWorldIds: prev.tracking.exploredWorldIds.includes(destinationWorld.id)
            ? prev.tracking.exploredWorldIds
            : [...prev.tracking.exploredWorldIds, destinationWorld.id],
        },
      }));

      if (transitTimerRef.current !== null) {
        window.clearTimeout(transitTimerRef.current);
      }
      transitTimerRef.current = window.setTimeout(() => {
        transitTimerRef.current = null;
        setTransit(null);
        setSelectedWorldId(destinationWorld.id);
      }, data.settings.performanceMode ? 450 : 950);
    },
    [commitData, data.settings.performanceMode, data.worlds, showToast]
  );

  const handleClearHistory = useCallback(() => {
    commitData((prev) => ({ ...prev, portalHistory: [] }));
    showToast('Portal history cleared.');
  }, [commitData, showToast]);

  const handleConnectFromWorld = useCallback((fromWorldId: string) => {
    setSelectedWorldId(null);
    setPortalOriginId(fromWorldId);
    setActiveRoute('portals');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleMapVisited = useCallback(() => {
    if (!data.tracking.mapVisited) {
      commitData((prev) => ({
        ...prev,
        tracking: { ...prev.tracking, mapVisited: true },
      }));
    }
  }, [commitData, data.tracking.mapVisited]);

  const handleUpdateProfile = useCallback(
    (profile: UserProfile) => {
      commitData((prev) => ({ ...prev, profile }));
      showToast('Profile saved locally.');
    },
    [commitData, showToast]
  );

  const handleUpdateSettings = useCallback(
    (settings: AppSettings) => {
      commitData((prev) => ({ ...prev, settings }));
    },
    [commitData]
  );

  const activeGraphicsQuality = useMemo(
    () => resolveGraphicsQuality(data.settings.graphicsQuality, data.settings.performanceMode),
    [data.settings.graphicsQuality, data.settings.performanceMode]
  );

  const handleChangeGraphicsQuality = useCallback(
    (graphicsQuality: GraphicsQuality) => {
      commitData((prev) => ({
        ...prev,
        settings: { ...prev.settings, graphicsQuality },
      }));
    },
    [commitData]
  );

  const handleImportData = useCallback(
    (imported: MultiverseData) => {
      setData(imported);
    },
    []
  );

  const handleResetStarters = useCallback(() => {
    setData(localMultiverseRepository.reset());
    setSelectedWorldId(null);
    setEditingWorld(null);
    setBuilderDirty(false);
    setPortalOriginId(null);
  }, []);

  const handleClearAll = useCallback(() => {
    setData(localMultiverseRepository.clearAll());
    setSelectedWorldId(null);
    setEditingWorld(null);
    setBuilderDirty(false);
    setPortalOriginId(null);
  }, []);

  return (
    <>
      {showSplash && (
        <SplashScreen
          fast={data.settings.reducedSplash}
          onFinish={() => setShowSplash(false)}
        />
      )}

      <AppShell
        activeRoute={activeRoute}
        onNavigate={navigate}
        globalSearch={searchQuery}
        onGlobalSearchChange={setSearchQuery}
        profile={data.profile}
        level={levelProgress.level}
      >
        <Suspense
          fallback={
            <div className="min-h-[260px] flex items-center justify-center">
              <div className="h-7 w-7 rounded-full border-2 border-slate-700 border-t-sky-400 border-r-violet-400 animate-pz-spin-fast" />
            </div>
          }
        >
        {activeRoute === 'home' && (
          <HomeScreen
            worlds={data.worlds}
            portals={data.portals}
            portalHistory={data.portalHistory}
            missions={missions}
            achievements={achievements}
            levelProgress={levelProgress}
            profile={data.profile}
            onNavigate={navigate}
            onOpenWorld={handleOpenWorld}
            onToggleFavorite={handleToggleFavorite}
            onEnterPortal={handleEnterPortal}
          />
        )}

        {activeRoute === 'explore' && (
          <ExploreScreen
            worlds={data.worlds}
            portals={data.portals}
            searchQuery={searchQuery}
            showGridOnMap={data.settings.showGridOnMap}
            onSearchChange={setSearchQuery}
            onOpenWorld={handleOpenWorld}
            onToggleFavorite={handleToggleFavorite}
            onEnterPortal={handleEnterPortal}
            onMapVisited={handleMapVisited}
            onCreateWorld={() => navigate('create')}
          />
        )}

        {activeRoute === 'create' && (
          <CreateWorldScreen
            key={editingWorld?.id ?? 'new-world'}
            editingWorld={editingWorld}
            existingWorldCount={data.worlds.length}
            ownerName={data.profile.username}
            onDirtyChange={setBuilderDirty}
            onSave={handleSaveWorld}
            onDelete={handleDeleteWorld}
            onCancel={() => {
              setBuilderDirty(false);
              setEditingWorld(null);
              setActiveRoute(editingWorld ? 'explore' : 'home');
              if (editingWorld) {
                setSelectedWorldId(editingWorld.id);
              }
              window.scrollTo({ top: 0, behavior: 'auto' });
            }}
          />
        )}

        {activeRoute === 'portals' && (
          <PortalsScreen
            worlds={data.worlds}
            portals={data.portals}
            history={data.portalHistory}
            preselectedFromWorldId={portalOriginId}
            onCreatePortal={handleCreatePortal}
            onDeletePortal={handleDeletePortal}
            onEnterPortal={handleEnterPortal}
            onClearHistory={handleClearHistory}
            onCreateWorld={() => navigate('create')}
          />
        )}

        {activeRoute === 'missions' && (
          <MissionsScreen
            missions={missions}
            achievements={achievements}
            levelProgress={levelProgress}
            onNavigate={navigate}
          />
        )}

        {activeRoute === 'profile' && (
          <ProfileScreen
            profile={data.profile}
            worlds={data.worlds}
            portals={data.portals}
            levelProgress={levelProgress}
            onUpdateProfile={handleUpdateProfile}
            onOpenWorld={handleOpenWorld}
            onToggleFavorite={handleToggleFavorite}
            onNavigate={navigate}
          />
        )}

        {activeRoute === 'settings' && (
          <SettingsScreen
            data={data}
            onUpdateSettings={handleUpdateSettings}
            onImportData={handleImportData}
            onResetStarters={handleResetStarters}
            onClearAll={handleClearAll}
            onReplaySplash={() => setShowSplash(true)}
          />
        )}
        </Suspense>
      </AppShell>

      {selectedWorld && (
        <WorldDetailSheet
          key={selectedWorld.id}
          world={selectedWorld}
          ownerName={data.profile.username}
          allWorlds={data.worlds}
          connectedPortals={connectedPortalsForSelected}
          performanceMode={data.settings.performanceMode}
          graphicsQuality={activeGraphicsQuality}
          onChangeGraphicsQuality={handleChangeGraphicsQuality}
          onClose={() => setSelectedWorldId(null)}
          onToggleFavorite={handleToggleFavorite}
          onEdit={handleEditWorld}
          onDelete={handleDeleteWorld}
          onEnterPortal={handleEnterPortal}
          onConnectPortal={handleConnectFromWorld}
        />
      )}

      {transit && (
        <PortalTransitOverlay
          portalName={transit.portalName}
          originName={transit.originName}
          destinationName={transit.destinationName}
          color={transit.color}
        />
      )}

      {pendingRoute && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Leave World Builder"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
        >
          <div className="pz-glass-solid w-full max-w-sm rounded-3xl p-6 space-y-4">
            <div>
              <h2 className="font-display text-lg font-bold text-white">Unsaved Changes</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                You have unsaved edits in the World Builder. Discard them and switch screens?
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setPendingRoute(null)}
                className="w-full pz-btn-violet rounded-xl py-3 text-sm font-semibold text-white min-h-[44px]"
              >
                Keep Editing
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = pendingRoute;
                  setPendingRoute(null);
                  setBuilderDirty(false);
                  setEditingWorld(null);
                  setActiveRoute(target);
                  window.scrollTo({ top: 0, behavior: 'auto' });
                }}
                className="w-full rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-400/30 py-3 text-sm font-semibold text-red-200 min-h-[44px]"
              >
                Discard & Leave
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          role={toast.isError ? 'alert' : 'status'}
          className={`fixed bottom-20 lg:bottom-6 right-4 z-50 rounded-xl px-4 py-3 text-xs font-semibold shadow-xl animate-pz-fade-up ${
            toast.isError
              ? 'bg-red-600 text-white'
              : 'bg-[#121938] border border-violet-400/40 text-white'
          }`}
        >
          {toast.message}
        </div>
      )}
    </>
  );
}
