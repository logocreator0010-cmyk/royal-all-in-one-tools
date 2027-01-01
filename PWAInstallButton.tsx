import {useState} from 'react';
import {Download, Share, Smartphone, X} from 'lucide-react';
import {usePWAInstall, useOnlineStatus} from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  onInstalled?: () => void;
}

export function PWAInstallButton({compact = false, onInstalled}: PWAInstallButtonProps) {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return compact ? null : (
      <p className="text-xs text-[#D4AF37]">Installed on this device as a standalone app.</p>
    );
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) onInstalled?.();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          compact
            ? 'min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#D4AF37] px-3.5 py-2 text-xs font-semibold text-[#080808] hover:bg-[#E5C558] active:scale-[0.98] transition whitespace-nowrap shrink-0'
            : 'min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#080808] hover:bg-[#E5C558] active:scale-[0.98] transition whitespace-nowrap shrink-0'
        }
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>{compact ? 'Install' : isIOS ? 'Install on iOS' : 'Install Android App'}</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-3xl border border-[#D4AF37]/25 bg-[#121211] p-6 shadow-2xl animate-panel">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D4AF37]/15 text-[#D4AF37]">
                  <Smartphone className="h-5 w-5" />
                </div>
                <h3 id="install-guide-title" className="font-display text-lg font-semibold text-[#F5F2EA]">
                  {isIOS ? 'Install on iPhone / iPad' : 'Install on Android'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="min-h-[40px] min-w-[40px] -mr-2 -mt-2 flex items-center justify-center rounded-xl text-[#9E988C] hover:text-[#F5F2EA]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-2.5 text-sm text-[#D6D1C6]">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs text-[#D4AF37] pt-0.5">1.</span>
                  <span>
                    Tap the <Share className="inline h-3.5 w-3.5 text-[#D4AF37] mx-0.5" /> Share
                    button in Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs text-[#D4AF37] pt-0.5">2.</span>
                  <span>Scroll down and select <strong className="text-[#F5F2EA]">Add to Home Screen</strong>.</span>
                </li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2.5 text-sm text-[#D6D1C6]">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs text-[#D4AF37] pt-0.5">1.</span>
                  <span>Open this app in Google Chrome on your Android phone.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs text-[#D4AF37] pt-0.5">2.</span>
                  <span>Tap the menu button (three dots) in the top right corner.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs text-[#D4AF37] pt-0.5">3.</span>
                  <span>Choose <strong className="text-[#F5F2EA]">Install app</strong> or <strong className="text-[#F5F2EA]">Add to Home screen</strong> for offline use.</span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 min-h-[44px] w-full rounded-xl bg-white/10 text-sm font-medium text-[#F5F2EA] hover:bg-white/15 transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 lg:bottom-4 left-4 z-40 rounded-xl border border-[#D4AF37]/40 bg-[#181409]/95 px-3.5 py-2 text-xs font-medium text-[#F5F2EA] shadow-lg backdrop-blur-md"
    >
      Offline mode · All tools run locally
    </div>
  );
}
