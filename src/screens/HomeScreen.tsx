import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  Compass,
  Globe,
  Orbit,
  Plus,
  Trophy,
  User,
} from 'lucide-react';
import type {
  AchievementStatus,
  AppRoute,
  LevelProgress,
  MissionStatus,
  PortalConnection,
  PortalHistoryEntry,
  UserProfile,
  World,
} from '../types/multiverse';
import { formatRelativeDate } from '../utils/imageUtils';
import { AvatarBadge } from '../components/AvatarBadge';
import { BrandLockup, BrandMark } from '../components/BrandMark';
import { SafeImage } from '../components/SafeImage';
import { WorldCard } from '../components/WorldCard';

interface HomeScreenProps {
  worlds: World[];
  portals: PortalConnection[];
  portalHistory: PortalHistoryEntry[];
  missions: MissionStatus[];
  achievements: AchievementStatus[];
  levelProgress: LevelProgress;
  profile: UserProfile;
  onNavigate: (route: AppRoute) => void;
  onOpenWorld: (world: World) => void;
  onToggleFavorite: (worldId: string) => void;
  onEnterPortal: (portal: PortalConnection, fromWorldId: string) => void;
}

const PORTAL_PARTICLES = [
  { left: '66%', top: '68%', size: 'h-1.5 w-1.5', color: 'bg-sky-300', delay: '0s', dur: '4.6s' },
  { left: '72%', top: '42%', size: 'h-1 w-1', color: 'bg-violet-300', delay: '0.8s', dur: '5.2s' },
  { left: '79%', top: '58%', size: 'h-1.5 w-1.5', color: 'bg-indigo-300', delay: '1.6s', dur: '4.9s' },
  { left: '84%', top: '34%', size: 'h-1 w-1', color: 'bg-sky-200', delay: '2.2s', dur: '5.4s' },
  { left: '62%', top: '38%', size: 'h-1 w-1', color: 'bg-fuchsia-300', delay: '1.1s', dur: '4.4s' },
  { left: '74%', top: '76%', size: 'h-1 w-1', color: 'bg-violet-400', delay: '2.9s', dur: '5.0s' },
  { left: '89%', top: '62%', size: 'h-1.5 w-1.5', color: 'bg-sky-300', delay: '0.4s', dur: '5.8s' },
  { left: '56%', top: '54%', size: 'h-1 w-1', color: 'bg-indigo-200', delay: '1.9s', dur: '4.7s' },
];

export const HomeScreen: React.FC<HomeScreenProps> = ({
  worlds,
  portals,
  portalHistory,
  missions,
  achievements,
  levelProgress,
  profile,
  onNavigate,
  onOpenWorld,
  onToggleFavorite,
  onEnterPortal,
}) => {
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  // Lightweight scroll parallax (clamped so no layout jitter on Android)
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;
    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        if (document.documentElement.classList.contains('perf-mode')) return;
        const offset = Math.min(28, window.scrollY * 0.14);
        setParallax((prev) => (prev.y === offset ? prev : { ...prev, y: offset }));
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const handleHeroPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    if (document.documentElement.classList.contains('perf-mode')) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const normX = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    setParallax((prev) => ({ ...prev, x: normX * -12 }));
  };

  const handleHeroPointerLeave = () => {
    setParallax((prev) => ({ ...prev, x: 0 }));
  };

  const worldMap = new Map(worlds.map((w) => [w.id, w]));
  const portalCountForWorld = (worldId: string) =>
    portals.filter((p) => p.fromWorldId === worldId || p.toWorldId === worldId).length;

  const unlockedAchievements = achievements.filter((a) => a.unlocked).length;
  const activeMissions = missions.filter((m) => !m.completed);
  const completedMissions = missions.length - activeMissions.length;
  const nextMission = activeMissions[0] ?? missions[0];
  const recentWorlds = [...worlds]
    .sort((a, b) => Number(a.isStarter) - Number(b.isStarter) || b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 4);

  const desktopQuickActions: Array<{
    label: string;
    detail: string;
    route: AppRoute;
    icon: React.ComponentType<{ className?: string }>;
    orb: string;
  }> = [
    {
      label: 'My Worlds',
      detail: `${worlds.length} saved locally`,
      route: 'explore',
      icon: Globe,
      orb: 'from-violet-500 via-purple-600 to-indigo-800',
    },
    {
      label: 'Explore Worlds',
      detail: 'Map & filters',
      route: 'explore',
      icon: Compass,
      orb: 'from-sky-400 via-blue-600 to-indigo-800',
    },
    {
      label: 'Recent Portals',
      detail: `${portals.length} active links`,
      route: 'portals',
      icon: Orbit,
      orb: 'from-cyan-400 via-sky-500 to-blue-800',
    },
    {
      label: 'Active Missions',
      detail: `${activeMissions.length} remaining`,
      route: 'missions',
      icon: Trophy,
      orb: 'from-amber-300 via-amber-500 to-orange-700',
    },
    {
      label: 'Achievements',
      detail: `${unlockedAchievements}/${achievements.length} earned`,
      route: 'missions',
      icon: Award,
      orb: 'from-lime-300 via-emerald-500 to-teal-800',
    },
  ];

  const mobileDockActions: Array<{
    label: string;
    meta: string;
    route: AppRoute;
    icon: React.ComponentType<{ className?: string }>;
    orb: string;
  }> = [
    {
      label: 'Worlds',
      meta: `${worlds.length}`,
      route: 'explore',
      icon: Globe,
      orb: 'from-violet-500 to-indigo-700',
    },
    {
      label: 'Portals',
      meta: `${portals.length}`,
      route: 'portals',
      icon: Orbit,
      orb: 'from-sky-400 to-blue-700',
    },
    {
      label: 'Missions',
      meta: `${completedMissions}/${missions.length}`,
      route: 'missions',
      icon: Trophy,
      orb: 'from-amber-400 to-orange-600',
    },
    {
      label: 'Profile',
      meta: `Lv.${levelProgress.level}`,
      route: 'profile',
      icon: User,
      orb: 'from-indigo-400 to-violet-700',
    },
  ];

  return (
    <div className="space-y-5 sm:space-y-7 animate-pz-fade-up">
      {/* Full-Width Cinematic Multiverse Hero Banner */}
      <section
        onPointerMove={handleHeroPointerMove}
        onPointerLeave={handleHeroPointerLeave}
        className="relative -mx-3.5 -mt-4 sm:mx-0 sm:mt-0 sm:rounded-3xl overflow-hidden border-y sm:border border-indigo-300/20 pz-hero-frame min-h-[296px] sm:min-h-[360px] flex items-end"
      >
        {/* Parallax Backdrop */}
        <div
          aria-hidden="true"
          className="absolute -inset-6 will-change-transform transition-transform duration-200 ease-out"
          style={{
            transform: `translate3d(${parallax.x}px, ${parallax.y}px, 0) scale(1.04)`,
          }}
        >
          <SafeImage
            src="/images/hero-multiverse.jpg"
            alt="Floating islands surrounding a massive glowing electric-blue and violet cosmic portal"
            loading="eager"
            className="h-full w-full object-cover object-[72%_center] sm:object-center"
          />
        </div>

        {/* Subtle lightweight portal aura */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[2%] sm:right-[10%] top-[8%] h-44 w-44 sm:h-64 sm:w-64 rounded-full animate-pz-pulse opacity-55"
          style={{
            background:
              'radial-gradient(circle, rgba(139,92,246,0.22) 0%, rgba(56,189,248,0.14) 44%, transparent 72%)',
          }}
        />

        {/* Lightweight Compositor-Only Portal Particles */}
        <div aria-hidden="true" className="pz-particle-layer pointer-events-none absolute inset-0 overflow-hidden">
          {PORTAL_PARTICLES.map((p, i) => (
            <span
              key={i}
              className={`absolute rounded-full ${p.size} ${p.color} animate-pz-particle`}
              style={{
                left: p.left,
                top: p.top,
                animationDelay: p.delay,
                animationDuration: p.dur,
              }}
            />
          ))}
        </div>

        {/* Measured obsidian scrims keeping hero text razor sharp */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#040614]/94 via-[#06091e]/72 to-[#040614]/15"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#040614]/92 via-transparent to-[#040614]/35"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-violet-400/50 via-sky-300/45 to-transparent"
        />

        <div className="relative z-10 w-full px-4 py-6 sm:p-9 lg:p-11 flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div className="max-w-lg min-w-0">
            {/* Larger Metallic Futuristic Z Lockup + Tagline */}
            <div className="mb-3.5 sm:mb-4">
              <BrandLockup hero showTagline />
            </div>

            <h1 className="font-display text-[28px] sm:text-4xl lg:text-5xl font-bold tracking-tight text-white leading-[1.06] drop-shadow-[0_2px_12px_rgba(0,0,0,0.65)]">
              Your Multiverse{' '}
              <span className="bg-gradient-to-r from-violet-400 via-indigo-300 to-sky-300 bg-clip-text text-transparent">
                Awaits
              </span>
            </h1>
            <p className="mt-2.5 text-[13px] sm:text-[15px] text-slate-200/90 max-w-md leading-relaxed">
              Create worlds. Connect realities. Explore beyond limits.
            </p>

            {/* Primary Actions */}
            <div className="mt-5 grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => onNavigate('explore')}
                className="pz-btn-violet inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-xl px-3.5 sm:px-5 py-3 text-[13px] sm:text-sm font-semibold text-white transition min-h-[46px] whitespace-nowrap active:scale-[0.98]"
              >
                <span className="sm:hidden">Explore</span>
                <span className="hidden sm:inline">Explore Multiverse</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('create')}
                className="pz-btn-lime-outline inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 sm:px-5 py-3 text-[13px] sm:text-sm font-semibold text-lime-200 transition min-h-[46px] whitespace-nowrap active:scale-[0.98]"
              >
                <Plus className="h-4 w-4 shrink-0 sm:order-2" />
                <span className="sm:hidden">Create</span>
                <span className="hidden sm:inline sm:order-1">Create World</span>
              </button>
            </div>
          </div>

          {/* Desktop Explorer Identity Card */}
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="hidden md:flex items-center gap-3.5 rounded-2xl pz-glass px-4 py-3 text-left hover:border-violet-400/50 transition shrink-0"
          >
            <AvatarBadge avatarId={profile.avatarId} username={profile.username} size="md" />
            <div>
              <div className="text-sm font-semibold text-white">{profile.username}</div>
              <div className="text-xs text-slate-300 font-mono tabular-nums">
                Lv.{levelProgress.level} {levelProgress.rankTitle} · {levelProgress.totalXp} XP
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* Mobile Sci-Fi 4-Tile Command Dock */}
      <section aria-label="Quick mobile access" className="grid grid-cols-4 gap-2 lg:hidden">
        {mobileDockActions.map(({ label, meta, route, icon: Icon, orb }) => (
          <button
            key={label}
            type="button"
            onClick={() => onNavigate(route)}
            className="pz-dock-tile rounded-2xl py-3 px-1 flex flex-col items-center justify-center gap-1.5 text-center min-h-[82px]"
          >
            <span
              className={`h-9 w-9 rounded-xl bg-gradient-to-br ${orb} flex items-center justify-center text-white shadow-md`}
            >
              <Icon className="h-[18px] w-[18px]" />
            </span>
            <span className="text-[11px] font-semibold text-slate-100 leading-none truncate max-w-full">
              {label}
            </span>
            <span className="text-[10px] font-mono tabular-nums text-slate-400 leading-none">
              {meta}
            </span>
          </button>
        ))}
      </section>

      {/* Desktop 5-Tile Sci-Fi Command Strip */}
      <section aria-label="Quick desktop access" className="hidden lg:grid lg:grid-cols-5 gap-3">
        {desktopQuickActions.map(({ label, detail, route, icon: Icon, orb }) => (
          <button
            key={label}
            type="button"
            onClick={() => onNavigate(route)}
            className="pz-dock-tile rounded-2xl p-3.5 flex items-center gap-3 text-left min-h-[70px]"
          >
            <span
              className={`h-10 w-10 rounded-xl bg-gradient-to-br ${orb} flex items-center justify-center text-white shrink-0`}
            >
              <Icon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-white truncate">{label}</div>
              <div className="text-xs text-slate-400 truncate font-mono tabular-nums">
                {detail}
              </div>
            </div>
          </button>
        ))}
      </section>

      {/* My Worlds (2-column grid on mobile, 4-column grid on desktop) */}
      <section>
        <div className="flex items-center justify-between gap-4 mb-3">
          <h2 className="font-display text-lg sm:text-xl font-bold text-white inline-flex items-center gap-2">
            <BrandMark size={20} className="shrink-0" />
            <span>My Worlds</span>
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="inline-flex items-center gap-1 text-xs font-medium text-sky-300 hover:text-sky-200 transition whitespace-nowrap min-h-[36px]"
          >
            <span>View All</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {recentWorlds.length === 0 ? (
          <div className="pz-glass rounded-2xl p-8 text-center">
            <Globe className="h-8 w-8 mx-auto text-violet-400 mb-3" />
            <p className="text-sm text-slate-300">No worlds saved yet.</p>
            <button
              type="button"
              onClick={() => onNavigate('create')}
              className="mt-4 pz-btn-violet inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition"
            >
              <Plus className="h-4 w-4" />
              <span>Create First World</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
            {recentWorlds.map((world) => (
              <WorldCard
                key={world.id}
                world={world}
                portalCount={portalCountForWorld(world.id)}
                onSelect={onOpenWorld}
                onToggleFavorite={onToggleFavorite}
                aspectClass="aspect-square sm:aspect-[4/3]"
              />
            ))}
          </div>
        )}
      </section>

      {/* Lower Split: Recent Portals + Missions & XP */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 items-stretch">
        {/* Recent Portals */}
        <div className="pz-glass rounded-2xl p-4 sm:p-5 flex flex-col">
          <div className="flex items-center justify-between gap-4 mb-3.5">
            <h2 className="font-display text-base sm:text-lg font-bold text-white">
              Recent Portals
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('portals')}
              className="text-xs font-medium text-sky-300 hover:text-sky-200 transition min-h-[36px] inline-flex items-center"
            >
              Manage
            </button>
          </div>

          {portals.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-6 text-center text-sm text-slate-400">
              <Orbit className="h-7 w-7 text-sky-400/70 mb-2" />
              <p>Connect two local worlds to open a portal.</p>
            </div>
          ) : (
            <div className="space-y-2.5 flex-1">
              {portals.slice(0, 3).map((portal) => {
                const from = worldMap.get(portal.fromWorldId);
                const to = worldMap.get(portal.toWorldId);
                if (!from || !to) return null;
                const ringTint =
                  portal.energyColor === 'violet'
                    ? 'border-violet-400/70 text-violet-300'
                    : portal.energyColor === 'cyan'
                      ? 'border-teal-400/70 text-teal-300'
                      : portal.energyColor === 'amber'
                        ? 'border-amber-400/70 text-amber-300'
                        : 'border-sky-400/70 text-sky-300';
                return (
                  <button
                    key={portal.id}
                    type="button"
                    onClick={() => onEnterPortal(portal, from.id)}
                    className="w-full flex items-center gap-3 rounded-xl bg-white/[0.03] hover:bg-violet-500/14 border border-indigo-200/10 hover:border-violet-400/40 px-3.5 py-2.5 text-left transition min-h-[58px]"
                  >
                    <span
                      className={`h-9 w-9 rounded-full border-2 bg-[#060916] flex items-center justify-center shrink-0 ${ringTint}`}
                    >
                      <Orbit className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-white truncate">
                        {portal.name}
                      </div>
                      <div className="text-xs text-slate-400 truncate">
                        {from.name} {portal.bidirectional ? '↔' : '→'} {to.name}
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-sky-300 inline-flex items-center gap-1 shrink-0">
                      Enter
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </button>
                );
              })}

              {portalHistory.length > 0 && (
                <div className="pt-1.5 text-xs text-slate-400 truncate">
                  Last jump: {portalHistory[0].portalName} ·{' '}
                  {formatRelativeDate(portalHistory[0].visitedAt)}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Missions & XP */}
        <div className="pz-glass rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4 mb-3.5">
              <h2 className="font-display text-base sm:text-lg font-bold text-white">
                Missions & XP
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('missions')}
                className="text-xs font-medium text-sky-300 hover:text-sky-200 transition min-h-[36px] inline-flex items-center"
              >
                All Missions
              </button>
            </div>

            <div className="rounded-xl bg-[#060916]/85 border border-indigo-200/12 p-4">
              <div className="flex items-center gap-3.5">
                <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-amber-400/25 via-violet-500/25 to-indigo-900 border border-amber-300/35 flex items-center justify-center shrink-0">
                  <Award className="h-6 w-6 text-amber-300" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="text-sm font-semibold text-white truncate">
                      Lv.{levelProgress.level} {levelProgress.rankTitle}
                    </div>
                    <div className="text-xs font-mono tabular-nums text-violet-300 shrink-0">
                      {levelProgress.currentLevelXp}/{levelProgress.nextLevelXp} XP
                    </div>
                  </div>
                  <div className="mt-2 h-2 w-full rounded-full bg-white/[0.08] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-500 via-indigo-400 to-sky-400 transition-all duration-300"
                      style={{ width: `${Math.max(4, levelProgress.percentage)}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {nextMission && (
              <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-white/[0.03] border border-indigo-200/12 p-3.5">
                <div className="min-w-0">
                  <div className="text-xs text-violet-300 font-medium truncate">
                    {nextMission.completed ? 'Completed' : 'Next Mission'} · +{nextMission.xpReward} XP
                  </div>
                  <div className="mt-0.5 text-sm font-semibold text-white truncate">
                    {nextMission.title}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-400 font-mono tabular-nums">
                    Progress: {nextMission.progress} / {nextMission.target}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(nextMission.actionRoute)}
                  className="pz-btn-violet rounded-xl px-3.5 py-2 text-xs font-semibold text-white transition whitespace-nowrap shrink-0 min-h-[42px]"
                >
                  {nextMission.actionLabel}
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
