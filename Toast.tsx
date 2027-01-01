import {Check, AlertCircle, Sparkles, X} from 'lucide-react';
import {ToastMessage} from '../types/app';

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({toast, onDismiss}: ToastProps) {
  if (!toast) return null;

  const isError = toast.tone === 'error';
  const isGold = toast.tone === 'gold';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-6 left-1/2 z-50 -translate-x-1/2 w-[calc(100%-2rem)] max-w-sm animate-panel"
    >
      <div
        className={`flex items-center gap-3 rounded-2xl border px-4 py-3 shadow-2xl backdrop-blur-md ${
          isError
            ? 'bg-[#1A1010]/95 border-red-500/40 text-red-100'
            : isGold
              ? 'bg-[#15130D]/95 border-[#D4AF37]/45 text-[#F5F2EA]'
              : 'bg-[#141413]/95 border-white/15 text-[#F5F2EA]'
        }`}
      >
        <span
          className={`shrink-0 flex h-7 w-7 items-center justify-center rounded-full ${
            isError
              ? 'bg-red-500/20 text-red-300'
              : isGold
                ? 'bg-[#D4AF37]/20 text-[#D4AF37]'
                : 'bg-white/10 text-[#F5F2EA]'
          }`}
        >
          {isError ? (
            <AlertCircle className="h-4 w-4" />
          ) : isGold ? (
            <Sparkles className="h-4 w-4" />
          ) : (
            <Check className="h-4 w-4" />
          )}
        </span>
        <p className="text-sm font-medium flex-1 leading-snug">{toast.text}</p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="min-h-[36px] min-w-[36px] -mr-1.5 flex items-center justify-center rounded-xl text-[#9E988C] hover:text-[#F5F2EA] transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
