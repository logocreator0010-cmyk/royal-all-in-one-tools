import {Play, ShieldCheck} from 'lucide-react';
import {formatRemainingTime} from '../services/admob';

interface AdMobBannerProps {
  adUnitId: string;
  testMode: boolean;
  adFreeRemainingMs: number;
  onRequestRewardedAd: () => void;
  onOpenSettings: () => void;
}

export function AdMobBanner({
  adUnitId,
  testMode,
  adFreeRemainingMs,
  onRequestRewardedAd,
  onOpenSettings,
}: AdMobBannerProps) {
  if (adFreeRemainingMs > 0) {
    return (
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D4AF37]/20 bg-[#12110C] px-4 py-3 text-sm">
        <div className="flex items-center gap-2.5 text-[#D4AF37]">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span className="font-medium text-[#F5F2EA]">Ad-free session active</span>
          <span className="text-[#9E988C]" aria-hidden="true">·</span>
          <span className="font-mono text-xs tabular-nums text-[#D4AF37]">
            {formatRemainingTime(adFreeRemainingMs)} left
          </span>
        </div>
        <button
          type="button"
          onClick={onRequestRewardedAd}
          className="min-h-[36px] text-xs font-medium text-[#D4AF37] hover:text-[#E5C558] transition-colors whitespace-nowrap shrink-0"
        >
          Extend +30 min
        </button>
      </div>
    );
  }

  return (
    <aside
      aria-label="Advertisement"
      className="mt-8 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111110]"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#9E988C]">
            <span className="font-medium text-[#D4AF37]">Ad</span>
            <span aria-hidden="true">·</span>
            <span>Google AdMob Banner{testMode ? ' (Test Unit)' : ''}</span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <button
              type="button"
              onClick={onOpenSettings}
              className="hidden sm:inline truncate font-mono text-[10px] hover:text-[#F5F2EA] transition-colors"
            >
              {adUnitId}
            </button>
          </div>
          <p className="mt-1 text-sm font-medium text-[#F5F2EA] truncate">
            Enjoy All-in-one Tools free — watch a short video to pause banners for 30 minutes.
          </p>
        </div>

        <button
          type="button"
          onClick={onRequestRewardedAd}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#080808] hover:bg-[#E5C558] active:scale-[0.98] transition whitespace-nowrap shrink-0"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          Go Ad-Free
        </button>
      </div>
    </aside>
  );
}
