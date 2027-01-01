import {useCallback, useEffect, useRef, useState} from 'react';
import {
  ArrowLeft,
  CalendarClock,
  FileText,
  Home,
  ImageDown,
  QrCode,
  Ruler,
  Settings,
  Shield,
} from 'lucide-react';
import {
  AdState,
  AppSettings,
  CompressionStats,
  FavoriteConversion,
  QrHistoryItem,
  RouteId,
  SavedBirthday,
  ToastMessage,
} from './types/app';
import {
  clearToolHistory,
  DEFAULT_COMPRESSION_STATS,
  loadAdState,
  loadCompressionStats,
  loadFavoriteConversions,
  loadQrHistory,
  loadSavedBirthdays,
  loadSettings,
  saveAdState,
  saveBirthdays,
  saveCompressionStats,
  saveFavoriteConversions,
  saveQrHistory,
  saveSettings,
} from './services/storage';
import {DEFAULT_ADMOB_CONFIG} from './services/admob';
import {triggerHaptic} from './utils/haptics';
import {BrandEmblem} from './components/BrandEmblem';
import {HomeView} from './components/HomeView';
import {ImageCompressor} from './components/ImageCompressor';
import {QrGenerator} from './components/QrGenerator';
import {PdfTools} from './components/PdfTools';
import {AgeCalculator} from './components/AgeCalculator';
import {UnitConverter} from './components/UnitConverter';
import {SettingsView} from './components/SettingsView';
import {PrivacyView} from './components/PrivacyView';
import {AdMobBanner} from './components/AdMobBanner';
import {RewardedAdModal} from './components/RewardedAdModal';
import {OfflineIndicator, PWAInstallButton} from './components/PWAInstallButton';
import {Toast} from './components/Toast';

const NAV_ITEMS: {id: RouteId; label: string; shortLabel: string; icon: typeof Home}[] = [
  {id: 'home', label: 'Home', shortLabel: 'Home', icon: Home},
  {id: 'image-compressor', label: 'Image Compressor', shortLabel: 'Image', icon: ImageDown},
  {id: 'qr-generator', label: 'QR Generator', shortLabel: 'QR', icon: QrCode},
  {id: 'pdf-tools', label: 'PDF Tools', shortLabel: 'PDF', icon: FileText},
  {id: 'age-calculator', label: 'Age Calculator', shortLabel: 'Age', icon: CalendarClock},
  {id: 'unit-converter', label: 'Unit Converter', shortLabel: 'Units', icon: Ruler},
];

const MOBILE_BOTTOM_TABS: {id: RouteId; label: string; icon: typeof Home}[] = [
  {id: 'home', label: 'Home', icon: Home},
  {id: 'image-compressor', label: 'Image', icon: ImageDown},
  {id: 'qr-generator', label: 'QR', icon: QrCode},
  {id: 'pdf-tools', label: 'PDF', icon: FileText},
  {id: 'settings', label: 'Settings', icon: Settings},
];

const ROUTE_TITLES: Record<RouteId, string> = {
  home: 'All-in-one Tools',
  'image-compressor': 'Image Compressor',
  'qr-generator': 'QR Generator',
  'pdf-tools': 'PDF Tools',
  'age-calculator': 'Age Calculator',
  'unit-converter': 'Unit Converter',
  settings: 'Settings',
  privacy: 'Privacy Policy',
};

export default function App() {
  const [route, setRoute] = useState<RouteId>('home');
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [adState, setAdState] = useState<AdState>(() => loadAdState());
  const [qrHistory, setQrHistory] = useState<QrHistoryItem[]>(() => loadQrHistory());
  const [savedBirthdays, setSavedBirthdays] = useState<SavedBirthday[]>(() => loadSavedBirthdays());
  const [favoriteConversions, setFavoriteConversions] = useState<FavoriteConversion[]>(() =>
    loadFavoriteConversions(),
  );
  const [compressionStats, setCompressionStats] = useState<CompressionStats>(() =>
    loadCompressionStats(),
  );
  const [rewardModalOpen, setRewardModalOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const notify = useCallback((text: string, tone: 'gold' | 'neutral' | 'error' = 'neutral') => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({id: Date.now(), text, tone});
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const navigate = useCallback(
    (next: RouteId) => {
      triggerHaptic(settings.hapticsEnabled, 10);
      setRoute(next);
      window.scrollTo({top: 0, behavior: 'smooth'});
    },
    [settings.hapticsEnabled],
  );

  const handleUpdateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const updated = {...prev, ...patch};
      saveSettings(updated);
      return updated;
    });
  }, []);

  const handleRewardEarned = useCallback(() => {
    triggerHaptic(settings.hapticsEnabled, [15, 40, 25]);
    setAdState((prev) => {
      const base = Math.max(Date.now(), prev.adFreeUntil);
      const next: AdState = {
        adFreeUntil: base + DEFAULT_ADMOB_CONFIG.adFreeRewardDurationMs,
        rewardCredits: prev.rewardCredits + 1,
        adsWatched: prev.adsWatched + 1,
      };
      saveAdState(next);
      return next;
    });
    notify('Reward unlocked: 30 minutes ad-free + 1 credit', 'gold');
  }, [notify, settings.hapticsEnabled]);

  const handleSaveQrHistory = useCallback((item: QrHistoryItem) => {
    setQrHistory((prev) => {
      const filtered = prev.filter((x) => x.payload !== item.payload);
      const next = [item, ...filtered].slice(0, 15);
      saveQrHistory(next);
      return next;
    });
  }, []);

  const handleDeleteQrHistory = useCallback((id: string) => {
    setQrHistory((prev) => {
      const next = prev.filter((x) => x.id !== id);
      saveQrHistory(next);
      return next;
    });
  }, []);

  const handleSaveBirthday = useCallback((b: SavedBirthday) => {
    setSavedBirthdays((prev) => {
      const next = [b, ...prev];
      saveBirthdays(next);
      return next;
    });
  }, []);

  const handleDeleteBirthday = useCallback((id: string) => {
    setSavedBirthdays((prev) => {
      const next = prev.filter((x) => x.id !== id);
      saveBirthdays(next);
      return next;
    });
  }, []);

  const handleToggleFavoriteConversion = useCallback(
    (fav: FavoriteConversion) => {
      setFavoriteConversions((prev) => {
        const exists = prev.some((f) => f.id === fav.id);
        const next = exists ? prev.filter((f) => f.id !== fav.id) : [fav, ...prev];
        saveFavoriteConversions(next);
        notify(exists ? 'Removed pinned conversion' : 'Pinned conversion shortcut', 'neutral');
        return next;
      });
    },
    [notify],
  );

  const handleCompressed = useCallback((bytesSaved: number) => {
    setCompressionStats((prev) => {
      const next: CompressionStats = {
        filesProcessed: prev.filesProcessed + 1,
        bytesSaved: prev.bytesSaved + Math.max(0, bytesSaved),
      };
      saveCompressionStats(next);
      return next;
    });
  }, []);

  const handleClearHistory = useCallback(() => {
    clearToolHistory();
    setQrHistory([]);
    setSavedBirthdays([]);
    setFavoriteConversions([]);
    setCompressionStats(DEFAULT_COMPRESSION_STATS);
    notify('Saved tool history cleared', 'neutral');
  }, [notify]);

  const adFreeRemainingMs = Math.max(0, adState.adFreeUntil - nowMs);

  return (
    <div className="min-h-screen bg-[#080808] text-[#F5F2EA] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col border-r border-white/[0.06] bg-[#0B0B0A] sticky top-0 h-screen">
        <button
          type="button"
          onClick={() => navigate('home')}
          className="flex items-center gap-3 px-5 py-5 text-left border-b border-white/[0.06]"
        >
          <BrandEmblem size={38} />
          <span className="font-display text-lg font-semibold tracking-tight text-[#F5F2EA] whitespace-nowrap">
            All-in-one Tools
          </span>
        </button>

        <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`w-full min-h-[44px] flex items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#D4AF37]/15 text-[#D4AF37]'
                    : 'text-[#BDB7AB] hover:bg-white/[0.04] hover:text-[#F5F2EA]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/[0.06] px-3 py-3 space-y-1">
          <button
            type="button"
            onClick={() => navigate('settings')}
            className={`w-full min-h-[42px] flex items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors ${
              route === 'settings'
                ? 'bg-[#D4AF37]/15 text-[#D4AF37]'
                : 'text-[#BDB7AB] hover:bg-white/[0.04] hover:text-[#F5F2EA]'
            }`}
          >
            <Settings className="h-4 w-4 shrink-0" />
            Settings
          </button>
          <button
            type="button"
            onClick={() => navigate('privacy')}
            className={`w-full min-h-[42px] flex items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors ${
              route === 'privacy'
                ? 'bg-[#D4AF37]/15 text-[#D4AF37]'
                : 'text-[#BDB7AB] hover:bg-white/[0.04] hover:text-[#F5F2EA]'
            }`}
          >
            <Shield className="h-4 w-4 shrink-0" />
            Privacy Policy
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact Mobile Top App Bar (56px) */}
        <header className="lg:hidden sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-white/[0.07] bg-[#080808]/90 px-4 backdrop-blur-md pt-safe">
          <div className="flex items-center gap-2.5 min-w-0">
            {route !== 'home' ? (
              <button
                type="button"
                onClick={() => navigate('home')}
                aria-label="Back to Home"
                className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-xl text-[#D4AF37] hover:bg-white/[0.05]"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
            ) : (
              <BrandEmblem size={32} />
            )}
            <span className="truncate font-display text-base font-semibold text-[#F5F2EA]">
              {ROUTE_TITLES[route]}
            </span>
          </div>

          <PWAInstallButton
            compact
            onInstalled={() => notify('App installed on your device', 'gold')}
          />
        </header>

        {/* Scrollable Workspace */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 pb-24 sm:px-6 lg:px-10 lg:py-8 lg:pb-10">
          {route === 'home' && (
            <HomeView
              onNavigate={navigate}
              onWatchRewardedAd={() => setRewardModalOpen(true)}
              compressionStats={compressionStats}
              savedBirthdaysCount={savedBirthdays.length}
              qrHistoryCount={qrHistory.length}
              adFreeRemainingMs={adFreeRemainingMs}
              rewardCredits={adState.rewardCredits}
            />
          )}

          {route === 'image-compressor' && (
            <ImageCompressor
              defaultQuality={settings.defaultImageQuality}
              onCompressed={handleCompressed}
              onNotify={notify}
            />
          )}

          {route === 'qr-generator' && (
            <QrGenerator
              defaultPreset={settings.defaultQrPreset}
              history={qrHistory}
              onSaveHistory={handleSaveQrHistory}
              onDeleteHistory={handleDeleteQrHistory}
              onNotify={notify}
            />
          )}

          {route === 'pdf-tools' && <PdfTools onNotify={notify} />}

          {route === 'age-calculator' && (
            <AgeCalculator
              savedBirthdays={savedBirthdays}
              onSaveBirthday={handleSaveBirthday}
              onDeleteBirthday={handleDeleteBirthday}
              onNotify={notify}
            />
          )}

          {route === 'unit-converter' && (
            <UnitConverter
              favorites={favoriteConversions}
              onToggleFavorite={handleToggleFavoriteConversion}
              onNotify={notify}
            />
          )}

          {route === 'settings' && (
            <SettingsView
              settings={settings}
              adState={adState}
              adFreeRemainingMs={adFreeRemainingMs}
              onUpdateSettings={handleUpdateSettings}
              onWatchRewardedAd={() => setRewardModalOpen(true)}
              onClearHistory={handleClearHistory}
              onNavigate={navigate}
              onNotify={notify}
            />
          )}

          {route === 'privacy' && (
            <PrivacyView
              personalizedAds={settings.personalizedAds}
              onTogglePersonalizedAds={(val) => {
                handleUpdateSettings({personalizedAds: val});
                notify(
                  val ? 'Personalized ads allowed' : 'Switched to non-personalized ads',
                  'neutral',
                );
              }}
              onNavigate={navigate}
            />
          )}

          {/* Google AdMob Banner Slot (inside scroll flow to respect mobile sticky cap) */}
          <AdMobBanner
            adUnitId={settings.bannerAdUnitId}
            testMode={settings.testMode}
            adFreeRemainingMs={adFreeRemainingMs}
            onRequestRewardedAd={() => setRewardModalOpen(true)}
            onOpenSettings={() => navigate('settings')}
          />

          <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-4 text-xs text-[#9E988C]">
            <span>All-in-one Tools · © {new Date().getFullYear()}</span>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => navigate('privacy')}
                className="hover:text-[#D4AF37] transition-colors"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => navigate('settings')}
                className="hover:text-[#D4AF37] transition-colors"
              >
                Settings
              </button>
            </div>
          </footer>
        </main>
      </div>

      {/* Fixed Mobile Bottom Navigation Bar (60px) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 items-center border-t border-white/[0.08] bg-[#080808]/95 backdrop-blur-md h-[60px] pb-safe"
      >
        {MOBILE_BOTTOM_TABS.map((tab) => {
          const Icon = tab.icon;
          const active =
            route === tab.id || (tab.id === 'settings' && route === 'privacy');
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => navigate(tab.id)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                active ? 'text-[#D4AF37]' : 'text-[#9E988C]'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[10px] font-medium tracking-tight">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Rewarded Ad Modal */}
      <RewardedAdModal
        open={rewardModalOpen}
        adUnitId={settings.rewardedAdUnitId}
        testMode={settings.testMode}
        onClose={() => setRewardModalOpen(false)}
        onRewardEarned={handleRewardEarned}
      />

      <OfflineIndicator />
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
