import React, { useState } from 'react';
import { Award, CheckCircle2, Compass, Globe, Orbit, Star } from 'lucide-react';
import type {
  AchievementStatus,
  AppRoute,
  LevelProgress,
  MissionStatus,
} from '../types/multiverse';

interface MissionsScreenProps {
  missions: MissionStatus[];
  achievements: AchievementStatus[];
  levelProgress: LevelProgress;
  onNavigate: (route: AppRoute) => void;
}

const ACCENT_ICON_BG: Record<MissionStatus['accent'], string> = {
  violet: 'bg-violet-500/20 text-violet-300 border-violet-400/30',
  blue: 'bg-sky-500/20 text-sky-300 border-sky-400/30',
  lime: 'bg-lime-500/20 text-lime-300 border-lime-400/30',
  amber: 'bg-amber-500/20 text-amber-300 border-amber-400/30',
};

const ACCENT_BAR: Record<MissionStatus['accent'], string> = {
  violet: 'from-violet-500 to-fuchsia-400',
  blue: 'from-blue-500 to-sky-400',
  lime: 'from-lime-500 to-emerald-400',
  amber: 'from-amber-500 to-orange-400',
};

export const MissionsScreen: React.FC<MissionsScreenProps> = ({
  missions,
  achievements,
  levelProgress,
  onNavigate,
}) => {
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');

  const visibleMissions = missions.filter((m) => {
    if (filter === 'active') return !m.completed;
    if (filter === 'completed') return m.completed;
    return true;
  });

  const completedCount = missions.filter((m) => m.completed).length;
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  const getMissionIcon = (id: string) => {
    if (id.includes('world')) return Globe;
    if (id.includes('portal') || id.includes('connect')) return Orbit;
    if (id.includes('explore') || id.includes('map')) return Compass;
    return Star;
  };

  return (
    <div className="space-y-7 animate-pz-fade-up">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Missions</h1>
        <p className="mt-1 text-sm text-slate-400">
          Complete real actions inside your local multiverse to earn XP, level up, and unlock achievements.
        </p>
      </div>

      {/* Level & XP Overview */}
      <section className="pz-glass rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-5">
        <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-amber-500/30 via-violet-600/30 to-indigo-900 border border-amber-300/35 flex items-center justify-center shrink-0">
          <Award className="h-8 w-8 text-amber-300" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-white">
              Lv.{levelProgress.level} {levelProgress.rankTitle}
            </h2>
            <span className="text-xs font-mono tabular-nums text-violet-300">
              {levelProgress.currentLevelXp} / {levelProgress.nextLevelXp} XP
            </span>
          </div>
          <div className="mt-3 h-2.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-500 via-indigo-400 to-sky-400 transition-all duration-300"
              style={{ width: `${Math.max(4, levelProgress.percentage)}%` }}
            />
          </div>
          <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400 font-mono tabular-nums">
            <span>Total XP: {levelProgress.totalXp}</span>
            <span>Missions: {completedCount}/{missions.length}</span>
            <span>Achievements: {unlockedCount}/{achievements.length}</span>
          </div>
        </div>
      </section>

      {/* Filter Tabs */}
      <div className="inline-flex items-center p-1 rounded-xl bg-[#0c1126] border border-indigo-200/15">
        {(
          [
            { key: 'all', label: 'All' },
            { key: 'active', label: 'Active' },
            { key: 'completed', label: 'Completed' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition min-h-[38px] ${
              filter === tab.key
                ? 'bg-violet-600 text-white'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Mission Cards */}
      <section className="space-y-3">
        {visibleMissions.length === 0 ? (
          <div className="pz-glass rounded-2xl p-8 text-center text-sm text-slate-400">
            No missions match this filter.
          </div>
        ) : (
          visibleMissions.map((mission) => {
            const Icon = getMissionIcon(mission.id);
            const pct = Math.min(100, Math.round((mission.progress / mission.target) * 100));
            return (
              <article
                key={mission.id}
                className="pz-glass rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4"
              >
                <div
                  className={`h-12 w-12 rounded-2xl border flex items-center justify-center shrink-0 ${
                    mission.completed
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35'
                      : ACCENT_ICON_BG[mission.accent]
                  }`}
                >
                  {mission.completed ? (
                    <CheckCircle2 className="h-6 w-6" />
                  ) : (
                    <Icon className="h-6 w-6" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-display text-base font-semibold text-white">
                      {mission.title}
                    </h3>
                    <span className="text-xs font-mono tabular-nums text-violet-300 font-semibold">
                      +{mission.xpReward} XP
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                    {mission.description}
                  </p>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="flex-1 h-2 rounded-full bg-white/[0.08] overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r transition-all duration-300 ${
                          mission.completed ? 'from-emerald-400 to-lime-400' : ACCENT_BAR[mission.accent]
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-xs font-mono tabular-nums text-slate-300 shrink-0">
                      {mission.progress}/{mission.target}
                    </span>
                  </div>
                </div>

                {!mission.completed && (
                  <button
                    type="button"
                    onClick={() => onNavigate(mission.actionRoute)}
                    className="rounded-xl bg-white/[0.07] hover:bg-violet-600 px-4 py-2 text-xs font-semibold text-white transition whitespace-nowrap shrink-0 min-h-[40px]"
                  >
                    {mission.actionLabel}
                  </button>
                )}
              </article>
            );
          })
        )}
      </section>

      {/* Achievements */}
      <section>
        <h2 className="font-display text-lg font-semibold text-white mb-3">
          Achievements ({unlockedCount}/{achievements.length})
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {achievements.map((ach) => (
            <div
              key={ach.id}
              className={`rounded-2xl p-4 border transition ${
                ach.unlocked
                  ? 'bg-gradient-to-br from-violet-950/70 to-[#0b1024] border-violet-400/40'
                  : 'bg-[#090d1f] border-indigo-200/10 opacity-65'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <Award
                  className={`h-5 w-5 ${ach.unlocked ? 'text-amber-300' : 'text-slate-500'}`}
                />
                <span className="text-[11px] font-medium text-slate-300">
                  {ach.unlocked ? 'Unlocked' : 'Locked'}
                </span>
              </div>
              <div className="font-display text-sm font-semibold text-white">{ach.title}</div>
              <div className="mt-1 text-xs text-slate-400">{ach.requirement}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
