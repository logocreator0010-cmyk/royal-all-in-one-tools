import {useState} from 'react';
import {
  ArrowRight,
  CalendarClock,
  FileText,
  ImageDown,
  QrCode,
  Ruler,
  ShieldCheck,
  Award,
} from 'lucide-react';
import {CompressionStats, RouteId} from '../types/app';
import {formatBytes} from '../services/storage';
import {formatRemainingTime} from '../services/admob';

interface HomeViewProps {
  onNavigate: (route: RouteId) => void;
  onWatchRewardedAd: () => void;
  compressionStats: CompressionStats;
  savedBirthdaysCount: number;
  qrHistoryCount: number;
  adFreeRemainingMs: number;
  rewardCredits: number;
}

export function HomeView({
  onNavigate,
  onWatchRewardedAd,
  compressionStats,
  savedBirthdaysCount,
  qrHistoryCount,
  adFreeRemainingMs,
  rewardCredits,
}: HomeViewProps) {
  const [heroFailed, setHeroFailed] = useState(false);

  const tools: {
    id: RouteId;
    index: string;
    title: string;
    description: string;
    meta: string;
    icon: typeof ImageDown;
  }[] = [
    {
      id: 'image-compressor',
      index: '01',
      title: 'Image Compressor',
      description: 'Shrink JPG, PNG, and WebP photos with live before/after comparison and resize controls.',
      meta:
        compressionStats.filesProcessed > 0
          ? `${compressionStats.filesProcessed} compressed · ${formatBytes(compressionStats.bytesSaved)} saved`
          : 'Quality slider · Resize · Share',
      icon: ImageDown,
    },
    {
      id: 'qr-generator',
      index: '02',
      title: 'QR Code Generator',
      description: 'Create high-resolution QR codes for URLs, Wi-Fi, contacts, email, and phone numbers.',
      meta:
        qrHistoryCount > 0
          ? `${qrHistoryCount} saved in history`
          : 'PNG & SVG export · Custom gold palette',
      icon: QrCode,
    },
    {
      id: 'pdf-tools',
      index: '03',
      title: 'PDF Tools',
      description: 'Merge PDFs, extract pages, convert images to PDF, rotate sheets, and add watermarks.',
      meta: '5 offline workflows · On-device engine',
      icon: FileText,
    },
    {
      id: 'age-calculator',
      index: '04',
      title: 'Age Calculator',
      description: 'Exact age down to the second, birthday countdowns, milestones, and date differences.',
      meta:
        savedBirthdaysCount > 0
          ? `${savedBirthdaysCount} saved birthdays`
          : 'Live countdown · Date diff',
      icon: CalendarClock,
    },
    {
      id: 'unit-converter',
      index: '05',
      title: 'Unit Converter',
      description: 'Instant precision conversions across length, weight, temperature, area, volume, and data.',
      meta: '8 categories · Reference table',
      icon: Ruler,
    },
  ];

  return (
    <div className="space-y-6 animate-panel">
      {/* Hero Showcase Card */}
      <section className="relative overflow-hidden rounded-3xl border border-[#D4AF37]/20 bg-[#111110]">
        {!heroFailed && (
          <img
            src="/src/assets/images/hero_royal_obsidian_1798798164864.jpg"
            alt="Obsidian black slate with subtle gold geometric arcs"
            referrerPolicy="no-referrer"
            onError={() => setHeroFailed(true)}
            className="absolute inset-0 h-full w-full object-cover opacity-80"
          />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#080808]/95 via-[#080808]/80 to-[#080808]/30"
          aria-hidden="true"
        />

        <div className="relative flex flex-col justify-between gap-6 p-6 sm:p-8 lg:p-10">
          <div className="max-w-xl">
            <p className="text-xs font-medium tracking-wide text-[#D4AF37]">
              Royal Utility Suite · Works offline on Android
            </p>
            <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-[#F5F2EA] sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]">
              Essential everyday tools, crafted with precision.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#CFC9BC] sm:text-base max-w-lg">
              Compress images, generate custom QR codes, edit PDFs, calculate exact ages, and
              convert units directly on your device without uploading private files.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('image-compressor')}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#D4AF37] px-6 text-sm font-semibold text-[#080808] hover:bg-[#E5C558] active:scale-[0.98] transition whitespace-nowrap"
            >
              Open Image Compressor
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onWatchRewardedAd}
              className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl border border-[#D4AF37]/35 bg-[#080808]/60 px-5 text-sm font-medium text-[#F5F2EA] hover:border-[#D4AF37]/60 hover:bg-[#17150F]/80 transition whitespace-nowrap backdrop-blur-sm"
            >
              <Award className="h-4 w-4 text-[#D4AF37]" />
              {adFreeRemainingMs > 0
                ? `Ad-Free · ${formatRemainingTime(adFreeRemainingMs)}`
                : 'Unlock 30m Ad-Free'}
            </button>
          </div>
        </div>
      </section>

      {/* Tool Grid */}
      <section aria-labelledby="tools-heading">
        <div className="mb-4 flex items-end justify-between gap-4 px-0.5">
          <div>
            <h2 id="tools-heading" className="font-display text-xl font-semibold text-[#F5F2EA] sm:text-2xl">
              Utility Collection
            </h2>
            <p className="mt-1 text-xs text-[#9E988C] sm:text-sm">
              5 fast tools · 100% client-side processing
              {rewardCredits > 0 ? ` · ${rewardCredits} reward credit${rewardCredits === 1 ? '' : 's'}` : ''}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => onNavigate(tool.id)}
                className="group flex flex-col justify-between rounded-3xl border border-white/[0.08] bg-[#121211] p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D4AF37]/40 hover:bg-[#161512] active:scale-[0.99] focus-visible:border-[#D4AF37]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D4AF37]/10 text-[#D4AF37] ring-1 ring-[#D4AF37]/20 transition-colors group-hover:bg-[#D4AF37] group-hover:text-[#080808]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-xs text-[#9E988C] tabular-nums">
                      {tool.index}
                    </span>
                  </div>

                  <h3 className="mt-5 text-lg font-semibold text-[#F5F2EA] group-hover:text-[#E5C558] transition-colors">
                    {tool.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#9E988C]">
                    {tool.description}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-3.5 text-xs">
                  <span className="truncate text-[#B5AEA0]">{tool.meta}</span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#D4AF37] transition-transform group-hover:translate-x-0.5" />
                </div>
              </button>
            );
          })}

          {/* Sixth slot: Privacy & Local Trust Card */}
          <button
            type="button"
            onClick={() => onNavigate('privacy')}
            className="group flex flex-col justify-between rounded-3xl border border-[#D4AF37]/15 bg-[#0E0D0A] p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D4AF37]/40 active:scale-[0.99]"
          >
            <div>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/[0.04] text-[#D4AF37] ring-1 ring-white/[0.08]">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h3 className="mt-5 text-lg font-semibold text-[#F5F2EA]">
                Privacy &amp; Settings
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#9E988C]">
                Your photos, PDFs, and QR data never leave your device. Configure AdMob preferences,
                haptics, and Android installation anytime.
              </p>
            </div>
            <div className="mt-5 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-3.5 text-xs">
              <span className="text-[#D4AF37]">Review policy &amp; controls</span>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#D4AF37] transition-transform group-hover:translate-x-0.5" />
            </div>
          </button>
        </div>
      </section>
    </div>
  );
}
