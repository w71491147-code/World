import React, { useRef, useState } from 'react';
import {
  Database,
  Download,
  Play,
  RotateCcw,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react';
import type { AppSettings, GraphicsQuality, MultiverseData } from '../types/multiverse';
import { getStorageUsageBytes, localMultiverseRepository } from '../services/storageAdapter';
import { GRAPHICS_QUALITY_OPTIONS, resolveGraphicsQuality } from '../utils/graphicsQuality';
import { formatBytes } from '../utils/imageUtils';
import { PWAInstallButton } from '../components/PWAInstallButton';

interface SettingsScreenProps {
  data: MultiverseData;
  onUpdateSettings: (settings: AppSettings) => void;
  onImportData: (data: MultiverseData) => void;
  onResetStarters: () => void;
  onClearAll: () => void;
  onReplaySplash: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  data,
  onUpdateSettings,
  onImportData,
  onResetStarters,
  onClearAll,
  onReplaySplash,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const usedBytes = getStorageUsageBytes();

  const toggle = (key: 'performanceMode' | 'reducedSplash' | 'showGridOnMap' | 'portalSoundCues') => {
    onUpdateSettings({
      ...data.settings,
      [key]: !data.settings[key],
    });
  };

  const activeQuality = resolveGraphicsQuality(
    data.settings.graphicsQuality,
    data.settings.performanceMode,
  );

  const setGraphicsQuality = (quality: GraphicsQuality) => {
    onUpdateSettings({
      ...data.settings,
      graphicsQuality: quality,
    });
  };

  const handleExport = () => {
    const json = localMultiverseRepository.exportJson(data);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `project-zero-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setStatusMsg('Local backup exported as JSON.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = localMultiverseRepository.importJson(text);
      if (result.ok) {
        onImportData(result.data);
        setStatusMsg(`Imported ${result.data.worlds.length} worlds from backup.`);
      } else {
        setStatusMsg(result.error);
      }
    } catch {
      setStatusMsg('Could not read the selected file.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6 animate-pz-fade-up max-w-3xl mx-auto">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Settings</h1>
        <p className="mt-1 text-sm text-slate-400">
          Optimize performance for Android devices, manage local backups, and view APK packaging steps.
        </p>
      </div>

      {statusMsg && (
        <div
          role="status"
          className="rounded-xl bg-sky-500/15 border border-sky-400/30 px-4 py-3 text-xs font-medium text-sky-100"
        >
          {statusMsg}
        </div>
      )}

      {/* Performance & Visual Preferences */}
      <section className="pz-glass rounded-3xl p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-white">Experience & Performance</h2>

        {[
          {
            key: 'performanceMode' as const,
            title: 'Low-RAM Performance Mode',
            desc: 'Disables blur filters and ambient rotation loops for smoother Android performance.',
          },
          {
            key: 'reducedSplash' as const,
            title: 'Shorten Splash Intro',
            desc: 'Opens the Home dashboard faster when launching the app.',
          },
          {
            key: 'showGridOnMap' as const,
            title: 'Show Coordinate Grid on Map',
            desc: 'Display subtle sector lines inside the interactive multiverse map.',
          },
        ].map((item) => (
          <label
            key={item.key}
            className="flex items-center justify-between gap-4 py-2 border-b border-indigo-200/10 last:border-b-0 cursor-pointer"
          >
            <div>
              <div className="text-sm font-medium text-white">{item.title}</div>
              <div className="text-xs text-slate-400 mt-0.5">{item.desc}</div>
            </div>
            <input
              type="checkbox"
              checked={data.settings[item.key]}
              onChange={() => toggle(item.key)}
              className="h-5 w-5 accent-violet-500 shrink-0"
            />
          </label>
        ))}

        <div className="py-2 border-b border-indigo-200/10 space-y-2.5">
          <div>
            <div className="text-sm font-medium text-white">3D Preview Graphics Quality</div>
            <div className="text-xs text-slate-400 mt-0.5">
              Defaults to Low on Android phones. Keeps the 30 FPS limit on every setting.
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {GRAPHICS_QUALITY_OPTIONS.map((opt) => {
              const active = opt.value === activeQuality;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setGraphicsQuality(opt.value)}
                  aria-pressed={active}
                  className={`rounded-xl border px-3 py-2.5 text-left transition min-h-[44px] ${
                    active
                      ? 'bg-violet-600/30 border-violet-400/70 text-white'
                      : 'bg-white/[0.04] border-indigo-200/12 text-slate-300 hover:bg-white/[0.09]'
                  }`}
                >
                  <div className="text-xs font-semibold">{opt.label}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-2 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onReplaySplash}
            className="inline-flex items-center gap-2 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] px-4 py-2.5 text-xs font-semibold text-white transition min-h-[42px]"
          >
            <Play className="h-3.5 w-3.5" />
            <span>Replay Splash Screen</span>
          </button>
          <PWAInstallButton />
        </div>
      </section>

      {/* Local Storage & Backups */}
      <section className="pz-glass rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-base font-semibold text-white inline-flex items-center gap-2">
            <Database className="h-4 w-4 text-violet-400" />
            <span>Local Storage & Backup</span>
          </h2>
          <span className="text-xs font-mono tabular-nums text-slate-400">
            {formatBytes(usedBytes)} used
          </span>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          All worlds, portals, history, and profile edits stay on this device via LocalStorage.
          The repository interface is decoupled so Supabase cloud sync can plug in during a later phase.
        </p>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600/90 hover:bg-violet-500 px-4 py-2.5 text-xs font-semibold text-white transition min-h-[42px]"
          >
            <Download className="h-4 w-4" />
            <span>Export JSON Backup</span>
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] px-4 py-2.5 text-xs font-semibold text-white transition min-h-[42px]"
          >
            <Upload className="h-4 w-4" />
            <span>Import Backup</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={handleImportFile}
          />
        </div>

        <div className="pt-3 border-t border-indigo-200/10 flex flex-wrap gap-2.5">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] px-4 py-2 text-xs font-medium text-slate-200 transition min-h-[40px]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restore Starter Worlds</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetStarters();
                  setConfirmReset(false);
                  setStatusMsg('Starter worlds and defaults restored.');
                }}
                className="rounded-xl bg-amber-500 hover:bg-amber-400 px-3.5 py-2 text-xs font-semibold text-slate-950 min-h-[40px]"
              >
                Confirm Restore
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-xl bg-white/10 px-3 py-2 text-xs text-slate-200 min-h-[40px]"
              >
                Cancel
              </button>
            </div>
          )}

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-400/20 px-4 py-2 text-xs font-medium text-red-300 transition min-h-[40px]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear All Local Data</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearAll();
                  setConfirmClear(false);
                  setStatusMsg('All local worlds and portals cleared.');
                }}
                className="rounded-xl bg-red-600 hover:bg-red-500 px-3.5 py-2 text-xs font-semibold text-white min-h-[40px]"
              >
                Confirm Wipe
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="rounded-xl bg-white/10 px-3 py-2 text-xs text-slate-200 min-h-[40px]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Capacitor Android APK Packaging Guide */}
      <section className="pz-glass rounded-3xl p-5 sm:p-6 space-y-3">
        <h2 className="font-display text-base font-semibold text-white inline-flex items-center gap-2">
          <Smartphone className="h-4 w-4 text-sky-400" />
          <span>Android APK Packaging (Capacitor)</span>
        </h2>
        <p className="text-xs text-slate-400 leading-relaxed">
          <code>capacitor.config.json</code> and <code>.github/workflows/android-apk.yml</code> are
          configured for app ID <span className="text-slate-200 font-mono">com.projectzero.multiverse</span>.
          Push to GitHub and download <strong>PROJECT-ZERO-debug-apk</strong> from the Actions tab,
          or build locally with Android Studio:
        </p>
        <pre className="overflow-x-auto rounded-xl bg-[#050712] border border-indigo-200/12 p-4 text-[11px] leading-relaxed font-mono text-sky-200">
{`npm install @capacitor/core@7 @capacitor/cli@7 @capacitor/android@7
npm run build
npx cap add android
npx cap sync android
npx cap open android`}
        </pre>
      </section>
    </div>
  );
};
