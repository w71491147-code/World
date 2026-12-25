import React, { useMemo, useRef, useState } from 'react';
import { ArrowRight, Maximize2, Minus, Orbit, Plus } from 'lucide-react';
import type { PortalConnection, PortalEnergyColor, World } from '../types/multiverse';

interface MultiverseMapProps {
  worlds: World[];
  portals: PortalConnection[];
  showGrid: boolean;
  onOpenWorld: (world: World) => void;
  onEnterPortal: (portal: PortalConnection, fromWorldId: string) => void;
}

const PORTAL_STROKE: Record<PortalEnergyColor, string> = {
  violet: '#a855f7',
  'electric-blue': '#3b82f6',
  cyan: '#2dd4bf',
  amber: '#f59e0b',
};

const NODE_COLORS = ['#8b5cf6', '#38bdf8', '#2dd4bf', '#a78bfa', '#f59e0b', '#60a5fa'];

export const MultiverseMap: React.FC<MultiverseMapProps> = ({
  worlds,
  portals,
  showGrid,
  onOpenWorld,
  onEnterPortal,
}) => {
  const [selectedWorldId, setSelectedWorldId] = useState<string | null>(worlds[0]?.id ?? null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; originX: number; originY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
  });

  const worldMap = useMemo(() => new Map(worlds.map((w) => [w.id, w])), [worlds]);
  const selectedWorld = selectedWorldId ? worldMap.get(selectedWorldId) ?? null : null;

  const selectedPortals = useMemo(() => {
    if (!selectedWorld) return [];
    return portals.filter(
      (p) => p.fromWorldId === selectedWorld.id || (p.bidirectional && p.toWorldId === selectedWorld.id)
    );
  }, [portals, selectedWorld]);

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if ((e.target as Element).closest('[data-node="true"]')) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setPan({
      x: Math.max(-260, Math.min(260, dragRef.current.originX + dx)),
      y: Math.max(-180, Math.min(180, dragRef.current.originY + dy)),
    });
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  // Fixed lightweight starfield (deterministic so no re-render jitter)
  const stars = useMemo(
    () =>
      Array.from({ length: 48 }, (_, i) => ({
        x: ((i * 197 + 43) % 980) + 10,
        y: ((i * 131 + 29) % 580) + 10,
        r: (i % 3 === 0 ? 1.8 : 1.1),
        o: 0.25 + ((i * 17) % 50) / 100,
      })),
    []
  );

  return (
    <div className="space-y-4">
      <div className="relative rounded-2xl overflow-hidden bg-[#060814] border border-indigo-200/15 h-[360px] sm:h-[460px]">
        {/* Controls overlay */}
        <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.2).toFixed(2))))}
            aria-label="Zoom in"
            className="h-9 w-9 rounded-lg bg-[#0b1024]/90 border border-indigo-200/15 text-slate-200 hover:text-white flex items-center justify-center transition"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.2).toFixed(2))))}
            aria-label="Zoom out"
            className="h-9 w-9 rounded-lg bg-[#0b1024]/90 border border-indigo-200/15 text-slate-200 hover:text-white flex items-center justify-center transition"
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={resetView}
            aria-label="Reset map view"
            className="h-9 w-9 rounded-lg bg-[#0b1024]/90 border border-indigo-200/15 text-slate-200 hover:text-white flex items-center justify-center transition"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>

        <div className="absolute top-3 left-4 z-10 text-xs text-slate-400 pointer-events-none">
          Drag to pan · Tap any world node
        </div>

        <svg
          viewBox="0 0 1000 600"
          className="h-full w-full touch-none cursor-grab active:cursor-grabbing select-none"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          <defs>
            <radialGradient id="map-nebula-1" cx="25%" cy="35%" r="45%">
              <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#060814" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="map-nebula-2" cx="76%" cy="52%" r="42%">
              <stop offset="0%" stopColor="#2563eb" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#060814" stopOpacity="0" />
            </radialGradient>
          </defs>

          <rect width="1000" height="600" fill="#060814" />
          <rect width="1000" height="600" fill="url(#map-nebula-1)" />
          <rect width="1000" height="600" fill="url(#map-nebula-2)" />

          <g
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: '500px 300px',
              transition: dragRef.current.active ? 'none' : 'transform 180ms ease-out',
            }}
          >
            {/* Optional coordinate grid */}
            {showGrid && (
              <g stroke="rgba(148, 163, 255, 0.06)" strokeWidth="1">
                {Array.from({ length: 11 }, (_, i) => (
                  <line key={`v-${i}`} x1={i * 100} y1="0" x2={i * 100} y2="600" />
                ))}
                {Array.from({ length: 7 }, (_, i) => (
                  <line key={`h-${i}`} x1="0" y1={i * 100} x2="1000" y2={i * 100} />
                ))}
              </g>
            )}

            {/* Starfield */}
            {stars.map((s, idx) => (
              <circle key={idx} cx={s.x} cy={s.y} r={s.r} fill="#e2e8f0" opacity={s.o} />
            ))}

            {/* Portal Connections */}
            {portals.map((portal) => {
              const from = worldMap.get(portal.fromWorldId);
              const to = worldMap.get(portal.toWorldId);
              if (!from || !to) return null;
              const midX = (from.coordinates.x + to.coordinates.x) / 2;
              const midY = (from.coordinates.y + to.coordinates.y) / 2 - 28;
              const stroke = PORTAL_STROKE[portal.energyColor];
              const isHighlighted =
                selectedWorldId === from.id || selectedWorldId === to.id;

              return (
                <g key={portal.id}>
                  <path
                    d={`M ${from.coordinates.x} ${from.coordinates.y} Q ${midX} ${midY} ${to.coordinates.x} ${to.coordinates.y}`}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={isHighlighted ? 3.5 : 2}
                    strokeDasharray={portal.bidirectional ? undefined : '8 6'}
                    opacity={isHighlighted ? 0.92 : 0.45}
                  />
                </g>
              );
            })}

            {/* World Nodes */}
            {worlds.map((world, idx) => {
              const isSelected = selectedWorld?.id === world.id;
              const color = NODE_COLORS[idx % NODE_COLORS.length];
              return (
                <g
                  key={world.id}
                  data-node="true"
                  transform={`translate(${world.coordinates.x}, ${world.coordinates.y})`}
                  onClick={() => setSelectedWorldId(world.id)}
                  className="cursor-pointer"
                >
                  {isSelected && (
                    <circle
                      r="34"
                      fill="none"
                      stroke={color}
                      strokeWidth="1.8"
                      opacity="0.7"
                    />
                  )}
                  <circle r="22" fill="#0b1024" stroke={color} strokeWidth={isSelected ? 3 : 2} />
                  <circle r="11" fill={color} opacity={isSelected ? 0.95 : 0.65} />
                  <text
                    y="40"
                    textAnchor="middle"
                    fill={isSelected ? '#ffffff' : '#cbd5e1'}
                    fontSize="13"
                    fontWeight={isSelected ? '600' : '500'}
                    fontFamily="Outfit, system-ui, sans-serif"
                  >
                    {world.name}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* Selected World Inspector */}
      {selectedWorld ? (
        <div className="pz-glass rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-xs text-slate-400">
              {selectedWorld.category} · {selectedWorld.environment.terrain} ·{' '}
              {selectedPortals.length} outgoing portal{selectedPortals.length === 1 ? '' : 's'}
            </div>
            <h3 className="mt-1 font-display text-lg font-semibold text-white truncate">
              {selectedWorld.name}
            </h3>
            {selectedPortals.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-2">
                {selectedPortals.map((portal) => {
                  const destId =
                    portal.fromWorldId === selectedWorld.id ? portal.toWorldId : portal.fromWorldId;
                  const dest = worldMap.get(destId);
                  if (!dest) return null;
                  return (
                    <button
                      key={portal.id}
                      type="button"
                      onClick={() => onEnterPortal(portal, selectedWorld.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600/20 hover:bg-violet-600/35 border border-violet-400/30 px-3 py-1.5 text-xs font-medium text-violet-200 transition"
                    >
                      <Orbit className="h-3.5 w-3.5" />
                      <span>{dest.name}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => onOpenWorld(selectedWorld)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 hover:bg-violet-500 px-4 py-2.5 text-sm font-semibold text-white transition whitespace-nowrap shrink-0 min-h-[44px]"
          >
            <span>Open World</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="pz-glass rounded-2xl p-6 text-center text-sm text-slate-400">
          Create a world to see it plotted on your multiverse map.
        </div>
      )}
    </div>
  );
};
