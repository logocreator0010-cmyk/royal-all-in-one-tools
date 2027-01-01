/**
 * Google AdMob bridge configuration.
 * Uses Google's official Android test Ad Unit IDs by default.
 * When packaged into an Android APK via Capacitor with @capacitor-community/admob,
 * replace these unit IDs in Settings or android/app/src/main/AndroidManifest.xml.
 */
export const DEFAULT_ADMOB_CONFIG = {
  appIdTest: 'ca-app-pub-3940256099942544~3347511713',
  bannerTestId: 'ca-app-pub-3940256099942544/6300978111',
  rewardedTestId: 'ca-app-pub-3940256099942544/5224354917',
  adFreeRewardDurationMs: 30 * 60 * 1000, // 30 minutes
};

export interface AdMobBridgeWindow extends Window {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    Plugins?: {
      AdMob?: {
        showBanner?: (options: {adId: string; isTesting: boolean}) => Promise<void>;
        hideBanner?: () => Promise<void>;
        prepareRewardVideoAd?: (options: {adId: string; isTesting: boolean}) => Promise<void>;
        showRewardVideoAd?: () => Promise<{amount: number; type: string}>;
      };
    };
  };
}

export function isNativeAndroidBridgeAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as AdMobBridgeWindow;
  return Boolean(w.Capacitor?.isNativePlatform?.() && w.Capacitor?.Plugins?.AdMob);
}

export async function triggerNativeRewardedAdIfAvailable(
  adUnitId: string,
  isTesting: boolean,
): Promise<boolean> {
  if (!isNativeAndroidBridgeAvailable()) return false;
  const w = window as AdMobBridgeWindow;
  const admob = w.Capacitor?.Plugins?.AdMob;
  if (!admob?.prepareRewardVideoAd || !admob?.showRewardVideoAd) return false;
  try {
    await admob.prepareRewardVideoAd({adId: adUnitId, isTesting});
    await admob.showRewardVideoAd();
    return true;
  } catch {
    return false;
  }
}

export function formatRemainingTime(ms: number): string {
  if (ms <= 0) return '0m';
  const totalSec = Math.ceil(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    return `${hrs}h ${mins % 60}m`;
  }
  return mins > 0 ? `${mins}m ${secs.toString().padStart(2, '0')}s` : `${secs}s`;
}
