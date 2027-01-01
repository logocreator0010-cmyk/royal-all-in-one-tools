import {
  AdState,
  AppSettings,
  CompressionStats,
  FavoriteConversion,
  QrHistoryItem,
  SavedBirthday,
} from '../types/app';
import {DEFAULT_ADMOB_CONFIG} from '../services/admob';

const KEYS = {
  settings: 'aio_royal_settings_v1',
  adState: 'aio_royal_ads_v1',
  qrHistory: 'aio_royal_qr_history_v1',
  birthdays: 'aio_royal_birthdays_v1',
  conversions: 'aio_royal_fav_conversions_v1',
  compressionStats: 'aio_royal_compress_stats_v1',
};

export const DEFAULT_SETTINGS: AppSettings = {
  hapticsEnabled: true,
  defaultImageQuality: 80,
  defaultQrPreset: 'royal',
  personalizedAds: false,
  bannerAdUnitId: DEFAULT_ADMOB_CONFIG.bannerTestId,
  rewardedAdUnitId: DEFAULT_ADMOB_CONFIG.rewardedTestId,
  testMode: true,
};

export const DEFAULT_AD_STATE: AdState = {
  adFreeUntil: 0,
  rewardCredits: 0,
  adsWatched: 0,
};

export const DEFAULT_COMPRESSION_STATS: CompressionStats = {
  filesProcessed: 0,
  bytesSaved: 0,
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in restricted browsing contexts
  }
}

export const loadSettings = (): AppSettings => ({
  ...DEFAULT_SETTINGS,
  ...readJson<Partial<AppSettings>>(KEYS.settings, {}),
});

export const saveSettings = (settings: AppSettings): void =>
  writeJson(KEYS.settings, settings);

export const loadAdState = (): AdState => ({
  ...DEFAULT_AD_STATE,
  ...readJson<Partial<AdState>>(KEYS.adState, {}),
});

export const saveAdState = (state: AdState): void =>
  writeJson(KEYS.adState, state);

export const loadQrHistory = (): QrHistoryItem[] =>
  readJson<QrHistoryItem[]>(KEYS.qrHistory, []);

export const saveQrHistory = (items: QrHistoryItem[]): void =>
  writeJson(KEYS.qrHistory, items.slice(0, 15));

export const loadSavedBirthdays = (): SavedBirthday[] =>
  readJson<SavedBirthday[]>(KEYS.birthdays, []);

export const saveBirthdays = (items: SavedBirthday[]): void =>
  writeJson(KEYS.birthdays, items);

export const loadFavoriteConversions = (): FavoriteConversion[] =>
  readJson<FavoriteConversion[]>(KEYS.conversions, [
    {id: 'len-km-mi', category: 'length', fromUnit: 'km', toUnit: 'mi'},
    {id: 'wt-kg-lb', category: 'weight', fromUnit: 'kg', toUnit: 'lb'},
    {id: 'tmp-c-f', category: 'temperature', fromUnit: 'C', toUnit: 'F'},
  ]);

export const saveFavoriteConversions = (items: FavoriteConversion[]): void =>
  writeJson(KEYS.conversions, items);

export const loadCompressionStats = (): CompressionStats => ({
  ...DEFAULT_COMPRESSION_STATS,
  ...readJson<Partial<CompressionStats>>(KEYS.compressionStats, {}),
});

export const saveCompressionStats = (stats: CompressionStats): void =>
  writeJson(KEYS.compressionStats, stats);

export function clearToolHistory(): void {
  try {
    window.localStorage.removeItem(KEYS.qrHistory);
    window.localStorage.removeItem(KEYS.birthdays);
    window.localStorage.removeItem(KEYS.conversions);
    window.localStorage.removeItem(KEYS.compressionStats);
  } catch {
    // ignore
  }
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, i);
  return `${value >= 100 ? value.toFixed(0) : value.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}
