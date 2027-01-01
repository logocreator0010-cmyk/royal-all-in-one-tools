export type RouteId =
  | 'home'
  | 'image-compressor'
  | 'qr-generator'
  | 'pdf-tools'
  | 'age-calculator'
  | 'unit-converter'
  | 'settings'
  | 'privacy';

export interface AppSettings {
  hapticsEnabled: boolean;
  defaultImageQuality: number;
  defaultQrPreset: 'royal' | 'classic' | 'obsidian';
  personalizedAds: boolean;
  bannerAdUnitId: string;
  rewardedAdUnitId: string;
  testMode: boolean;
}

export interface AdState {
  adFreeUntil: number; // Unix timestamp ms
  rewardCredits: number;
  adsWatched: number;
}

export interface QrHistoryItem {
  id: string;
  label: string;
  mode: 'text' | 'wifi' | 'vcard' | 'email' | 'phone';
  payload: string;
  createdAt: number;
}

export interface SavedBirthday {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD
}

export interface FavoriteConversion {
  id: string;
  category: string;
  fromUnit: string;
  toUnit: string;
}

export interface CompressionStats {
  filesProcessed: number;
  bytesSaved: number;
}

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'gold' | 'neutral' | 'error';
}
