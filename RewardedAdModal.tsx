import {useEffect, useState} from 'react';
import {CheckCircle2, Award, Volume2, VolumeX, X} from 'lucide-react';
import {isNativeAndroidBridgeAvailable, triggerNativeRewardedAdIfAvailable} from '../services/admob';

interface RewardedAdModalProps {
  open: boolean;
  adUnitId: string;
  testMode: boolean;
  onClose: () => void;
  onRewardEarned: () => void;
}

const AD_DURATION_SECONDS = 5;

export function RewardedAdModal({
  open,
  adUnitId,
  testMode,
  onClose,
  onRewardEarned,
}: RewardedAdModalProps) {
  const [elapsed, setElapsed] = useState(0);
  const [muted, setMuted] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const [claimed, setClaimed] = useState(false);

  useEffect(() => {
    if (!open) {
      setElapsed(0);
      setCompleted(false);
      setConfirmClose(false);
      setClaimed(false);
      return;
    }

    // Attempt native Capacitor AdMob rewarded ad first when wrapped inside an Android APK
    if (isNativeAndroidBridgeAvailable()) {
      triggerNativeRewardedAdIfAvailable(adUnitId, testMode).then((success) => {
        if (success) {
          setCompleted(true);
          setClaimed(true);
          onRewardEarned();
          onClose();
        }
      });
    }

    const start = Date.now();
    const timer = window.setInterval(() => {
      const next = Math.min(AD_DURATION_SECONDS, (Date.now() - start) / 1000);
      setElapsed(next);
      if (next >= AD_DURATION_SECONDS) {
        setCompleted(true);
        window.clearInterval(timer);
      }
    }, 100);

    return () => window.clearInterval(timer);
  }, [open, adUnitId, testMode, onRewardEarned, onClose]);

  if (!open) return null;

  const remaining = Math.max(0, Math.ceil(AD_DURATION_SECONDS - elapsed));
  const progress = Math.min(100, (elapsed / AD_DURATION_SECONDS) * 100);

  const handleCloseClick = () => {
    if (completed || claimed) {
      onClose();
    } else {
      setConfirmClose(true);
    }
  };

  const handleClaim = () => {
    if (claimed) {
      onClose();
      return;
    }
    setClaimed(true);
    onRewardEarned();
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rewarded-ad-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-[#D4AF37]/30 bg-[#111110] shadow-2xl animate-panel">
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
          <div className="min-w-0 text-xs text-[#9E988C]">
            <span className="font-medium text-[#D4AF37]">Rewarded Ad</span>
            <span aria-hidden="true" className="mx-1.5">·</span>
            <span>{testMode ? 'AdMob Test Video' : 'Sponsored'}</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Unmute ad audio' : 'Mute ad audio'}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#9E988C] hover:text-[#F5F2EA] transition-colors"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={handleCloseClick}
              aria-label="Close ad"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#9E988C] hover:text-[#F5F2EA] transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Simulated creative viewport */}
        <div className="relative flex min-h-[250px] flex-col items-center justify-center bg-gradient-to-br from-[#16140E] via-[#0B0B0A] to-[#080808] px-6 py-10 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#D4AF37]/35 bg-[#D4AF37]/10 text-[#D4AF37]">
            {completed ? <CheckCircle2 className="h-7 w-7" /> : <Award className="h-7 w-7" />}
          </div>
          <h3 id="rewarded-ad-title" className="font-display text-2xl font-semibold text-[#F5F2EA]">
            {completed ? 'Reward unlocked' : 'Ad-Free Royal Pass'}
          </h3>
          <p className="mt-2 max-w-xs text-sm text-[#9E988C]">
            {completed
              ? 'You earned 30 minutes without banner ads and 1 reward credit.'
              : 'Watch this short sponsored preview to hide all banner ads for 30 minutes.'}
          </p>

          <p className="mt-4 font-mono text-[11px] text-[#9E988C]/80 break-all">
            {adUnitId}
          </p>

          {/* Countdown bar */}
          <div className="mt-6 w-full max-w-xs">
            <div className="mb-2 flex items-center justify-between text-xs text-[#9E988C]">
              <span>{completed ? 'Ready to claim' : 'Playing preview'}</span>
              <span className="font-mono tabular-nums text-[#D4AF37]">
                {completed ? 'Done' : `${remaining}s`}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-[#D4AF37] transition-all duration-100 ease-linear"
                style={{width: `${progress}%`}}
              />
            </div>
          </div>
        </div>

        {/* Confirm early close guard */}
        {confirmClose && !completed && (
          <div className="border-t border-white/[0.08] bg-[#181210] px-5 py-4">
            <p className="text-sm text-[#F5F2EA]">
              Close early and forfeit the 30-minute ad-free reward?
            </p>
            <div className="mt-3 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmClose(false)}
                className="min-h-[40px] rounded-xl border border-white/15 px-4 text-xs font-medium text-[#F5F2EA] hover:bg-white/5"
              >
                Keep Watching
              </button>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] rounded-xl px-4 text-xs font-medium text-red-300 hover:bg-red-500/10"
              >
                Close Anyway
              </button>
            </div>
          </div>
        )}

        {/* Action footer */}
        <div className="flex items-center justify-end gap-3 border-t border-white/[0.08] px-5 py-4">
          {completed ? (
            <button
              type="button"
              onClick={handleClaim}
              className="min-h-[48px] w-full rounded-2xl bg-[#D4AF37] px-6 text-sm font-semibold text-[#080808] hover:bg-[#E5C558] active:scale-[0.98] transition"
            >
              Claim 30 Minutes Ad-Free
            </button>
          ) : (
            <span className="w-full text-center text-xs text-[#9E988C]">
              Reward becomes available when the timer finishes
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
