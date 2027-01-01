import {useState} from 'react';
import {
  Award,
  Check,
  Copy,
  FileText,
  Play,
  Shield,
  Smartphone,
  Trash2,
} from 'lucide-react';
import {AdState, AppSettings, RouteId} from '../types/app';
import {formatRemainingTime, isNativeAndroidBridgeAvailable} from '../services/admob';
import {PWAInstallButton} from './PWAInstallButton';

interface SettingsViewProps {
  settings: AppSettings;
  adState: AdState;
  adFreeRemainingMs: number;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onWatchRewardedAd: () => void;
  onClearHistory: () => void;
  onNavigate: (route: RouteId) => void;
  onNotify: (text: string, tone?: 'gold' | 'neutral' | 'error') => void;
}

const APK_COMMAND = `npm run build
npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor-community/admob
npx cap init "All-in-one Tools" "com.allinonetools.app" --web-dir=dist
npx cap add android && npx cap sync android && npx cap open android`;

export function SettingsView({
  settings,
  adState,
  adFreeRemainingMs,
  onUpdateSettings,
  onWatchRewardedAd,
  onClearHistory,
  onNavigate,
  onNotify,
}: SettingsViewProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const nativeActive = isNativeAndroidBridgeAvailable();

  const handleCopyApkCommands = async () => {
    try {
      await navigator.clipboard.writeText(APK_COMMAND);
      setCopiedCmd(true);
      onNotify('Copied Capacitor Android build commands', 'gold');
      setTimeout(() => setCopiedCmd(false), 2000);
    } catch {
      onNotify('Clipboard unavailable.', 'error');
    }
  };

  return (
    <div className="space-y-6 animate-panel">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#F5F2EA] sm:text-3xl">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[#9E988C]">
          Manage app defaults, Android installation, Google AdMob preferences, and local data.
        </p>
      </div>

      {/* Android Install & APK Packaging */}
      <section className="rounded-3xl border border-[#D4AF37]/20 bg-[#121211] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#D4AF37]/15 text-[#D4AF37]">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#F5F2EA]">Android App &amp; APK Build</h2>
              <p className="mt-0.5 text-sm text-[#9E988C]">
                Install directly on Android as an offline-ready app, or bundle into a signed APK via
                Capacitor.
              </p>
            </div>
          </div>
          <PWAInstallButton onInstalled={() => onNotify('App installed on your device', 'gold')} />
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#0B0B0A] p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#CFC9BC]">
              Capacitor APK Packaging Commands
            </span>
            <button
              type="button"
              onClick={handleCopyApkCommands}
              className="min-h-[34px] inline-flex items-center gap-1.5 rounded-lg bg-white/[0.06] px-2.5 text-xs font-medium text-[#D4AF37] hover:bg-white/10"
            >
              {copiedCmd ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedCmd ? 'Copied' : 'Copy'}
            </button>
          </div>
          <pre className="overflow-x-auto font-mono text-[11px] leading-relaxed text-[#CFC9BC]">
            {APK_COMMAND}
          </pre>
        </div>
      </section>

      {/* Google AdMob & Rewards */}
      <section className="rounded-3xl border border-white/[0.08] bg-[#121211] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#D4AF37]/15 text-[#D4AF37]">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#F5F2EA]">Google AdMob &amp; Rewards</h2>
              <p className="mt-0.5 text-xs text-[#9E988C]">
                {nativeActive
                  ? 'Native Android AdMob bridge detected'
                  : 'Running in web preview mode with Google test ad unit IDs'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onWatchRewardedAd}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#D4AF37] px-4 text-xs font-semibold text-[#080808] hover:bg-[#E5C558] transition"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            Watch Rewarded Ad
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-[#0B0B0A] p-4">
            <p className="text-xs text-[#9E988C]">Banner Status</p>
            <p className="mt-1 font-mono text-sm font-semibold text-[#D4AF37] tabular-nums">
              {adFreeRemainingMs > 0 ? `Paused (${formatRemainingTime(adFreeRemainingMs)})` : 'Active'}
            </p>
          </div>
          <div className="rounded-2xl bg-[#0B0B0A] p-4">
            <p className="text-xs text-[#9E988C]">Reward Credits</p>
            <p className="mt-1 font-mono text-sm font-semibold text-[#F5F2EA] tabular-nums">
              {adState.rewardCredits}
            </p>
          </div>
          <div className="rounded-2xl bg-[#0B0B0A] p-4">
            <p className="text-xs text-[#9E988C]">Videos Completed</p>
            <p className="mt-1 font-mono text-sm font-semibold text-[#F5F2EA] tabular-nums">
              {adState.adsWatched}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 border-t border-white/[0.06] pt-4 sm:grid-cols-2">
          <div>
            <label htmlFor="banner-id" className="mb-1.5 block text-xs font-medium text-[#9E988C]">
              Banner Ad Unit ID
            </label>
            <input
              id="banner-id"
              type="text"
              value={settings.bannerAdUnitId}
              onChange={(e) => onUpdateSettings({bannerAdUnitId: e.target.value})}
              className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#0B0B0A] px-3 font-mono text-xs text-[#F5F2EA] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="rewarded-id" className="mb-1.5 block text-xs font-medium text-[#9E988C]">
              Rewarded Ad Unit ID
            </label>
            <input
              id="rewarded-id"
              type="text"
              value={settings.rewardedAdUnitId}
              onChange={(e) => onUpdateSettings({rewardedAdUnitId: e.target.value})}
              className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#0B0B0A] px-3 font-mono text-xs text-[#F5F2EA] focus:border-[#D4AF37] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-white/[0.06] pt-4">
          <ToggleRow
            label="AdMob Test Mode"
            description="Keep enabled during development to avoid policy violations."
            checked={settings.testMode}
            onChange={(val) => onUpdateSettings({testMode: val})}
          />
          <ToggleRow
            label="Personalized Ads Consent"
            description="Allow interest-based advertising when running natively with AdMob."
            checked={settings.personalizedAds}
            onChange={(val) => onUpdateSettings({personalizedAds: val})}
          />
        </div>
      </section>

      {/* Tool Preferences */}
      <section className="rounded-3xl border border-white/[0.08] bg-[#121211] p-5 sm:p-6 space-y-5">
        <h2 className="text-base font-semibold text-[#F5F2EA]">Preferences</h2>

        <ToggleRow
          label="Touch Haptic Feedback"
          description="Subtle vibration feedback when navigating and completing actions on Android."
          checked={settings.hapticsEnabled}
          onChange={(val) => onUpdateSettings({hapticsEnabled: val})}
        />

        <div className="border-t border-white/[0.06] pt-4">
          <div className="mb-2 flex items-center justify-between text-sm">
            <label htmlFor="default-img-q" className="font-medium text-[#F5F2EA]">
              Default Image Quality
            </label>
            <span className="font-mono text-xs text-[#D4AF37] tabular-nums">
              {settings.defaultImageQuality}%
            </span>
          </div>
          <input
            id="default-img-q"
            type="range"
            min={30}
            max={95}
            value={settings.defaultImageQuality}
            onChange={(e) => onUpdateSettings({defaultImageQuality: Number(e.target.value)})}
            className="gold-slider w-full"
          />
        </div>

        <div className="border-t border-white/[0.06] pt-4">
          <p className="mb-2 text-sm font-medium text-[#F5F2EA]">Default QR Color Theme</p>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                {id: 'royal', label: 'Royal Gold'},
                {id: 'classic', label: 'Classic Print'},
                {id: 'obsidian', label: 'Ivory Dark'},
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateSettings({defaultQrPreset: opt.id})}
                className={`min-h-[42px] rounded-xl border text-xs font-medium transition-colors ${
                  settings.defaultQrPreset === opt.id
                    ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]'
                    : 'border-white/10 bg-[#0B0B0A] text-[#CFC9BC]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Legal & Data Reset */}
      <section className="rounded-3xl border border-white/[0.08] bg-[#121211] divide-y divide-white/[0.06]">
        <button
          type="button"
          onClick={() => onNavigate('privacy')}
          className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left hover:bg-white/[0.02] transition-colors"
        >
          <div className="flex items-center gap-3">
            <Shield className="h-5 w-5 text-[#D4AF37]" />
            <div>
              <p className="text-sm font-semibold text-[#F5F2EA]">Privacy Policy</p>
              <p className="text-xs text-[#9E988C]">Local processing, AdMob disclosure, and data rights</p>
            </div>
          </div>
          <FileText className="h-4 w-4 text-[#9E988C]" />
        </button>

        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div className="flex items-center gap-3">
            <Trash2 className="h-5 w-5 text-red-300" />
            <div>
              <p className="text-sm font-semibold text-[#F5F2EA]">Clear Saved Tool History</p>
              <p className="text-xs text-[#9E988C]">
                Removes QR history, saved birthdays, pinned conversions, and stats.
              </p>
            </div>
          </div>
          {confirmClear ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[38px] rounded-xl border border-white/15 px-3 text-xs text-[#CFC9BC]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearHistory();
                  setConfirmClear(false);
                }}
                className="min-h-[38px] rounded-xl bg-red-500/20 border border-red-400/40 px-3 text-xs font-semibold text-red-200 hover:bg-red-500/30"
              >
                Confirm Clear
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="min-h-[40px] rounded-xl border border-white/10 px-4 text-xs font-medium text-[#CFC9BC] hover:border-red-400/40 hover:text-red-200 transition-colors"
            >
              Clear Data
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="text-sm font-medium text-[#F5F2EA]">{label}</p>
        <p className="text-xs text-[#9E988C]">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-7 w-12 shrink-0 rounded-full border transition-colors ${
          checked
            ? 'border-[#D4AF37] bg-[#D4AF37]'
            : 'border-white/15 bg-[#0B0B0A]'
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full transition-transform ${
            checked ? 'translate-x-[22px] bg-[#080808]' : 'translate-x-0.5 bg-[#9E988C]'
          }`}
        />
      </button>
    </div>
  );
}
