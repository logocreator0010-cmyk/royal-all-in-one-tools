import {ArrowLeft, ShieldCheck} from 'lucide-react';
import {RouteId} from '../types/app';

interface PrivacyViewProps {
  personalizedAds: boolean;
  onTogglePersonalizedAds: (value: boolean) => void;
  onNavigate: (route: RouteId) => void;
}

export function PrivacyView({
  personalizedAds,
  onTogglePersonalizedAds,
  onNavigate,
}: PrivacyViewProps) {
  const sections = [
    {
      title: '1. On-Device Processing',
      body: 'All-in-one Tools processes your images, PDF documents, QR code contents, birth dates, and unit conversions entirely on your device inside your browser or app runtime. None of your uploaded photos, PDFs, or text entries are transmitted to external servers.',
    },
    {
      title: '2. Local Storage & Preferences',
      body: 'The app stores optional convenience items locally on your device using browser storage: app settings, QR code export history, bookmarked birthdays, pinned unit conversions, compression totals, and rewarded ad session timestamps. You may clear all saved records anytime in Settings.',
    },
    {
      title: '3. Google AdMob Advertising',
      body: 'When packaged and distributed with Google AdMob enabled, the Google Mobile Ads SDK may collect limited device identifiers, diagnostics, and approximate interaction signals to serve banner and rewarded advertisements in accordance with Google’s Privacy Policy. In preview mode, official Google AdMob test unit IDs are used.',
    },
    {
      title: '4. Permissions & Android Features',
      body: 'Camera/gallery selection occurs only through the standard system file picker when you choose an image or PDF to process. Optional vibration feedback is used solely for touch haptics and can be disabled in Settings. Offline caching stores app assets locally so tools function without an internet connection.',
    },
    {
      title: '5. Children’s Privacy',
      body: 'All-in-one Tools is a general utility application and does not knowingly collect personal information from children under 13. Because tool processing stays on-device, no personal files are collected or retained by us.',
    },
    {
      title: '6. Changes & Contact',
      body: 'We may update this Privacy Policy as new tools or platform compliance requirements are introduced. Updates are reflected directly on this page with the effective date below. For questions regarding privacy or data handling, contact support@allinonetools.app.',
    },
  ];

  return (
    <div className="space-y-6 animate-panel">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className="min-h-[40px] inline-flex items-center gap-2 rounded-xl border border-white/10 px-3.5 text-xs font-medium text-[#CFC9BC] hover:border-[#D4AF37]/40 hover:text-[#F5F2EA] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Settings
        </button>
        <span className="text-xs text-[#9E988C]">Effective January 1, 2027</span>
      </div>

      <article className="rounded-3xl border border-[#D4AF37]/20 bg-[#121211] p-6 sm:p-8 space-y-6">
        <header className="flex items-start gap-4 border-b border-white/[0.06] pb-6">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#D4AF37]/15 text-[#D4AF37]">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-semibold text-[#F5F2EA] sm:text-3xl">
              Privacy Policy
            </h1>
            <p className="mt-1 text-sm text-[#9E988C]">
              All-in-one Tools · Built for private, on-device utility workflows.
            </p>
          </div>
        </header>

        <div className="space-y-6">
          {sections.map((section) => (
            <section key={section.title} className="space-y-2">
              <h2 className="text-base font-semibold text-[#F5F2EA]">{section.title}</h2>
              <p className="max-w-[70ch] text-sm leading-relaxed text-[#C2BCB0]">{section.body}</p>
            </section>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.06] pt-6">
          <div>
            <p className="text-sm font-semibold text-[#F5F2EA]">Ad Personalization Preference</p>
            <p className="text-xs text-[#9E988C]">
              Current choice: {personalizedAds ? 'Personalized ads enabled' : 'Non-personalized ads only'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onTogglePersonalizedAds(!personalizedAds)}
            className={`min-h-[44px] rounded-xl border px-4 text-xs font-semibold transition-colors ${
              personalizedAds
                ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]'
                : 'border-white/15 bg-white/[0.04] text-[#F5F2EA] hover:border-[#D4AF37]/40'
            }`}
          >
            {personalizedAds ? 'Switch to Non-Personalized' : 'Allow Personalized Ads'}
          </button>
        </div>
      </article>
    </div>
  );
}
