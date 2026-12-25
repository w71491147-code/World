import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Edit3,
  Eye,
  Globe,
  ImagePlus,
  Lock,
  Plus,
  Sliders,
  Trash2,
  X,
} from 'lucide-react';
import { COVER_PRESETS } from '../data/seedData';
import type {
  AtmospherePreset,
  GravityPreset,
  LightingMood,
  TerrainPreset,
  World,
  WorldCategory,
  WorldPrivacy,
} from '../types/multiverse';
import { compressImageFile, createId } from '../utils/imageUtils';
import { CATEGORY_META } from '../components/WorldCard';
import { SafeImage } from '../components/SafeImage';

interface CreateWorldScreenProps {
  editingWorld: World | null;
  existingWorldCount: number;
  ownerName: string;
  onDirtyChange?: (dirty: boolean) => void;
  onSave: (world: World, isEdit: boolean) => void;
  onDelete: (worldId: string) => void;
  onCancel: () => void;
}

type BuilderTab = 'cover' | 'environment' | 'rules' | 'privacy' | 'preview';

const BUILDER_TABS: Array<{ id: BuilderTab; label: string }> = [
  { id: 'cover', label: 'Cover' },
  { id: 'environment', label: 'Lighting' },
  { id: 'rules', label: 'Rules' },
  { id: 'privacy', label: 'Privacy' },
  { id: 'preview', label: 'Preview' },
];

const CATEGORIES: WorldCategory[] = ['Adventure', 'Fantasy', 'Sci-Fi', 'Mystery', 'Nature', 'Cyber'];
const ATMOSPHERES: AtmospherePreset[] = [
  'Nebula Night',
  'Storm Dusk',
  'Bioluminescent Mist',
  'Solar Eclipse',
  'Sapphire Void',
  'Neon Twilight',
];
const TERRAINS: TerrainPreset[] = [
  'Floating Islands',
  'Obsidian Canyons',
  'Orbital Metropolis',
  'Ancient Canopy',
  'Volcanic Spires',
  'Crystal Observatory',
];
const GRAVITIES: GravityPreset[] = ['Zero-G', 'Low (0.35g)', 'Standard (1g)', 'Heavy (1.8g)'];
const LIGHTING_MOODS: Array<{
  id: LightingMood;
  label: string;
  ambient: number;
  fog: number;
  sky: string;
}> = [
  { id: 'Balanced', label: 'Balanced', ambient: 0.7, fog: 0.35, sky: '#090d22' },
  { id: 'Noir', label: 'Noir Dusk', ambient: 0.38, fog: 0.52, sky: '#050712' },
  { id: 'Ultraviolet', label: 'Ultraviolet', ambient: 0.85, fog: 0.38, sky: '#1a0c36' },
  { id: 'Radiant', label: 'Radiant', ambient: 1.15, fog: 0.22, sky: '#0b1d3d' },
  { id: 'Eclipse', label: 'Eclipse', ambient: 0.55, fog: 0.44, sky: '#1f1024' },
];

const SKY_SWATCHES = ['#090d22', '#120d26', '#0b1430', '#091a24', '#171022', '#07122b'];

export const CreateWorldScreen: React.FC<CreateWorldScreenProps> = ({
  editingWorld,
  existingWorldCount,
  ownerName,
  onDirtyChange,
  onSave,
  onDelete,
  onCancel,
}) => {
  const isEdit = Boolean(editingWorld);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [tab, setTab] = useState<BuilderTab>('cover');
  const [name, setName] = useState(editingWorld?.name ?? '');
  const [description, setDescription] = useState(editingWorld?.description ?? '');
  const [category, setCategory] = useState<WorldCategory>(editingWorld?.category ?? 'Adventure');
  const [coverImage, setCoverImage] = useState(
    editingWorld?.coverImage ?? COVER_PRESETS[0].src
  );

  const [atmosphere, setAtmosphere] = useState<AtmospherePreset>(
    editingWorld?.environment.atmosphere ?? 'Nebula Night'
  );
  const [terrain, setTerrain] = useState<TerrainPreset>(
    editingWorld?.environment.terrain ?? 'Floating Islands'
  );
  const [gravity, setGravity] = useState<GravityPreset>(
    editingWorld?.environment.gravity ?? 'Standard (1g)'
  );
  const [lightingMood, setLightingMood] = useState<LightingMood>(
    editingWorld?.environment.lightingMood ?? 'Balanced'
  );
  const [skyColor, setSkyColor] = useState(editingWorld?.environment.skyColor ?? '#090d22');
  const [fogDensity, setFogDensity] = useState(editingWorld?.environment.fogDensity ?? 0.35);
  const [ambientLight, setAmbientLight] = useState(editingWorld?.environment.ambientLight ?? 0.7);
  const [hasRingedPlanet, setHasRingedPlanet] = useState(
    editingWorld?.environment.hasRingedPlanet ?? true
  );
  const [timeCycle, setTimeCycle] = useState<World['environment']['timeCycle']>(
    editingWorld?.environment.timeCycle ?? 'Eternal Night'
  );

  const [allowPortals, setAllowPortals] = useState(editingWorld?.rules.allowPortals ?? true);
  const [allowFlight, setAllowFlight] = useState(editingWorld?.rules.allowFlight ?? true);
  const [physicsPreset, setPhysicsPreset] = useState<World['rules']['physicsPreset']>(
    editingWorld?.rules.physicsPreset ?? 'Floating'
  );
  const [weatherEffects, setWeatherEffects] = useState(editingWorld?.rules.weatherEffects ?? true);
  const [customNotes, setCustomNotes] = useState(editingWorld?.rules.customNotes ?? '');
  const [customRules, setCustomRules] = useState<string[]>(editingWorld?.rules.customRules ?? []);

  // Inline custom rule add/edit state
  const [newRuleText, setNewRuleText] = useState('');
  const [editingRuleIdx, setEditingRuleIdx] = useState<number | null>(null);
  const [editingRuleText, setEditingRuleText] = useState('');

  // Local privacy (simplified crisp Public / Private choice; existing local-shared / public-draft map cleanly to public-draft)
  const [privacy, setPrivacy] = useState<WorldPrivacy>(editingWorld?.privacy ?? 'private');

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showUnsavedPrompt, setShowUnsavedPrompt] = useState(false);

  // Baseline snapshot captured once per mount (App.tsx keys this screen by editingWorld?.id ?? 'new-world')
  const initialSnapshot = useMemo(
    () =>
      JSON.stringify({
        name: editingWorld?.name ?? '',
        description: editingWorld?.description ?? '',
        category: editingWorld?.category ?? 'Adventure',
        coverImage: editingWorld?.coverImage ?? COVER_PRESETS[0].src,
        atmosphere: editingWorld?.environment.atmosphere ?? 'Nebula Night',
        terrain: editingWorld?.environment.terrain ?? 'Floating Islands',
        gravity: editingWorld?.environment.gravity ?? 'Standard (1g)',
        lightingMood: editingWorld?.environment.lightingMood ?? 'Balanced',
        skyColor: editingWorld?.environment.skyColor ?? '#090d22',
        fogDensity: editingWorld?.environment.fogDensity ?? 0.35,
        ambientLight: editingWorld?.environment.ambientLight ?? 0.7,
        hasRingedPlanet: editingWorld?.environment.hasRingedPlanet ?? true,
        timeCycle: editingWorld?.environment.timeCycle ?? 'Eternal Night',
        allowPortals: editingWorld?.rules.allowPortals ?? true,
        allowFlight: editingWorld?.rules.allowFlight ?? true,
        physicsPreset: editingWorld?.rules.physicsPreset ?? 'Floating',
        weatherEffects: editingWorld?.rules.weatherEffects ?? true,
        customNotes: editingWorld?.rules.customNotes ?? '',
        customRules: editingWorld?.rules.customRules ?? [],
        privacy: editingWorld?.privacy ?? 'private',
      }),
    [editingWorld]
  );

  const currentSnapshot = useMemo(
    () =>
      JSON.stringify({
        name,
        description,
        category,
        coverImage,
        atmosphere,
        terrain,
        gravity,
        lightingMood,
        skyColor,
        fogDensity,
        ambientLight,
        hasRingedPlanet,
        timeCycle,
        allowPortals,
        allowFlight,
        physicsPreset,
        weatherEffects,
        customNotes,
        customRules,
        privacy,
      }),
    [
      name,
      description,
      category,
      coverImage,
      atmosphere,
      terrain,
      gravity,
      lightingMood,
      skyColor,
      fogDensity,
      ambientLight,
      hasRingedPlanet,
      timeCycle,
      allowPortals,
      allowFlight,
      physicsPreset,
      weatherEffects,
      customNotes,
      customRules,
      privacy,
    ]
  );

  const isDirty = currentSnapshot !== initialSnapshot;

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  // Warn browser tab reload/close when unsaved changes exist
  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const handleRequestCancel = () => {
    if (isDirty) {
      setShowUnsavedPrompt(true);
    } else {
      onDirtyChange?.(false);
      onCancel();
    }
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setUploading(true);
    try {
      const compressed = await compressImageFile(file, 720, 0.72);
      setCoverImage(compressed);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to process image.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const applyLightingMood = (mood: (typeof LIGHTING_MOODS)[number]) => {
    setLightingMood(mood.id);
    setAmbientLight(mood.ambient);
    setFogDensity(mood.fog);
    setSkyColor(mood.sky);
  };

  const handleAddRule = () => {
    const trimmed = newRuleText.trim();
    if (!trimmed) return;
    setCustomRules((prev) => [...prev, trimmed]);
    setNewRuleText('');
  };

  const handleStartEditRule = (idx: number) => {
    setEditingRuleIdx(idx);
    setEditingRuleText(customRules[idx] ?? '');
  };

  const handleSaveRuleEdit = () => {
    if (editingRuleIdx === null) return;
    const trimmed = editingRuleText.trim();
    if (!trimmed) return;
    setCustomRules((prev) => prev.map((item, i) => (i === editingRuleIdx ? trimmed : item)));
    setEditingRuleIdx(null);
    setEditingRuleText('');
  };

  const handleRemoveRule = (idx: number) => {
    setCustomRules((prev) => prev.filter((_, i) => i !== idx));
    if (editingRuleIdx === idx) {
      setEditingRuleIdx(null);
      setEditingRuleText('');
    }
  };

  const handleSubmit = () => {
    if (!name.trim()) {
      setTab('cover');
      setErrorMsg('Please enter a world name before saving.');
      return;
    }

    const now = new Date().toISOString();
    const angle = (existingWorldCount * 2.1) % (Math.PI * 2);
    const radiusX = 240 + ((existingWorldCount * 65) % 150);
    const radiusY = 140 + ((existingWorldCount * 45) % 90);
    const defaultCoords = {
      x: Math.round(Math.max(110, Math.min(890, 500 + Math.cos(angle) * radiusX))),
      y: Math.round(Math.max(95, Math.min(505, 300 + Math.sin(angle) * radiusY))),
    };

    const world: World = {
      id: editingWorld?.id ?? createId('world'),
      name: name.trim(),
      description:
        description.trim() || `A custom ${category.toLowerCase()} realm built in PROJECT ZERO.`,
      category,
      coverImage,
      environment: {
        atmosphere,
        terrain,
        gravity,
        skyColor,
        fogDensity,
        ambientLight,
        lightingMood,
        hasRingedPlanet,
        timeCycle,
      },
      rules: {
        allowPortals,
        allowFlight,
        physicsPreset,
        weatherEffects,
        customNotes: customNotes.trim(),
        customRules,
      },
      privacy,
      isFavorite: editingWorld?.isFavorite ?? false,
      isStarter: editingWorld?.isStarter ?? false,
      coordinates: editingWorld?.coordinates ?? defaultCoords,
      createdAt: editingWorld?.createdAt ?? now,
      updatedAt: now,
    };

    onDirtyChange?.(false);
    onSave(world, isEdit);
  };

  const catMeta = CATEGORY_META[category] ?? CATEGORY_META.Adventure;
  const CategoryIcon = catMeta.icon;
  const isCustomUpload = coverImage.startsWith('data:image/');
  const isPublic = privacy !== 'private';
  const previewBrightness = Math.max(0.7, Math.min(1.25, 0.65 + ambientLight * 0.4));

  const renderLivePreview = () => (
    <div className="rounded-3xl overflow-hidden border border-indigo-300/18 bg-[#0b1024] shadow-xl">
      <div className="relative aspect-[16/10] w-full overflow-hidden">
        <div
          className="h-full w-full transition-[filter] duration-200"
          style={{ filter: `brightness(${previewBrightness.toFixed(2)})` }}
        >
          <SafeImage
            src={coverImage}
            alt={name || 'World preview'}
            loading="eager"
            fallbackTitle={name || 'World Preview'}
            className="h-full w-full object-cover"
          />
        </div>
        {/* Real-time sky tint & fog preview layer */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none transition-opacity duration-200"
          style={{
            backgroundColor: skyColor,
            opacity: Math.min(0.5, fogDensity * 0.5),
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0b1024] via-[#0b1024]/30 to-transparent"
        />
        <div className="absolute bottom-3.5 left-4 right-4">
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-200/90">
            <span className="inline-flex items-center gap-1 font-medium">
              <CategoryIcon className={`h-3.5 w-3.5 ${catMeta.iconColor}`} />
              {category}
            </span>
            <span aria-hidden="true">·</span>
            <span>{ownerName}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              {isPublic ? <Globe className="h-3 w-3 text-sky-300" /> : <Lock className="h-3 w-3 text-slate-300" />}
              {isPublic ? 'Public (Local)' : 'Private'}
            </span>
          </div>
          <div className="mt-1 font-display text-xl font-bold text-white truncate">
            {name.trim() || 'Untitled World'}
          </div>
        </div>
      </div>

      <div className="p-4 space-y-3">
        <p className="text-xs leading-relaxed text-slate-300">
          {description.trim() || 'Your world description appears here as you edit.'}
        </p>

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-slate-400 font-mono">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full border border-white/25"
              style={{ backgroundColor: skyColor }}
            />
            {lightingMood}
          </span>
          <span>·</span>
          <span>{terrain}</span>
          <span>·</span>
          <span>{gravity}</span>
        </div>

        <div className="pt-2 border-t border-indigo-200/10 text-[11px] text-slate-300 space-y-1">
          <div>
            Portals: {allowPortals ? 'On' : 'Off'} · Flight: {allowFlight ? 'On' : 'Off'} ·{' '}
            Physics: {physicsPreset} · Weather: {weatherEffects ? 'On' : 'Off'}
          </div>
          {customRules.length > 0 && (
            <ul className="pt-1.5 space-y-1 text-slate-300">
              {customRules.map((rule, idx) => (
                <li key={`${rule}-${idx}`} className="flex items-start gap-1.5">
                  <Check className="h-3.5 w-3.5 text-violet-400 shrink-0 mt-0.5" />
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-5 animate-pz-fade-up max-w-5xl mx-auto pb-20 lg:pb-6">
      {/* Header with Unsaved Badge & Desktop Save/Cancel */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={handleRequestCancel}
            aria-label="Cancel and go back"
            className="h-11 w-11 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-slate-200 transition shrink-0"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-xl sm:text-3xl font-bold text-white truncate">
              {isEdit ? 'World Builder' : 'Create Your World'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 truncate">
              {isDirty ? 'Unsaved changes ready to save locally' : isEdit ? `Editing ${editingWorld?.name}` : 'Build and save a new world locally'}
            </p>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-2 shrink-0">
          {isEdit && editingWorld && !confirmDelete && (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-400/25 px-3.5 py-2.5 text-xs font-semibold text-red-300 transition min-h-[42px]"
            >
              <Trash2 className="h-4 w-4" />
              <span>Delete</span>
            </button>
          )}
          {isEdit && editingWorld && confirmDelete && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onDirtyChange?.(false);
                  onDelete(editingWorld.id);
                }}
                className="rounded-xl bg-red-600 hover:bg-red-500 px-3.5 py-2.5 text-xs font-semibold text-white min-h-[42px]"
              >
                Confirm Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded-xl bg-white/10 px-3 py-2.5 text-xs text-slate-200 min-h-[42px]"
              >
                No
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={handleRequestCancel}
            className="rounded-xl bg-white/[0.06] hover:bg-white/[0.12] px-4 py-2.5 text-xs font-semibold text-slate-200 transition min-h-[42px]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="inline-flex items-center gap-1.5 rounded-xl bg-lime-500 hover:bg-lime-400 px-5 py-2.5 text-xs font-bold text-slate-950 transition min-h-[42px]"
          >
            <Check className="h-4 w-4" />
            <span>{isEdit ? 'Save Changes' : 'Save World'}</span>
          </button>
        </div>
      </div>

      {/* Android-Friendly Quick Tab Bar (jump to any section instantly) */}
      <div
        role="tablist"
        aria-label="World Builder sections"
        className="grid grid-cols-5 gap-1.5 p-1 rounded-2xl bg-[#0a0f22] border border-indigo-200/15"
      >
        {BUILDER_TABS.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`rounded-xl py-2.5 px-1 text-[11px] sm:text-xs font-semibold transition min-h-[42px] whitespace-nowrap truncate ${
                active
                  ? 'pz-btn-violet text-white'
                  : 'text-slate-300 hover:text-white hover:bg-white/[0.05]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Error Notice */}
      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl bg-red-500/15 border border-red-400/35 px-4 py-3 text-xs font-medium text-red-200"
        >
          {errorMsg}
        </div>
      )}

      {/* Main Editor + Live Preview Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Active Section Panel */}
        <div className={`${tab === 'preview' ? 'lg:col-span-12' : 'lg:col-span-7'} pz-glass rounded-3xl p-4 sm:p-6 space-y-5`}>
          {tab === 'cover' && (
            <div className="space-y-4">
              <div>
                <label htmlFor="world-name" className="block text-xs font-semibold text-slate-200 mb-1.5">
                  World Name *
                </label>
                <input
                  id="world-name"
                  type="text"
                  maxLength={48}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="My Universe"
                  className="w-full h-12 px-4 rounded-xl bg-[#060916] border border-indigo-200/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-400"
                />
              </div>

              <div>
                <label htmlFor="world-desc" className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Description
                </label>
                <textarea
                  id="world-desc"
                  rows={3}
                  maxLength={280}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe landmarks, atmosphere, and the feel of this world..."
                  className="w-full p-3.5 rounded-xl bg-[#060916] border border-indigo-200/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-400 resize-none"
                />
              </div>

              <div>
                <label htmlFor="world-cat" className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Category
                </label>
                <select
                  id="world-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as WorldCategory)}
                  className="w-full h-12 px-3.5 rounded-xl bg-[#060916] border border-indigo-200/15 text-sm text-white focus:outline-none focus:border-violet-400"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat} className="bg-[#0b0f21]">
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="text-xs font-semibold text-slate-200">
                    Cinematic Cover {isCustomUpload ? '(Custom photo active)' : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/35 px-3 py-1.5 text-xs font-semibold text-sky-200 transition min-h-[38px]"
                  >
                    <ImagePlus className="h-3.5 w-3.5" />
                    <span>{uploading ? 'Optimizing…' : 'Upload Own'}</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleCoverUpload}
                  />
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {COVER_PRESETS.map((preset) => {
                    const selected = coverImage === preset.src;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setCoverImage(preset.src)}
                        className={`relative aspect-[4/3] rounded-xl overflow-hidden border-2 transition ${
                          selected
                            ? 'border-violet-400 ring-2 ring-violet-500/40'
                            : 'border-transparent opacity-75 hover:opacity-100'
                        }`}
                        title={preset.label}
                      >
                        <SafeImage
                          src={preset.src}
                          alt={preset.label}
                          className="h-full w-full object-cover"
                        />
                        {selected && (
                          <span className="absolute inset-0 bg-violet-500/20 flex items-center justify-center">
                            <Check className="h-5 w-5 text-white drop-shadow" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'environment' && (
            <div className="space-y-5">
              {/* Lighting Mood Presets */}
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200 mb-2">
                  <Sliders className="h-3.5 w-3.5 text-violet-400" />
                  Lighting Mood
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {LIGHTING_MOODS.map((mood) => {
                    const active = lightingMood === mood.id;
                    return (
                      <button
                        key={mood.id}
                        type="button"
                        onClick={() => applyLightingMood(mood)}
                        className={`rounded-xl py-2.5 px-2 text-xs font-semibold border transition min-h-[42px] ${
                          active
                            ? 'bg-violet-600/90 border-violet-300/60 text-white'
                            : 'bg-[#060916] border-indigo-200/15 text-slate-300 hover:text-white'
                        }`}
                      >
                        {mood.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="env-atmosphere" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    Atmosphere
                  </label>
                  <select
                    id="env-atmosphere"
                    value={atmosphere}
                    onChange={(e) => setAtmosphere(e.target.value as AtmospherePreset)}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#060916] border border-indigo-200/15 text-sm text-white focus:outline-none focus:border-violet-400"
                  >
                    {ATMOSPHERES.map((item) => (
                      <option key={item} value={item} className="bg-[#0b0f21]">
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="env-terrain" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    Terrain
                  </label>
                  <select
                    id="env-terrain"
                    value={terrain}
                    onChange={(e) => setTerrain(e.target.value as TerrainPreset)}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#060916] border border-indigo-200/15 text-sm text-white focus:outline-none focus:border-violet-400"
                  >
                    {TERRAINS.map((item) => (
                      <option key={item} value={item} className="bg-[#0b0f21]">
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="env-gravity" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    Gravity
                  </label>
                  <select
                    id="env-gravity"
                    value={gravity}
                    onChange={(e) => setGravity(e.target.value as GravityPreset)}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#060916] border border-indigo-200/15 text-sm text-white focus:outline-none focus:border-violet-400"
                  >
                    {GRAVITIES.map((item) => (
                      <option key={item} value={item} className="bg-[#0b0f21]">
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="env-cycle" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    Time Cycle
                  </label>
                  <select
                    id="env-cycle"
                    value={timeCycle}
                    onChange={(e) => setTimeCycle(e.target.value as World['environment']['timeCycle'])}
                    className="w-full h-11 px-3.5 rounded-xl bg-[#060916] border border-indigo-200/15 text-sm text-white focus:outline-none focus:border-violet-400"
                  >
                    <option value="Eternal Night" className="bg-[#0b0f21]">Eternal Night</option>
                    <option value="Twilight" className="bg-[#0b0f21]">Twilight</option>
                    <option value="Dynamic Cycle" className="bg-[#0b0f21]">Dynamic Cycle</option>
                    <option value="Eclipse" className="bg-[#0b0f21]">Eclipse</option>
                  </select>
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-200 mb-2">Sky Tint</span>
                <div className="flex items-center gap-2.5 flex-wrap">
                  {SKY_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setSkyColor(hex)}
                      aria-label={`Select sky color ${hex}`}
                      className={`h-10 w-10 rounded-xl border-2 transition ${
                        skyColor === hex ? 'border-white scale-105' : 'border-indigo-200/20'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <input
                    type="color"
                    value={skyColor}
                    onChange={(e) => setSkyColor(e.target.value)}
                    aria-label="Custom sky color"
                    className="h-10 w-12 rounded-lg bg-transparent border border-indigo-200/20 cursor-pointer"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex justify-between text-xs text-slate-300 mb-1.5">
                    <span>Atmospheric Fog</span>
                    <span className="font-mono tabular-nums">{Math.round(fogDensity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={fogDensity}
                    onChange={(e) => setFogDensity(Number(e.target.value))}
                    className="w-full accent-violet-500 h-8"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs text-slate-300 mb-1.5">
                    <span>Ambient Light</span>
                    <span className="font-mono tabular-nums">{ambientLight.toFixed(1)}</span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1.5}
                    step={0.1}
                    value={ambientLight}
                    onChange={(e) => setAmbientLight(Number(e.target.value))}
                    className="w-full accent-sky-400 h-8"
                  />
                </div>
              </div>

              <label className="flex items-center justify-between rounded-xl bg-[#060916] border border-indigo-200/12 px-4 py-3.5 cursor-pointer min-h-[48px]">
                <span className="text-sm text-slate-200">Ringed planet on horizon</span>
                <input
                  type="checkbox"
                  checked={hasRingedPlanet}
                  onChange={(e) => setHasRingedPlanet(e.target.checked)}
                  className="h-5 w-5 accent-violet-500"
                />
              </label>
            </div>
          )}

          {tab === 'rules' && (
            <div className="space-y-5">
              {/* Toggle Rules */}
              <div className="space-y-2.5">
                {[
                  {
                    label: 'Allow Portal Connections',
                    desc: 'Let portals link this world with other local realms.',
                    checked: allowPortals,
                    onChange: setAllowPortals,
                  },
                  {
                    label: 'Allow Flight (Phase 2 3D)',
                    desc: 'Enable airborne movement when 3D worlds launch.',
                    checked: allowFlight,
                    onChange: setAllowFlight,
                  },
                  {
                    label: 'Weather Effects',
                    desc: 'Enable mist, rain, or storms in the scene spec.',
                    checked: weatherEffects,
                    onChange: setWeatherEffects,
                  },
                ].map((toggle) => (
                  <label
                    key={toggle.label}
                    className="flex items-center justify-between gap-4 rounded-xl bg-[#060916] border border-indigo-200/12 px-4 py-3.5 cursor-pointer"
                  >
                    <div>
                      <div className="text-sm font-medium text-white">{toggle.label}</div>
                      <div className="text-xs text-slate-400">{toggle.desc}</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={toggle.checked}
                      onChange={(e) => toggle.onChange(e.target.checked)}
                      className="h-5 w-5 accent-violet-500 shrink-0"
                    />
                  </label>
                ))}
              </div>

              {/* Physics Preset */}
              <div>
                <span className="block text-xs font-semibold text-slate-200 mb-2">Physics Preset</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['Realistic', 'Arcade', 'Floating'] as const).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setPhysicsPreset(preset)}
                      className={`rounded-xl py-2.5 text-xs font-semibold transition min-h-[44px] ${
                        physicsPreset === preset
                          ? 'bg-violet-600 text-white'
                          : 'bg-[#060916] border border-indigo-200/15 text-slate-300 hover:text-white'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Add / Edit / Remove Custom World Rules */}
              <div className="pt-3 border-t border-indigo-200/12 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">
                    Custom World Rules ({customRules.length})
                  </span>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={120}
                    value={newRuleText}
                    onChange={(e) => setNewRuleText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddRule();
                      }
                    }}
                    placeholder="Add a rule (e.g. No heavy armor near portals)"
                    aria-label="New world rule"
                    className="flex-1 min-w-0 h-11 px-3.5 rounded-xl bg-[#060916] border border-indigo-200/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-400"
                  />
                  <button
                    type="button"
                    onClick={handleAddRule}
                    disabled={!newRuleText.trim()}
                    className="inline-flex items-center justify-center gap-1 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-40 px-4 h-11 text-xs font-semibold text-white transition shrink-0"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add</span>
                  </button>
                </div>

                {customRules.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    No custom rules added yet. Add rules above to define how this world behaves.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {customRules.map((rule, idx) => (
                      <li
                        key={idx}
                        className="rounded-xl bg-[#060916] border border-indigo-200/12 p-3 flex items-center gap-2"
                      >
                        {editingRuleIdx === idx ? (
                          <>
                            <input
                              type="text"
                              maxLength={120}
                              value={editingRuleText}
                              onChange={(e) => setEditingRuleText(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleSaveRuleEdit();
                                }
                              }}
                              aria-label="Edit rule text"
                              className="flex-1 min-w-0 h-9 px-3 rounded-lg bg-[#0b1024] border border-violet-400/50 text-xs text-white focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={handleSaveRuleEdit}
                              aria-label="Save rule edit"
                              className="h-9 w-9 rounded-lg bg-lime-500 text-slate-950 flex items-center justify-center shrink-0"
                            >
                              <Check className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingRuleIdx(null)}
                              aria-label="Cancel rule edit"
                              className="h-9 w-9 rounded-lg bg-white/10 text-slate-200 flex items-center justify-center shrink-0"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </>
                        ) : (
                          <>
                            <span className="flex-1 min-w-0 text-sm text-slate-200 break-words">
                              {rule}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleStartEditRule(idx)}
                              aria-label={`Edit rule: ${rule}`}
                              className="h-9 w-9 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 flex items-center justify-center shrink-0"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveRule(idx)}
                              aria-label={`Remove rule: ${rule}`}
                              className="h-9 w-9 rounded-lg text-slate-400 hover:text-red-300 hover:bg-red-500/15 flex items-center justify-center shrink-0"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <label htmlFor="rules-notes" className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Additional World Notes
                </label>
                <textarea
                  id="rules-notes"
                  rows={2}
                  maxLength={240}
                  value={customNotes}
                  onChange={(e) => setCustomNotes(e.target.value)}
                  placeholder="Optional lore or notes..."
                  className="w-full p-3.5 rounded-xl bg-[#060916] border border-indigo-200/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-violet-400 resize-none"
                />
              </div>
            </div>
          )}

          {tab === 'privacy' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-400 leading-relaxed mb-2">
                All worlds remain stored strictly on this device. Setting a world to Public marks it as public-ready locally with no online upload.
              </p>

              {(
                [
                  {
                    value: 'private' as const,
                    title: 'Private (Local)',
                    desc: 'Only marked for your personal local vault on this device.',
                    icon: Lock,
                  },
                  {
                    value: 'public-draft' as const,
                    title: 'Public (Local)',
                    desc: 'Marked public locally so it stands out as a featured/share-ready realm.',
                    icon: Globe,
                  },
                ]
              ).map((option) => {
                const selected =
                  option.value === 'private' ? privacy === 'private' : privacy !== 'private';
                const Icon = option.icon;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setPrivacy(option.value)}
                    className={`w-full flex items-start justify-between gap-4 rounded-2xl p-4 text-left border transition min-h-[76px] ${
                      selected
                        ? 'bg-violet-600/15 border-violet-400'
                        : 'bg-[#060916] border-indigo-200/12 hover:border-indigo-200/30'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <Icon
                        className={`h-5 w-5 mt-0.5 shrink-0 ${
                          selected ? 'text-violet-300' : 'text-slate-400'
                        }`}
                      />
                      <div>
                        <div className="text-sm font-semibold text-white">{option.title}</div>
                        <div className="mt-1 text-xs text-slate-400">{option.desc}</div>
                      </div>
                    </div>
                    <div
                      className={`h-5 w-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 ${
                        selected ? 'border-violet-400 bg-violet-500' : 'border-slate-600'
                      }`}
                    >
                      {selected && <Check className="h-3 w-3 text-white" />}
                    </div>
                  </button>
                );
              })}

              {isEdit && editingWorld && (
                <div className="pt-4 border-t border-indigo-200/12 sm:hidden">
                  {!confirmDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-red-500/10 border border-red-400/25 py-3 text-sm font-medium text-red-300 min-h-[46px]"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span>Delete World</span>
                    </button>
                  ) : (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onDirtyChange?.(false);
                          onDelete(editingWorld.id);
                        }}
                        className="flex-1 rounded-xl bg-red-600 py-3 text-sm font-semibold text-white min-h-[46px]"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="rounded-xl bg-white/10 px-4 py-3 text-sm text-slate-200 min-h-[46px]"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {tab === 'preview' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Eye className="h-4 w-4 text-sky-400" />
                <span>Live Preview Before Saving</span>
              </div>
              <div className="max-w-xl mx-auto">{renderLivePreview()}</div>
            </div>
          )}
        </div>

        {/* Desktop Side Preview Panel (visible alongside Cover, Lighting, Rules, Privacy) */}
        {tab !== 'preview' && (
          <aside className="hidden lg:block lg:col-span-5 space-y-3 lg:sticky lg:top-20">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-300 px-1">
              <Eye className="h-4 w-4 text-sky-400" />
              <span>Live Preview</span>
            </div>
            {renderLivePreview()}
          </aside>
        )}
      </div>

      {/* Mobile Sticky Save & Cancel Bar */}
      <div className="sm:hidden fixed bottom-16 left-0 right-0 z-20 px-3.5 py-2.5 bg-[#060916]/95 border-t border-indigo-300/15 backdrop-blur-md">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleRequestCancel}
            className="rounded-xl bg-white/[0.08] border border-indigo-200/15 py-3 text-sm font-semibold text-slate-100 min-h-[46px]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-lime-500 active:bg-lime-400 py-3 text-sm font-bold text-slate-950 min-h-[46px]"
          >
            <Check className="h-4 w-4" />
            <span>{isEdit ? 'Save World' : 'Create World'}</span>
          </button>
        </div>
      </div>

      {/* Unsaved Changes Warning Modal */}
      {showUnsavedPrompt && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Unsaved changes"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
        >
          <div className="pz-glass-solid w-full max-w-sm rounded-3xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <span className="h-10 w-10 rounded-xl bg-amber-500/20 text-amber-300 flex items-center justify-center shrink-0">
                <AlertTriangle className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-lg font-bold text-white">Unsaved Changes</h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  You have unsaved edits for {name.trim() || 'this world'}. Do you want to save them before leaving?
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setShowUnsavedPrompt(false);
                  handleSubmit();
                }}
                className="w-full rounded-xl bg-lime-500 hover:bg-lime-400 py-3 text-sm font-bold text-slate-950 min-h-[46px]"
              >
                Save & Exit
              </button>
              <button
                type="button"
                onClick={() => setShowUnsavedPrompt(false)}
                className="w-full rounded-xl bg-white/[0.08] hover:bg-white/[0.14] py-3 text-sm font-semibold text-white min-h-[46px]"
              >
                Keep Editing
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowUnsavedPrompt(false);
                  onDirtyChange?.(false);
                  onCancel();
                }}
                className="w-full rounded-xl py-2.5 text-xs font-semibold text-red-300 hover:bg-red-500/10 min-h-[42px]"
              >
                Discard Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
