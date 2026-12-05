import { NativeModules, Platform } from 'react-native';

const FAVORITES_KEY = 'vb_favorite_template_ids';
const RECENT_KEY = 'vb_recent_template_ids';
export const MAX_RECENT_TEMPLATES = 8;

interface NativeVbStorageModule {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<boolean>;
}

const nativeStorage =
  Platform.OS === 'android'
    ? (NativeModules.VbStorageModule as NativeVbStorageModule | undefined)
    : undefined;

const memoryFallbackStore: Record<string, string> = {};

async function readJsonStringArray(key: string): Promise<string[]> {
  try {
    const raw = nativeStorage
      ? await nativeStorage.getItem(key)
      : memoryFallbackStore[key] ?? null;
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter((item): item is string => typeof item === 'string');
  } catch {
    return [];
  }
}

async function writeJsonStringArray(
  key: string,
  values: ReadonlyArray<string>,
): Promise<void> {
  const serialized = JSON.stringify(values);
  memoryFallbackStore[key] = serialized;
  if (nativeStorage) {
    try {
      await nativeStorage.setItem(key, serialized);
    } catch {
      // Non-fatal persistence warning; memory state still stays intact
    }
  }
}

export function toggleFavoriteIdList(
  currentIds: ReadonlyArray<string>,
  templateId: string,
): string[] {
  if (currentIds.includes(templateId)) {
    return currentIds.filter(id => id !== templateId);
  }
  return [templateId, ...currentIds];
}

export function pushRecentIdList(
  currentIds: ReadonlyArray<string>,
  templateId: string,
  limit: number = MAX_RECENT_TEMPLATES,
): string[] {
  const deduped = currentIds.filter(id => id !== templateId);
  return [templateId, ...deduped].slice(0, Math.max(1, limit));
}

export async function loadTemplatePreferences(): Promise<{
  favoriteIds: string[];
  recentIds: string[];
}> {
  const [favoriteIds, recentIds] = await Promise.all([
    readJsonStringArray(FAVORITES_KEY),
    readJsonStringArray(RECENT_KEY),
  ]);
  return { favoriteIds, recentIds };
}

export async function saveFavoriteTemplateIds(
  favoriteIds: ReadonlyArray<string>,
): Promise<void> {
  await writeJsonStringArray(FAVORITES_KEY, favoriteIds);
}

export async function saveRecentTemplateIds(
  recentIds: ReadonlyArray<string>,
): Promise<void> {
  await writeJsonStringArray(RECENT_KEY, recentIds);
}
