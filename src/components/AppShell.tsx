import React from 'react';
import {
  Compass,
  Home,
  Orbit,
  Plus,
  Search,
  Settings,
  Trophy,
  User,
  WifiOff,
} from 'lucide-react';
import type { AppRoute, UserProfile } from '../types/multiverse';
import { useOnlineStatus } from '../hooks/usePWAInstall';
import { AvatarBadge } from './AvatarBadge';
import { BrandLockup } from './BrandMark';
import { PWAInstallButton } from './PWAInstallButton';

interface AppShellProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  globalSearch: string;
  onGlobalSearchChange: (value: string) => void;
  profile: UserProfile;
  level: number;
  children: React.ReactNode;
}

const SIDEBAR_ITEMS: Array<{
  route: AppRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { route: 'home', label: 'Home', icon: Home },
  { route: 'explore', label: 'Explore', icon: Compass },
  { route: 'create', label: 'Create', icon: Plus },
  { route: 'portals', label: 'Portals', icon: Orbit },
  { route: 'missions', label: 'Missions', icon: Trophy },
  { route: 'profile', label: 'Profile', icon: User },
  { route: 'settings', label: 'Settings', icon: Settings },
];

export const AppShell: React.FC<AppShellProps> = ({
  activeRoute,
  onNavigate,
  globalSearch,
  onGlobalSearchChange,
  profile,
  level,
  children,
}) => {
  const isOnline = useOnlineStatus();

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && activeRoute !== 'explore') {
      onNavigate('explore');
    }
  };

  return (
    <div className="min-h-screen pz-ambient-bg text-slate-100 flex overflow-x-clip">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:fixed lg:inset-y-0 lg:left-0 border-r border-indigo-300/12 bg-[#060916]/94 backdrop-blur-md z-30">
        <div className="px-5 pt-6 pb-7">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded-xl"
          >
            <BrandLockup />
          </button>
        </div>

        <nav className="flex-1 px-3 space-y-1.5" aria-label="Primary navigation">
          {SIDEBAR_ITEMS.map(({ route, label, icon: Icon }) => {
            const isActive = activeRoute === route;
            return (
              <button
                key={route}
                type="button"
                onClick={() => onNavigate(route)}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition whitespace-nowrap min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                  isActive
                    ? 'pz-btn-violet text-white'
                    : 'text-slate-300/85 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-indigo-300/10 space-y-3">
          <PWAInstallButton className="w-full" />
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="w-full flex items-center gap-3 rounded-xl p-2 hover:bg-white/[0.06] transition text-left"
          >
            <AvatarBadge avatarId={profile.avatarId} username={profile.username} size="sm" />
            <div className="min-w-0">
              <div className="text-sm font-semibold text-white truncate">{profile.username}</div>
              <div className="text-xs text-violet-300/90 font-mono tabular-nums">
                Level {level}
              </div>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-60">
        {/* Top Header */}
        <header className="sticky top-0 z-20 h-14 lg:h-16 px-4 lg:px-8 flex items-center justify-between gap-4 border-b border-indigo-300/12 bg-[#060916]/88 backdrop-blur-md pt-safe">
          {/* Mobile Brand Lockup */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex lg:hidden items-center shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded-lg"
          >
            <BrandLockup compact />
          </button>

          {/* Desktop Search */}
          <div className="hidden lg:flex items-center flex-1 max-w-md relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 pointer-events-none" />
            <input
              type="search"
              value={globalSearch}
              onChange={(e) => {
                onGlobalSearchChange(e.target.value);
                if (activeRoute !== 'explore' && e.target.value.trim()) {
                  onNavigate('explore');
                }
              }}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search local worlds, categories..."
              aria-label="Search worlds"
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-[#0c1126]/85 border border-indigo-200/15 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-violet-400/80 focus:ring-1 focus:ring-violet-500/40 transition"
            />
          </div>

          {/* Right Action Zone */}
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton compact className="lg:hidden" />
            <button
              type="button"
              onClick={() => onNavigate('missions')}
              aria-label="Open missions"
              className="inline-flex lg:hidden items-center justify-center min-h-[40px] min-w-[40px] rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition"
            >
              <Trophy className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              aria-label="Open settings"
              className="hidden lg:inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition"
            >
              <Settings className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              aria-label="Open profile"
              className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 shrink-0"
            >
              <AvatarBadge avatarId={profile.avatarId} username={profile.username} size="sm" />
            </button>
          </div>
        </header>

        {/* Scrollable Screen Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-5 pb-28 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Offline Banner */}
      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-5 left-4 z-40 inline-flex items-center gap-2 rounded-xl bg-amber-500/95 px-3.5 py-2 text-xs font-semibold text-slate-950 shadow-lg"
        >
          <WifiOff className="h-3.5 w-3.5" />
          <span>Offline mode — local data active</span>
        </div>
      )}

      {/* Mobile Bottom Navigation: Home | Explore | Create (Center Orb) | Portals | Profile */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-indigo-300/20 bg-[#060916]/95 backdrop-blur-md pb-safe shadow-[0_-8px_32px_rgba(3,5,18,0.85)]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-violet-400/60 to-transparent"
        />
        <div className="grid grid-cols-5 items-center h-16 px-1">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className={`relative flex flex-col items-center justify-center gap-1 min-h-[48px] text-[11px] font-medium transition ${
              activeRoute === 'home' ? 'text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Home className={`h-5 w-5 ${activeRoute === 'home' ? 'text-violet-400' : ''}`} />
            <span>Home</span>
            {activeRoute === 'home' && (
              <span
                aria-hidden="true"
                className="h-0.5 w-6 rounded-full bg-gradient-to-r from-violet-400 to-sky-400"
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className={`relative flex flex-col items-center justify-center gap-1 min-h-[48px] text-[11px] font-medium transition ${
              activeRoute === 'explore' ? 'text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Compass className={`h-5 w-5 ${activeRoute === 'explore' ? 'text-sky-400' : ''}`} />
            <span>Explore</span>
            {activeRoute === 'explore' && (
              <span
                aria-hidden="true"
                className="h-0.5 w-6 rounded-full bg-gradient-to-r from-violet-400 to-sky-400"
              />
            )}
          </button>

          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => onNavigate('create')}
              aria-label="Create world"
              className={`-mt-6 h-14 w-14 rounded-full flex items-center justify-center text-white ring-4 ring-[#060916] transition active:scale-95 ${
                activeRoute === 'create'
                  ? 'bg-gradient-to-br from-lime-400 to-emerald-600 shadow-[0_6px_24px_rgba(132,204,22,0.5)]'
                  : 'bg-gradient-to-br from-violet-500 via-indigo-500 to-sky-500 shadow-[0_6px_26px_rgba(124,58,237,0.62)]'
              }`}
            >
              <Plus className="h-7 w-7 stroke-[2.5]" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('portals')}
            className={`relative flex flex-col items-center justify-center gap-1 min-h-[48px] text-[11px] font-medium transition ${
              activeRoute === 'portals' ? 'text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Orbit className={`h-5 w-5 ${activeRoute === 'portals' ? 'text-cyan-400' : ''}`} />
            <span>Portals</span>
            {activeRoute === 'portals' && (
              <span
                aria-hidden="true"
                className="h-0.5 w-6 rounded-full bg-gradient-to-r from-violet-400 to-sky-400"
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className={`relative flex flex-col items-center justify-center gap-1 min-h-[48px] text-[11px] font-medium transition ${
              activeRoute === 'profile' || activeRoute === 'settings' || activeRoute === 'missions'
                ? 'text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <User
              className={`h-5 w-5 ${
                activeRoute === 'profile' || activeRoute === 'settings' || activeRoute === 'missions'
                  ? 'text-violet-400'
                  : ''
              }`}
            />
            <span>Profile</span>
            {(activeRoute === 'profile' ||
              activeRoute === 'settings' ||
              activeRoute === 'missions') && (
              <span
                aria-hidden="true"
                className="h-0.5 w-6 rounded-full bg-gradient-to-r from-violet-400 to-sky-400"
              />
            )}
          </button>
        </div>
      </nav>
    </div>
  );
};
