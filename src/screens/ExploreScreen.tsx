import React, { useMemo, useState } from 'react';
import { Bookmark, LayoutGrid, Map as MapIcon, Plus, Search } from 'lucide-react';
import type { PortalConnection, World, WorldCategory } from '../types/multiverse';
import { MultiverseMap } from '../components/MultiverseMap';
import { WorldCard } from '../components/WorldCard';

interface ExploreScreenProps {
  worlds: World[];
  portals: PortalConnection[];
  searchQuery: string;
  showGridOnMap: boolean;
  onSearchChange: (value: string) => void;
  onOpenWorld: (world: World) => void;
  onToggleFavorite: (worldId: string) => void;
  onEnterPortal: (portal: PortalConnection, fromWorldId: string) => void;
  onMapVisited: () => void;
  onCreateWorld: () => void;
}

type CategoryFilter = 'All' | 'Favorites' | WorldCategory;

const FILTERS: CategoryFilter[] = [
  'All',
  'Favorites',
  'Adventure',
  'Fantasy',
  'Sci-Fi',
  'Mystery',
  'Nature',
  'Cyber',
];

export const ExploreScreen: React.FC<ExploreScreenProps> = ({
  worlds,
  portals,
  searchQuery,
  showGridOnMap,
  onSearchChange,
  onOpenWorld,
  onToggleFavorite,
  onEnterPortal,
  onMapVisited,
  onCreateWorld,
}) => {
  const [selectedFilter, setSelectedFilter] = useState<CategoryFilter>('All');
  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');

  const handleModeChange = (mode: 'grid' | 'map') => {
    setViewMode(mode);
    if (mode === 'map') {
      onMapVisited();
    }
  };

  const filteredWorlds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return worlds.filter((w) => {
      const matchesFilter =
        selectedFilter === 'All'
          ? true
          : selectedFilter === 'Favorites'
            ? w.isFavorite
            : w.category === selectedFilter;
      if (!matchesFilter) return false;
      if (!q) return true;
      return (
        w.name.toLowerCase().includes(q) ||
        w.description.toLowerCase().includes(q) ||
        w.category.toLowerCase().includes(q) ||
        w.environment.terrain.toLowerCase().includes(q)
      );
    });
  }, [worlds, selectedFilter, searchQuery]);

  const portalCountForWorld = (worldId: string) =>
    portals.filter((p) => p.fromWorldId === worldId || p.toWorldId === worldId).length;

  return (
    <div className="space-y-6 animate-pz-fade-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Explore Multiverse
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Browse your locally saved worlds, filter favorites, or survey the star map.
          </p>
        </div>

        {/* View Toggle */}
        <div className="inline-flex items-center p-1 rounded-xl bg-[#0c1126] border border-indigo-200/15 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => handleModeChange('grid')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition min-h-[38px] whitespace-nowrap ${
              viewMode === 'grid'
                ? 'bg-violet-600 text-white'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>Worlds</span>
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('map')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition min-h-[38px] whitespace-nowrap ${
              viewMode === 'map'
                ? 'bg-violet-600 text-white'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" />
            <span>Multiverse Map</span>
          </button>
        </div>
      </div>

      {/* Search + Category Filters */}
      <div className="space-y-3">
        <div className="relative max-w-lg">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search worlds by name, terrain, or category..."
            aria-label="Search multiverse worlds"
            className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#0c1126] border border-indigo-200/15 text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-violet-400 transition"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {FILTERS.map((filter) => {
            const active = selectedFilter === filter;
            return (
              <button
                key={filter}
                type="button"
                onClick={() => setSelectedFilter(filter)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 min-h-[38px] transition ${
                  active
                    ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-[0_4px_16px_rgba(124,58,237,0.35)]'
                    : 'bg-[#0c1126] border border-indigo-200/12 text-slate-300 hover:text-white hover:border-violet-400/35'
                }`}
              >
                {filter === 'Favorites' && <Bookmark className="h-3.5 w-3.5" />}
                <span>{filter}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Content */}
      {viewMode === 'map' ? (
        <MultiverseMap
          worlds={filteredWorlds}
          portals={portals}
          showGrid={showGridOnMap}
          onOpenWorld={onOpenWorld}
          onEnterPortal={onEnterPortal}
        />
      ) : filteredWorlds.length === 0 ? (
        <div className="pz-glass rounded-2xl p-10 text-center">
          <p className="font-display text-lg font-semibold text-white">
            No matching worlds found
          </p>
          <p className="mt-1.5 text-sm text-slate-400">
            {selectedFilter === 'Favorites'
              ? 'Bookmark worlds using the save icon on any card to keep them here.'
              : 'Try clearing your search filter or build a new custom world.'}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {(selectedFilter !== 'All' || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedFilter('All');
                  onSearchChange('');
                }}
                className="rounded-xl bg-white/[0.07] hover:bg-white/[0.12] px-4 py-2.5 text-sm font-medium text-slate-100 transition min-h-[44px]"
              >
                Reset Filters
              </button>
            )}
            <button
              type="button"
              onClick={onCreateWorld}
              className="inline-flex items-center gap-2 rounded-xl bg-violet-600 hover:bg-violet-500 px-4 py-2.5 text-sm font-semibold text-white transition min-h-[44px]"
            >
              <Plus className="h-4 w-4" />
              <span>Create World</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4">
          {filteredWorlds.map((world) => (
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
    </div>
  );
};
