import {useEffect, useMemo, useRef, useState} from 'react';
import QRCode from 'qrcode';
import {Copy, Download, History, Trash2} from 'lucide-react';
import {QrHistoryItem} from '../types/app';

interface QrGeneratorProps {
  defaultPreset: 'royal' | 'classic' | 'obsidian';
  history: QrHistoryItem[];
  onSaveHistory: (item: QrHistoryItem) => void;
  onDeleteHistory: (id: string) => void;
  onNotify: (text: string, tone?: 'gold' | 'neutral' | 'error') => void;
}

type QrMode = 'text' | 'wifi' | 'vcard' | 'email' | 'phone';
type ErrorLevel = 'L' | 'M' | 'Q' | 'H';

const COLOR_PRESETS = {
  royal: {label: 'Royal Gold', fg: '#D4AF37', bg: '#080808'},
  classic: {label: 'Classic Print', fg: '#080808', bg: '#FFFFFF'},
  obsidian: {label: 'Ivory Dark', fg: '#F5F2EA', bg: '#141310'},
};

export function QrGenerator({
  defaultPreset,
  history,
  onSaveHistory,
  onDeleteHistory,
  onNotify,
}: QrGeneratorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [mode, setMode] = useState<QrMode>('text');
  const [textValue, setTextValue] = useState('https://example.com');
  const [wifiSsid, setWifiSsid] = useState('');
  const [wifiPassword, setWifiPassword] = useState('');
  const [wifiAuth, setWifiAuth] = useState<'WPA' | 'WEP' | 'nopass'>('WPA');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [emailTo, setEmailTo] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [phoneNum, setPhoneNum] = useState('');

  const [fgColor, setFgColor] = useState(COLOR_PRESETS[defaultPreset].fg);
  const [bgColor, setBgColor] = useState(COLOR_PRESETS[defaultPreset].bg);
  const [errorLevel, setErrorLevel] = useState<ErrorLevel>('M');
  const [exportSize, setExportSize] = useState(512);
  const [margin, setMargin] = useState(2);
  const [qrError, setQrError] = useState<string | null>(null);

  const payload = useMemo(() => {
    switch (mode) {
      case 'text':
        return textValue.trim();
      case 'wifi': {
        if (!wifiSsid.trim()) return '';
        const esc = (s: string) => s.replace(/([\\;,:"])/g, '\\$1');
        return `WIFI:T:${wifiAuth};S:${esc(wifiSsid.trim())};P:${esc(wifiPassword)};;`;
      }
      case 'vcard': {
        if (!contactName.trim() && !contactPhone.trim() && !contactEmail.trim()) return '';
        return [
          'BEGIN:VCARD',
          'VERSION:3.0',
          `FN:${contactName.trim()}`,
          contactPhone.trim() ? `TEL:${contactPhone.trim()}` : '',
          contactEmail.trim() ? `EMAIL:${contactEmail.trim()}` : '',
          'END:VCARD',
        ]
          .filter(Boolean)
          .join('\n');
      }
      case 'email': {
        if (!emailTo.trim()) return '';
        const qs = emailSubject.trim() ? `?subject=${encodeURIComponent(emailSubject.trim())}` : '';
        return `mailto:${emailTo.trim()}${qs}`;
      }
      case 'phone': {
        if (!phoneNum.trim()) return '';
        return `tel:${phoneNum.trim().replace(/\s+/g, '')}`;
      }
    }
  }, [mode, textValue, wifiSsid, wifiPassword, wifiAuth, contactName, contactPhone, contactEmail, emailTo, emailSubject, phoneNum]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!payload) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      setQrError(null);
      return;
    }

    QRCode.toCanvas(
      canvas,
      payload,
      {
        width: 280,
        margin,
        errorCorrectionLevel: errorLevel,
        color: {dark: fgColor, light: bgColor},
      },
      (err) => {
        if (err) {
          setQrError('Content is too long for the selected error correction level.');
        } else {
          setQrError(null);
        }
      },
    );
  }, [payload, fgColor, bgColor, errorLevel, margin]);

  const getLabel = () => {
    if (mode === 'wifi') return wifiSsid.trim() || 'Wi-Fi Network';
    if (mode === 'vcard') return contactName.trim() || contactPhone.trim() || 'Contact Card';
    if (mode === 'email') return emailTo.trim() || 'Email Link';
    if (mode === 'phone') return phoneNum.trim() || 'Phone Number';
    return textValue.trim().slice(0, 40) || 'QR Code';
  };

  const recordHistory = () => {
    if (!payload) return;
    onSaveHistory({
      id: `${Date.now()}`,
      label: getLabel(),
      mode,
      payload,
      createdAt: Date.now(),
    });
  };

  const handleDownloadPng = async () => {
    if (!payload) return;
    try {
      const dataUrl = await QRCode.toDataURL(payload, {
        width: exportSize,
        margin,
        errorCorrectionLevel: errorLevel,
        color: {dark: fgColor, light: bgColor},
      });
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `qr-${mode}-${Date.now()}.png`;
      link.click();
      recordHistory();
      onNotify(`Saved ${exportSize}px PNG QR code`, 'gold');
    } catch {
      onNotify('Failed to export PNG QR code.', 'error');
    }
  };

  const handleDownloadSvg = async () => {
    if (!payload) return;
    try {
      const svg = await QRCode.toString(payload, {
        type: 'svg',
        margin,
        errorCorrectionLevel: errorLevel,
        color: {dark: fgColor, light: bgColor},
      });
      const blob = new Blob([svg], {type: 'image/svg+xml'});
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `qr-${mode}-${Date.now()}.svg`;
      link.click();
      URL.revokeObjectURL(url);
      recordHistory();
      onNotify('Saved scalable SVG QR code', 'gold');
    } catch {
      onNotify('Failed to export SVG QR code.', 'error');
    }
  };

  const handleCopyImage = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !payload) return;
    try {
      if (navigator.clipboard && 'ClipboardItem' in window) {
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
        if (blob) {
          await navigator.clipboard.write([new ClipboardItem({'image/png': blob})]);
          onNotify('QR code copied to clipboard', 'gold');
          return;
        }
      }
      await navigator.clipboard.writeText(payload);
      onNotify('QR text content copied to clipboard', 'neutral');
    } catch {
      onNotify('Clipboard unavailable on this browser.', 'error');
    }
  };

  const loadFromHistory = (item: QrHistoryItem) => {
    setMode('text');
    setTextValue(item.payload);
    onNotify('Loaded saved QR code', 'neutral');
  };

  const inputClass =
    'w-full min-h-[44px] rounded-xl border border-white/10 bg-[#0B0B0A] px-3.5 py-2.5 text-sm text-[#F5F2EA] placeholder:text-[#6E695F] focus:border-[#D4AF37] focus:outline-none';

  return (
    <div className="space-y-6 animate-panel">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#F5F2EA] sm:text-3xl">
          QR Code Generator
        </h1>
        <p className="mt-1 text-sm text-[#9E988C]">
          Generate crisp scannable codes for links, Wi-Fi, contacts, email, and phone numbers.
        </p>
      </div>

      {/* Mode Tabs */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar rounded-2xl bg-[#121211] p-1.5 border border-white/[0.08]">
        {(
          [
            {id: 'text', label: 'Text / URL'},
            {id: 'wifi', label: 'Wi-Fi'},
            {id: 'vcard', label: 'Contact'},
            {id: 'email', label: 'Email'},
            {id: 'phone', label: 'Phone'},
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setMode(tab.id)}
            className={`min-h-[40px] flex-1 rounded-xl px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              mode === tab.id
                ? 'bg-[#D4AF37] text-[#080808]'
                : 'text-[#CFC9BC] hover:bg-white/[0.04] hover:text-[#F5F2EA]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
        {/* Form + Styling */}
        <div className="lg:col-span-7 space-y-5 rounded-3xl border border-white/[0.08] bg-[#121211] p-5">
          {mode === 'text' && (
            <div>
              <label htmlFor="qr-text" className="mb-2 block text-xs font-medium text-[#9E988C]">
                Website URL or text message
              </label>
              <textarea
                id="qr-text"
                rows={3}
                value={textValue}
                onChange={(e) => setTextValue(e.target.value)}
                placeholder="https://yourwebsite.com or any text"
                className={`${inputClass} resize-none`}
              />
            </div>
          )}

          {mode === 'wifi' && (
            <div className="space-y-3">
              <div>
                <label htmlFor="wifi-ssid" className="mb-1.5 block text-xs font-medium text-[#9E988C]">
                  Network Name (SSID)
                </label>
                <input
                  id="wifi-ssid"
                  type="text"
                  value={wifiSsid}
                  onChange={(e) => setWifiSsid(e.target.value)}
                  placeholder="MyHomeWiFi"
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="wifi-pass" className="mb-1.5 block text-xs font-medium text-[#9E988C]">
                    Password
                  </label>
                  <input
                    id="wifi-pass"
                    type="text"
                    value={wifiPassword}
                    onChange={(e) => setWifiPassword(e.target.value)}
                    placeholder="Optional for open networks"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="wifi-auth" className="mb-1.5 block text-xs font-medium text-[#9E988C]">
                    Encryption
                  </label>
                  <select
                    id="wifi-auth"
                    value={wifiAuth}
                    onChange={(e) => setWifiAuth(e.target.value as 'WPA' | 'WEP' | 'nopass')}
                    className={inputClass}
                  >
                    <option value="WPA">WPA / WPA2</option>
                    <option value="WEP">WEP</option>
                    <option value="nopass">None (Open)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {mode === 'vcard' && (
            <div className="space-y-3">
              <div>
                <label htmlFor="vcard-name" className="mb-1.5 block text-xs font-medium text-[#9E988C]">
                  Full Name
                </label>
                <input
                  id="vcard-name"
                  type="text"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Alex Mercer"
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="vcard-phone" className="mb-1.5 block text-xs font-medium text-[#9E988C]">
                    Phone Number
                  </label>
                  <input
                    id="vcard-phone"
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="+1 555 019 2834"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="vcard-email" className="mb-1.5 block text-xs font-medium text-[#9E988C]">
                    Email
                  </label>
                  <input
                    id="vcard-email"
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="alex@example.com"
                    className={inputClass}
                  />
                </div>
              </div>
            </div>
          )}

          {mode === 'email' && (
            <div className="space-y-3">
              <div>
                <label htmlFor="qr-email" className="mb-1.5 block text-xs font-medium text-[#9E988C]">
                  Recipient Email
                </label>
                <input
                  id="qr-email"
                  type="email"
                  value={emailTo}
                  onChange={(e) => setEmailTo(e.target.value)}
                  placeholder="hello@example.com"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="qr-subject" className="mb-1.5 block text-xs font-medium text-[#9E988C]">
                  Subject (Optional)
                </label>
                <input
                  id="qr-subject"
                  type="text"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  placeholder="Inquiry from QR scan"
                  className={inputClass}
                />
              </div>
            </div>
          )}

          {mode === 'phone' && (
            <div>
              <label htmlFor="qr-phone" className="mb-1.5 block text-xs font-medium text-[#9E988C]">
                Phone Number
              </label>
              <input
                id="qr-phone"
                type="tel"
                value={phoneNum}
                onChange={(e) => setPhoneNum(e.target.value)}
                placeholder="+1 555 010 9988"
                className={inputClass}
              />
            </div>
          )}

          {/* Palette Presets */}
          <div className="border-t border-white/[0.06] pt-4 space-y-4">
            <div>
              <p className="mb-2 text-xs font-medium text-[#9E988C]">Color Theme</p>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(COLOR_PRESETS) as (keyof typeof COLOR_PRESETS)[]).map((key) => {
                  const p = COLOR_PRESETS[key];
                  const active = fgColor.toLowerCase() === p.fg.toLowerCase() && bgColor.toLowerCase() === p.bg.toLowerCase();
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setFgColor(p.fg);
                        setBgColor(p.bg);
                      }}
                      className={`min-h-[44px] flex items-center justify-center gap-2 rounded-xl border px-2 text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#D4AF37] bg-[#D4AF37]/10 text-[#F5F2EA]'
                          : 'border-white/10 bg-[#0B0B0A] text-[#9E988C] hover:border-white/25'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-white/20 shrink-0"
                        style={{backgroundColor: p.fg}}
                      />
                      <span className="truncate">{p.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3">
                <label className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0B0B0A] px-3 py-2 text-xs text-[#CFC9BC]">
                  <span>Foreground</span>
                  <input
                    type="color"
                    value={fgColor}
                    onChange={(e) => setFgColor(e.target.value)}
                    className="h-7 w-9 cursor-pointer rounded bg-transparent border-0"
                  />
                </label>
                <label className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0B0B0A] px-3 py-2 text-xs text-[#CFC9BC]">
                  <span>Background</span>
                  <input
                    type="color"
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                    className="h-7 w-9 cursor-pointer rounded bg-transparent border-0"
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-1.5 text-xs font-medium text-[#9E988C]">Error Correction</p>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['L', 'M', 'Q', 'H'] as ErrorLevel[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setErrorLevel(lvl)}
                      className={`min-h-[38px] rounded-xl border text-xs font-semibold transition-colors ${
                        errorLevel === lvl
                          ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]'
                          : 'border-white/10 bg-[#0B0B0A] text-[#9E988C]'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-xs font-medium text-[#9E988C]">Export Size</p>
                <select
                  value={exportSize}
                  onChange={(e) => setExportSize(Number(e.target.value))}
                  className={inputClass}
                >
                  <option value={256}>256 × 256 px</option>
                  <option value={512}>512 × 512 px</option>
                  <option value={1024}>1024 × 1024 px</option>
                </select>
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <label htmlFor="qr-margin" className="font-medium text-[#9E988C]">Quiet Zone Margin</label>
                <span className="font-mono text-[#D4AF37] tabular-nums">{margin}</span>
              </div>
              <input
                id="qr-margin"
                type="range"
                min={0}
                max={6}
                value={margin}
                onChange={(e) => setMargin(Number(e.target.value))}
                className="gold-slider w-full"
              />
            </div>
          </div>
        </div>

        {/* Live Preview & Export */}
        <div className="lg:col-span-5 space-y-4 rounded-3xl border border-[#D4AF37]/20 bg-[#121211] p-5">
          <div className="flex flex-col items-center justify-center rounded-2xl bg-[#080808] p-6">
            {payload ? (
              <canvas
                ref={canvasRef}
                className="max-w-full rounded-xl shadow-lg"
                aria-label="Generated QR Code preview"
              />
            ) : (
              <div className="flex h-[240px] w-[240px] flex-col items-center justify-center rounded-xl border border-dashed border-white/15 px-4 text-center">
                <p className="text-sm text-[#9E988C]">Enter details to generate your QR code</p>
              </div>
            )}
            {qrError && <p className="mt-3 text-xs text-red-300 text-center">{qrError}</p>}
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={!payload || !!qrError}
              onClick={handleDownloadPng}
              className="min-h-[48px] w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#D4AF37] px-5 text-sm font-semibold text-[#080808] hover:bg-[#E5C558] active:scale-[0.98] transition disabled:opacity-45"
            >
              <Download className="h-4 w-4" />
              Download PNG ({exportSize}px)
            </button>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={!payload || !!qrError}
                onClick={handleDownloadSvg}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.03] px-4 text-xs font-semibold text-[#F5F2EA] hover:border-[#D4AF37]/40 transition disabled:opacity-45"
              >
                <Download className="h-3.5 w-3.5 text-[#D4AF37]" />
                Export SVG
              </button>
              <button
                type="button"
                disabled={!payload || !!qrError}
                onClick={handleCopyImage}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.03] px-4 text-xs font-semibold text-[#F5F2EA] hover:border-[#D4AF37]/40 transition disabled:opacity-45"
              >
                <Copy className="h-3.5 w-3.5 text-[#D4AF37]" />
                Copy Image
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Saved History */}
      {history.length > 0 && (
        <section className="rounded-3xl border border-white/[0.08] bg-[#121211] p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#F5F2EA]">
            <History className="h-4 w-4 text-[#D4AF37]" />
            Recent Exports
          </div>
          <div className="divide-y divide-white/[0.06]">
            {history.slice(0, 6).map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-3 py-2.5">
                <button
                  type="button"
                  onClick={() => loadFromHistory(item)}
                  className="min-w-0 flex-1 text-left hover:text-[#D4AF37] transition-colors"
                >
                  <p className="truncate text-sm font-medium text-[#F5F2EA]">{item.label}</p>
                  <p className="truncate text-xs text-[#9E988C] font-mono">
                    {item.mode.toUpperCase()} · {new Date(item.createdAt).toLocaleDateString()}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteHistory(item.id)}
                  aria-label={`Remove ${item.label}`}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#9E988C] hover:bg-red-500/10 hover:text-red-300 transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
