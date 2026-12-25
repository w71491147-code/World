import { createInitialMultiverseData } from '../data/seedData';
import type { MultiverseData } from '../types/multiverse';

const STORAGE_KEY = 'project_zero_multiverse_v1';

export interface MultiverseRepository {
  load(): MultiverseData;
  save(data: MultiverseData): { ok: boolean; error?: string };
  reset(): MultiverseData;
  clearAll(): MultiverseData;
  exportJson(data: MultiverseData): string;
  importJson(raw: string): { ok: true; data: MultiverseData } | { ok: false; error: string };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function mergeWithDefaults(parsed: Partial<MultiverseData>): MultiverseData {
  const fallback = createInitialMultiverseData();
  return {
    schemaVersion: 1,
    worlds: Array.isArray(parsed.worlds) ? parsed.worlds : fallback.worlds,
    portals: Array.isArray(parsed.portals) ? parsed.portals : fallback.portals,
    portalHistory: Array.isArray(parsed.portalHistory) ? parsed.portalHistory : [],
    profile: isRecord(parsed.profile)
      ? { ...fallback.profile, ...parsed.profile }
      : fallback.profile,
    settings: isRecord(parsed.settings)
      ? { ...fallback.settings, ...parsed.settings }
      : fallback.settings,
    tracking: isRecord(parsed.tracking)
      ? {
          exploredWorldIds: Array.isArray(parsed.tracking.exploredWorldIds)
            ? parsed.tracking.exploredWorldIds
            : [],
          mapVisited: Boolean(parsed.tracking.mapVisited),
          userCreatedWorldCount:
            typeof parsed.tracking.userCreatedWorldCount === 'number'
              ? parsed.tracking.userCreatedWorldCount
              : 0,
          userCreatedPortalCount:
            typeof parsed.tracking.userCreatedPortalCount === 'number'
              ? parsed.tracking.userCreatedPortalCount
              : 0,
        }
      : fallback.tracking,
  };
}

/**
 * Phase 1 LocalStorage implementation.
 * Phase 2 Supabase sync can implement the exact same `MultiverseRepository` contract
 * without changing any UI component code.
 */
export const localMultiverseRepository: MultiverseRepository = {
  load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = createInitialMultiverseData();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
        return seed;
      }
      const parsed = JSON.parse(raw) as unknown;
      if (!isRecord(parsed)) {
        return createInitialMultiverseData();
      }
      return mergeWithDefaults(parsed as Partial<MultiverseData>);
    } catch {
      return createInitialMultiverseData();
    }
  },

  save(data) {
    try {
      const serialized = JSON.stringify(data);
      window.localStorage.setItem(STORAGE_KEY, serialized);
      return { ok: true };
    } catch (err) {
      const isQuota =
        err instanceof DOMException &&
        (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED');
      return {
        ok: false,
        error: isQuota
          ? 'Local storage is full. Try removing large uploaded images or exporting a backup.'
          : 'Unable to save data to local storage on this device.',
      };
    }
  },

  reset() {
    const seed = createInitialMultiverseData();
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    } catch {
      // Ignore storage write error during reset fallback
    }
    return seed;
  },

  clearAll() {
    const fallback = createInitialMultiverseData();
    const empty: MultiverseData = {
      ...fallback,
      worlds: [],
      portals: [],
      portalHistory: [],
      tracking: {
        exploredWorldIds: [],
        mapVisited: false,
        userCreatedWorldCount: 0,
        userCreatedPortalCount: 0,
      },
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(empty));
    } catch {
      // Ignore storage write error
    }
    return empty;
  },

  exportJson(data) {
    return JSON.stringify(data, null, 2);
  },

  importJson(raw) {
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (!isRecord(parsed) || !Array.isArray(parsed.worlds)) {
        return { ok: false, error: 'Invalid backup file. Expected a PROJECT ZERO JSON export.' };
      }
      const normalized = mergeWithDefaults(parsed as Partial<MultiverseData>);
      const saveResult = this.save(normalized);
      if (!saveResult.ok) {
        return { ok: false, error: saveResult.error ?? 'Could not store imported backup.' };
      }
      return { ok: true, data: normalized };
    } catch {
      return { ok: false, error: 'Backup file could not be parsed as valid JSON.' };
    }
  },
};

export function getStorageUsageBytes(): number {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY) ?? '';
    return new Blob([raw]).size;
  } catch {
    return 0;
  }
}
