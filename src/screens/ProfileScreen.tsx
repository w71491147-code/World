import React, { useRef, useState } from 'react';
import { Check, Edit3, ImagePlus, Settings, Trophy, X } from 'lucide-react';
import { AVATAR_PRESETS } from '../data/seedData';
import type {
  AppRoute,
  LevelProgress,
  PortalConnection,
  UserProfile,
  World,
} from '../types/multiverse';
import { compressImageFile } from '../utils/imageUtils';
import { AvatarBadge } from '../components/AvatarBadge';
import { WorldCard } from '../components/WorldCard';

interface ProfileScreenProps {
  profile: UserProfile;
  worlds: World[];
  portals: PortalConnection[];
  levelProgress: LevelProgress;
  onUpdateProfile: (profile: UserProfile) => void;
  onOpenWorld: (world: World) => void;
  onToggleFavorite: (worldId: string) => void;
  onNavigate: (route: AppRoute) => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  profile,
  worlds,
  portals,
  levelProgress,
  onUpdateProfile,
  onOpenWorld,
  onToggleFavorite,
  onNavigate,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [editing, setEditing] = useState(false);
  const [username, setUsername] = useState(profile.username);
  const [handle, setHandle] = useState(profile.handle);
  const [bio, setBio] = useState(profile.bio);
  const [avatarId, setAvatarId] = useState(profile.avatarId);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [collectionTab, setCollectionTab] = useState<'created' | 'favorites'>('created');

  const favorites = worlds.filter((w) => w.isFavorite);
  const customWorlds = worlds.filter((w) => !w.isStarter);
  const displayWorlds = collectionTab === 'favorites' ? favorites : worlds;

  const portalCountForWorld = (worldId: string) =>
    portals.filter((p) => p.fromWorldId === worldId || p.toWorldId === worldId).length;

  const startEditing = () => {
    setUsername(profile.username);
    setHandle(profile.handle);
    setBio(profile.bio);
    setAvatarId(profile.avatarId);
    setErrorMsg(null);
    setEditing(true);
  };

  const handleSave = () => {
    const cleanName = username.trim();
    if (!cleanName) {
      setErrorMsg('Username cannot be empty.');
      return;
    }
    const cleanHandle = handle.trim().startsWith('@')
      ? handle.trim()
      : `@${handle.trim() || cleanName.toLowerCase().replace(/\s+/g, '')}`;

    onUpdateProfile({
      username: cleanName,
      handle: cleanHandle,
      bio: bio.trim(),
      avatarId,
      profileCustomized: true,
      updatedAt: new Date().toISOString(),
    });
    setEditing(false);
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    try {
      const compressed = await compressImageFile(file, 320, 0.78);
      setAvatarId(compressed);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to upload avatar.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-7 animate-pz-fade-up max-w-4xl mx-auto">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Profile</h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('missions')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] px-3.5 py-2 text-xs font-medium text-slate-100 transition min-h-[40px]"
          >
            <Trophy className="h-4 w-4 text-amber-300" />
            <span>Missions</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] px-3.5 py-2 text-xs font-medium text-slate-100 transition min-h-[40px]"
          >
            <Settings className="h-4 w-4" />
            <span>Settings</span>
          </button>
        </div>
      </div>

      {/* Profile Identity Card */}
      <section className="pz-glass rounded-3xl p-6">
        {!editing ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              <AvatarBadge avatarId={profile.avatarId} username={profile.username} size="xl" />
              <div>
                <h2 className="font-display text-2xl font-bold text-white">
                  {profile.username}
                </h2>
                <p className="text-sm text-violet-300">{profile.handle}</p>
                <p className="mt-2 text-sm text-slate-300 max-w-md leading-relaxed">
                  {profile.bio || 'No bio set yet.'}
                </p>
                <div className="mt-3 text-xs font-mono tabular-nums text-slate-400">
                  Lv.{levelProgress.level} {levelProgress.rankTitle} · {levelProgress.totalXp} XP
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={startEditing}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 hover:bg-violet-500 px-4 py-2.5 text-sm font-semibold text-white transition self-start sm:self-center min-h-[44px] whitespace-nowrap"
            >
              <Edit3 className="h-4 w-4" />
              <span>Edit Profile</span>
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-white">Edit Profile</h2>
              <button
                type="button"
                onClick={() => setEditing(false)}
                aria-label="Cancel profile editing"
                className="h-9 w-9 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 flex items-center justify-center"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl bg-red-500/15 border border-red-400/30 px-4 py-2.5 text-xs text-red-200"
              >
                {errorMsg}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-4">
              <AvatarBadge avatarId={avatarId} username={username || 'U'} size="lg" />
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] px-3.5 py-2 text-xs font-medium text-white transition"
                >
                  <ImagePlus className="h-4 w-4 text-sky-300" />
                  <span>Upload Photo</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarUpload}
                />
                <div className="flex items-center gap-2 flex-wrap">
                  {AVATAR_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setAvatarId(preset.id)}
                      title={preset.label}
                      className={`h-8 w-8 rounded-full bg-gradient-to-br ${preset.gradient} text-[10px] font-bold text-white transition ${
                        avatarId === preset.id ? 'ring-2 ring-white scale-105' : 'opacity-70 hover:opacity-100'
                      }`}
                    >
                      {preset.initials}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="profile-username" className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Username
                </label>
                <input
                  id="profile-username"
                  type="text"
                  maxLength={32}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full h-11 px-4 rounded-xl bg-[#060916] border border-indigo-200/15 text-sm text-white focus:outline-none focus:border-violet-400"
                />
              </div>
              <div>
                <label htmlFor="profile-handle" className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Handle
                </label>
                <input
                  id="profile-handle"
                  type="text"
                  maxLength={24}
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  className="w-full h-11 px-4 rounded-xl bg-[#060916] border border-indigo-200/15 text-sm text-white focus:outline-none focus:border-violet-400"
                />
              </div>
            </div>

            <div>
              <label htmlFor="profile-bio" className="block text-xs font-semibold text-slate-300 mb-1.5">
                Bio
              </label>
              <textarea
                id="profile-bio"
                rows={2}
                maxLength={160}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full p-3.5 rounded-xl bg-[#060916] border border-indigo-200/15 text-sm text-white focus:outline-none focus:border-violet-400 resize-none"
              />
            </div>

            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded-xl bg-white/[0.06] hover:bg-white/[0.12] px-4 py-2.5 text-sm text-slate-200 min-h-[44px]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 rounded-xl bg-lime-500 hover:bg-lime-400 px-5 py-2.5 text-sm font-bold text-slate-950 min-h-[44px]"
              >
                <Check className="h-4 w-4" />
                <span>Save Profile</span>
              </button>
            </div>
          </div>
        )}

        {/* Real Local Stats (zero fake followers/multiplayer numbers) */}
        <div className="mt-6 pt-5 border-t border-indigo-200/10 grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="font-display text-2xl font-bold text-white font-mono tabular-nums">
              {worlds.length}
            </div>
            <div className="text-xs text-slate-400 mt-0.5">
              Worlds ({customWorlds.length} custom)
            </div>
          </div>
          <div>
            <div className="font-display text-2xl font-bold text-white font-mono tabular-nums">
              {favorites.length}
            </div>
            <div className="text-xs text-slate-400 mt-0.5">Favorites</div>
          </div>
          <div>
            <div className="font-display text-2xl font-bold text-white font-mono tabular-nums">
              {portals.length}
            </div>
            <div className="text-xs text-slate-400 mt-0.5">Portals</div>
          </div>
        </div>
      </section>

      {/* Created Worlds / Favorites Collection */}
      <section className="space-y-4">
        <div className="inline-flex items-center p-1 rounded-xl bg-[#0c1126] border border-indigo-200/15">
          <button
            type="button"
            onClick={() => setCollectionTab('created')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition min-h-[38px] ${
              collectionTab === 'created'
                ? 'bg-violet-600 text-white'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            All Worlds ({worlds.length})
          </button>
          <button
            type="button"
            onClick={() => setCollectionTab('favorites')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition min-h-[38px] ${
              collectionTab === 'favorites'
                ? 'bg-violet-600 text-white'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Favorites ({favorites.length})
          </button>
        </div>

        {displayWorlds.length === 0 ? (
          <div className="pz-glass rounded-2xl p-8 text-center text-sm text-slate-400">
            {collectionTab === 'favorites'
              ? 'No favorited worlds yet. Tap the bookmark icon on any world card.'
              : 'No worlds saved yet. Tap Create to build your first realm.'}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4">
            {displayWorlds.map((world) => (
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
    </div>
  );
};
