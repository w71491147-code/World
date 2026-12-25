import React from 'react';
import {
  Bookmark,
  Compass,
  Cpu,
  Eye,
  Orbit,
  Sparkles,
  Trees,
  Zap,
} from 'lucide-react';
import type { World, WorldCategory } from '../types/multiverse';
import { SafeImage } from './SafeImage';

interface WorldCardProps {
  world: World;
  portalCount?: number;
  onSelect: (world: World) => void;
  onToggleFavorite: (worldId: string) => void;
  aspectClass?: string;
}

export const CATEGORY_META: Record<
  WorldCategory,
  {
    icon: React.ComponentType<{ className?: string }>;
    border: string;
    hover: string;
    iconColor: string;
  }
> = {
  Adventure: {
    icon: Compass,
    border: 'border-violet-400/25',
    hover: 'hover:border-violet-400/70 hover:shadow-[0_10px_26px_rgba(124,58,237,0.22)]',
    iconColor: 'text-violet-300',
  },
  'Sci-Fi': {
    icon: Cpu,
    border: 'border-sky-400/25',
    hover: 'hover:border-sky-400/70 hover:shadow-[0_10px_26px_rgba(56,189,248,0.2)]',
    iconColor: 'text-sky-300',
  },
  Fantasy: {
    icon: Sparkles,
    border: 'border-teal-400/25',
    hover: 'hover:border-teal-400/70 hover:shadow-[0_10px_26px_rgba(45,212,191,0.2)]',
    iconColor: 'text-teal-300',
  },
  Mystery: {
    icon: Eye,
    border: 'border-amber-400/25',
    hover: 'hover:border-amber-400/70 hover:shadow-[0_10px_26px_rgba(245,158,11,0.2)]',
    iconColor: 'text-amber-300',
  },
  Nature: {
    icon: Trees,
    border: 'border-emerald-400/25',
    hover: 'hover:border-emerald-400/70 hover:shadow-[0_10px_26px_rgba(52,211,153,0.2)]',
    iconColor: 'text-emerald-300',
  },
  Cyber: {
    icon: Zap,
    border: 'border-fuchsia-400/25',
    hover: 'hover:border-fuchsia-400/70 hover:shadow-[0_10px_26px_rgba(217,70,239,0.22)]',
    iconColor: 'text-fuchsia-300',
  },
};

export const WorldCard: React.FC<WorldCardProps> = ({
  world,
  portalCount = 0,
  onSelect,
  onToggleFavorite,
  aspectClass = 'aspect-[4/3]',
}) => {
  const meta = CATEGORY_META[world.category] ?? CATEGORY_META.Adventure;
  const CategoryIcon = meta.icon;

  return (
    <article
      className={`group relative rounded-2xl overflow-hidden bg-[#090d1f] border transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.985] ${meta.border} ${meta.hover}`}
    >
      <div className={`relative ${aspectClass} w-full overflow-hidden`}>
        <button
          type="button"
          onClick={() => onSelect(world)}
          className="block h-full w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-400"
        >
          <SafeImage
            src={world.coverImage}
            alt={world.name}
            fallbackTitle={world.name}
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.06] group-active:scale-[1.04]"
          />
          {/* Balanced obsidian bottom scrim for effortless contrast on mobile and desktop */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#040612] via-[#040612]/52 to-transparent"
          />
          {/* Subtle top inner rim gleam */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent"
          />

          <div className="absolute inset-x-0 bottom-0 p-2.5 sm:p-3.5">
            <h3 className="font-display text-[13px] sm:text-base font-bold text-white leading-tight truncate drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
              {world.name}
            </h3>
            <div className="mt-1 flex items-center justify-between gap-1.5 text-[11px] sm:text-xs text-slate-200/90">
              <span className="inline-flex items-center gap-1 min-w-0 truncate">
                <CategoryIcon className={`h-3 w-3 shrink-0 ${meta.iconColor}`} />
                <span className="truncate">{world.category}</span>
              </span>
              {portalCount > 0 && (
                <span className="inline-flex items-center gap-0.5 text-sky-300 font-mono tabular-nums shrink-0 text-[10px] sm:text-[11px]">
                  <Orbit className="h-3 w-3" />
                  {portalCount}
                </span>
              )}
            </div>
            <div className="mt-0.5 text-[10px] sm:text-[11px] text-slate-300/80 truncate">
              {world.environment.terrain}
            </div>
          </div>
        </button>

        {/* Favorite button with generous 44px mobile touch area */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(world.id);
          }}
          aria-label={
            world.isFavorite
              ? `Remove ${world.name} from favorites`
              : `Save ${world.name} to favorites`
          }
          className="absolute top-1.5 right-1.5 h-10 w-10 sm:h-11 sm:w-11 rounded-xl flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
        >
          <span
            className={`h-8 w-8 sm:h-9 sm:w-9 rounded-lg flex items-center justify-center border transition ${
              world.isFavorite
                ? 'bg-violet-600/92 border-violet-300/50 text-white shadow-[0_3px_12px_rgba(124,58,237,0.45)]'
                : 'bg-[#060916]/68 border-white/15 text-slate-100 hover:bg-[#0c122a]/90'
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${world.isFavorite ? 'fill-current' : ''}`} />
          </span>
        </button>
      </div>
    </article>
  );
};
