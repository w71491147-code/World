import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  History,
  Orbit,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  PortalConnection,
  PortalEnergyColor,
  PortalHistoryEntry,
  World,
} from '../types/multiverse';
import { createId, formatRelativeDate } from '../utils/imageUtils';
import { SafeImage } from '../components/SafeImage';

interface PortalsScreenProps {
  worlds: World[];
  portals: PortalConnection[];
  history: PortalHistoryEntry[];
  preselectedFromWorldId: string | null;
  onCreatePortal: (portal: PortalConnection) => void;
  onDeletePortal: (portalId: string) => void;
  onEnterPortal: (portal: PortalConnection, fromWorldId: string) => void;
  onClearHistory: () => void;
  onCreateWorld: () => void;
}

const ENERGY_OPTIONS: Array<{ value: PortalEnergyColor; label: string; dot: string }> = [
  { value: 'violet', label: 'Violet', dot: 'bg-violet-500' },
  { value: 'electric-blue', label: 'Electric Blue', dot: 'bg-blue-500' },
  { value: 'cyan', label: 'Cyan', dot: 'bg-teal-400' },
  { value: 'amber', label: 'Amber', dot: 'bg-amber-400' },
];

export const PortalsScreen: React.FC<PortalsScreenProps> = ({
  worlds,
  portals,
  history,
  preselectedFromWorldId,
  onCreatePortal,
  onDeletePortal,
  onEnterPortal,
  onClearHistory,
  onCreateWorld,
}) => {
  const [fromWorldId, setFromWorldId] = useState(
    preselectedFromWorldId ?? worlds[0]?.id ?? ''
  );
  const [toWorldId, setToWorldId] = useState(
    worlds.find((w) => w.id !== (preselectedFromWorldId ?? worlds[0]?.id))?.id ?? ''
  );
  const [portalName, setPortalName] = useState('');
  const [energyColor, setEnergyColor] = useState<PortalEnergyColor>('electric-blue');
  const [bidirectional, setBidirectional] = useState(true);
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (worlds.length === 0) {
      setFromWorldId('');
      setToWorldId('');
      return;
    }

    const validFrom =
      preselectedFromWorldId && worlds.some((w) => w.id === preselectedFromWorldId)
        ? preselectedFromWorldId
        : worlds.some((w) => w.id === fromWorldId)
          ? fromWorldId
          : worlds[0].id;

    if (validFrom !== fromWorldId) {
      setFromWorldId(validFrom);
    }

    if (!worlds.some((w) => w.id === toWorldId) || toWorldId === validFrom) {
      const nextDest = worlds.find((w) => w.id !== validFrom)?.id ?? '';
      setToWorldId(nextDest);
    }
  }, [preselectedFromWorldId, worlds, fromWorldId, toWorldId]);

  const worldMap = new Map(worlds.map((w) => [w.id, w]));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromWorldId || !toWorldId) {
      setErrorMsg('Select both an origin and destination world.');
      return;
    }
    if (fromWorldId === toWorldId) {
      setErrorMsg('Origin and destination must be two different worlds.');
      return;
    }
    const fromWorld = worldMap.get(fromWorldId);
    const toWorld = worldMap.get(toWorldId);
    if (!fromWorld || !toWorld) {
      setErrorMsg('Selected worlds are unavailable.');
      return;
    }

    const portal: PortalConnection = {
      id: createId('portal'),
      name: portalName.trim() || `${fromWorld.name.split(' ')[0]}–${toWorld.name.split(' ')[0]} Gate`,
      fromWorldId,
      toWorldId,
      bidirectional,
      energyColor,
      notes: notes.trim(),
      createdAt: new Date().toISOString(),
    };

    onCreatePortal(portal);
    setPortalName('');
    setNotes('');
    setErrorMsg(null);
  };

  if (worlds.length < 2) {
    return (
      <div className="pz-glass rounded-3xl p-10 text-center max-w-lg mx-auto animate-pz-fade-up">
        <Orbit className="h-10 w-10 mx-auto text-sky-400 mb-3" />
        <h1 className="font-display text-2xl font-bold text-white">Need Two Worlds</h1>
        <p className="mt-2 text-sm text-slate-400">
          Portals link two locally saved realities. Create at least two worlds to forge your first gateway.
        </p>
        <button
          type="button"
          onClick={onCreateWorld}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-violet-600 hover:bg-violet-500 px-5 py-2.5 text-sm font-semibold text-white transition"
        >
          <Plus className="h-4 w-4" />
          <span>Create World</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-7 animate-pz-fade-up">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Portals</h1>
        <p className="mt-1 text-sm text-slate-400">
          Connect two local worlds, save your gateways, and step directly into any destination.
        </p>
      </div>

      {/* Create Portal Form */}
      <form onSubmit={handleSubmit} className="pz-glass rounded-3xl p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-white">Connect Two Worlds</h2>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl bg-red-500/15 border border-red-400/30 px-4 py-2.5 text-xs text-red-200"
          >
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-end">
          <div className="md:col-span-5">
            <label htmlFor="portal-from" className="block text-xs font-semibold text-slate-300 mb-1.5">
              Origin World
            </label>
            <select
              id="portal-from"
              value={fromWorldId}
              onChange={(e) => setFromWorldId(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#060916] border border-indigo-200/15 text-sm text-white focus:outline-none focus:border-violet-400"
            >
              {worlds.map((w) => (
                <option key={w.id} value={w.id} className="bg-[#0b0f21]">
                  {w.name}
                </option>
              ))}
            </select>
          </div>

          <div className="hidden md:flex md:col-span-1 justify-center pb-2.5">
            <button
              type="button"
              onClick={() => {
                setFromWorldId(toWorldId);
                setToWorldId(fromWorldId);
              }}
              aria-label="Swap worlds"
              className="h-9 w-9 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-sky-300 transition"
            >
              <ArrowLeftRight className="h-4 w-4" />
            </button>
          </div>

          <div className="md:col-span-5">
            <label htmlFor="portal-to" className="block text-xs font-semibold text-slate-300 mb-1.5">
              Destination World
            </label>
            <select
              id="portal-to"
              value={toWorldId}
              onChange={(e) => setToWorldId(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#060916] border border-indigo-200/15 text-sm text-white focus:outline-none focus:border-violet-400"
            >
              {worlds.map((w) => (
                <option key={w.id} value={w.id} className="bg-[#0b0f21]">
                  {w.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="portal-name" className="block text-xs font-semibold text-slate-300 mb-1.5">
              Portal Name
            </label>
            <input
              id="portal-name"
              type="text"
              maxLength={40}
              value={portalName}
              onChange={(e) => setPortalName(e.target.value)}
              placeholder="Eclipse Bridge"
              className="w-full h-11 px-4 rounded-xl bg-[#060916] border border-indigo-200/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-400"
            />
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-300 mb-1.5">Portal Hue</span>
            <div className="grid grid-cols-4 gap-2">
              {ENERGY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setEnergyColor(opt.value)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl h-11 text-xs font-medium border transition ${
                    energyColor === opt.value
                      ? 'bg-white/[0.09] border-violet-400 text-white'
                      : 'bg-[#060916] border-indigo-200/12 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span className={`h-2.5 w-2.5 rounded-full ${opt.dot}`} />
                  <span className="hidden sm:inline">{opt.label.split(' ')[0]}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
          <label className="inline-flex items-center gap-2.5 text-sm text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={bidirectional}
              onChange={(e) => setBidirectional(e.target.checked)}
              className="h-4 w-4 accent-violet-500"
            />
            <span>Two-way connection</span>
          </label>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 px-5 py-2.5 text-sm font-semibold text-white transition min-h-[44px]"
          >
            <Plus className="h-4 w-4" />
            <span>Save Portal</span>
          </button>
        </div>
      </form>

      {/* Active Portal Connections */}
      <section>
        <h2 className="font-display text-lg font-semibold text-white mb-3">
          Saved Connections ({portals.length})
        </h2>
        {portals.length === 0 ? (
          <div className="pz-glass rounded-2xl p-8 text-center text-sm text-slate-400">
            No portals connected yet. Use the form above to link two worlds.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {portals.map((portal) => {
              const from = worldMap.get(portal.fromWorldId);
              const to = worldMap.get(portal.toWorldId);
              if (!from || !to) return null;
              const ringColor =
                portal.energyColor === 'violet'
                  ? 'border-violet-400/60'
                  : portal.energyColor === 'cyan'
                    ? 'border-teal-400/60'
                    : portal.energyColor === 'amber'
                      ? 'border-amber-400/60'
                      : 'border-sky-400/60';

              return (
                <article
                  key={portal.id}
                  className="pz-glass rounded-2xl p-4 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display text-base font-semibold text-white truncate">
                        {portal.name}
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {portal.bidirectional ? 'Two-way gateway' : 'One-way gateway'} ·{' '}
                        {formatRelativeDate(portal.createdAt)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeletePortal(portal.id)}
                      aria-label={`Delete portal ${portal.name}`}
                      className="h-9 w-9 rounded-lg text-slate-400 hover:text-red-300 hover:bg-red-500/10 flex items-center justify-center transition shrink-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Origin -> Portal Ring -> Destination */}
                  <div className="flex items-center gap-3">
                    <div className="flex-1 min-w-0 flex items-center gap-2.5">
                      <SafeImage
                        src={from.coverImage}
                        alt={from.name}
                        className="h-11 w-11 rounded-xl object-cover shrink-0"
                      />
                      <span className="text-xs font-medium text-slate-200 truncate">
                        {from.name}
                      </span>
                    </div>

                    <div
                      className={`h-9 w-9 rounded-full border-2 ${ringColor} bg-[#060916] flex items-center justify-center shrink-0`}
                    >
                      <Orbit className="h-4 w-4 text-white/90" />
                    </div>

                    <div className="flex-1 min-w-0 flex items-center justify-end gap-2.5">
                      <span className="text-xs font-medium text-slate-200 truncate text-right">
                        {to.name}
                      </span>
                      <SafeImage
                        src={to.coverImage}
                        alt={to.name}
                        className="h-11 w-11 rounded-xl object-cover shrink-0"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onEnterPortal(portal, from.id)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-violet-600/90 hover:bg-violet-500 px-3 py-2 text-xs font-semibold text-white transition min-h-[42px]"
                    >
                      <span>Enter to {to.name}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    {portal.bidirectional && (
                      <button
                        type="button"
                        onClick={() => onEnterPortal(portal, to.id)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] px-3 py-2 text-xs font-medium text-slate-200 transition min-h-[42px]"
                      >
                        <span>Return</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Portal Travel History */}
      <section className="pz-glass rounded-2xl p-5">
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 className="font-display text-lg font-semibold text-white inline-flex items-center gap-2">
            <History className="h-5 w-5 text-sky-400" />
            <span>Portal History</span>
          </h2>
          {history.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="text-xs font-medium text-slate-400 hover:text-red-300 transition"
            >
              Clear History
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <p className="text-sm text-slate-400">
            No portal jumps recorded yet. Enter any saved portal above to log your journey.
          </p>
        ) : (
          <ul className="divide-y divide-indigo-200/10">
            {history.slice(0, 12).map((entry) => {
              const fromName = worldMap.get(entry.fromWorldId)?.name ?? 'Removed World';
              const toName = worldMap.get(entry.toWorldId)?.name ?? 'Removed World';
              return (
                <li
                  key={entry.id}
                  className="py-3 flex items-center justify-between gap-4 text-sm"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-white truncate">{entry.portalName}</div>
                    <div className="text-xs text-slate-400 truncate">
                      {fromName} → {toName}
                    </div>
                  </div>
                  <span className="text-xs text-slate-500 font-mono whitespace-nowrap shrink-0">
                    {formatRelativeDate(entry.visitedAt)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};
