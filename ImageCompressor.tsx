import {useCallback, useEffect, useRef, useState} from 'react';
import {Download, ImagePlus, RotateCcw, Share2, SlidersHorizontal} from 'lucide-react';
import {formatBytes} from '../services/storage';

interface ImageCompressorProps {
  defaultQuality: number;
  onCompressed: (bytesSaved: number) => void;
  onNotify: (text: string, tone?: 'gold' | 'neutral' | 'error') => void;
}

type OutputFormat = 'image/jpeg' | 'image/webp' | 'image/png';

interface CompressedResult {
  url: string;
  blob: Blob;
  size: number;
  width: number;
  height: number;
}

const SAMPLE_IMAGE_URL = '/src/assets/images/sample_luxury_watch_1798798166258.jpg';

const MAX_WIDTH_OPTIONS = [
  {label: 'Original', value: 0},
  {label: '1920 px', value: 1920},
  {label: '1280 px', value: 1280},
  {label: '800 px', value: 800},
];

export function ImageCompressor({defaultQuality, onCompressed, onNotify}: ImageCompressorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const lastRecordedRef = useRef<string>('');

  const [sourceFile, setSourceFile] = useState<{
    name: string;
    size: number;
    url: string;
    width: number;
    height: number;
  } | null>(null);

  const [quality, setQuality] = useState(defaultQuality);
  const [format, setFormat] = useState<OutputFormat>('image/jpeg');
  const [maxWidth, setMaxWidth] = useState(0);
  const [compareSplit, setCompareSplit] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<CompressedResult | null>(null);
  const [previewMode, setPreviewMode] = useState<'split' | 'after' | 'before'>('split');

  const sourceUrlRef = useRef<string | null>(null);
  const resultUrlRef = useRef<string | null>(null);

  const loadImageBlob = useCallback(async (blob: Blob, name: string) => {
    const objectUrl = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current);
      sourceUrlRef.current = objectUrl;
      lastRecordedRef.current = '';
      setSourceFile({
        name,
        size: blob.size,
        url: objectUrl,
        width: img.naturalWidth,
        height: img.naturalHeight,
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      onNotify('Could not read that image file. Try JPG, PNG, or WebP.', 'error');
    };
    img.src = objectUrl;
  }, [onNotify]);

  const handleFileSelected = useCallback((file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Please choose a valid image file (JPG, PNG, or WebP).', 'error');
      return;
    }
    loadImageBlob(file, file.name);
  }, [loadImageBlob, onNotify]);

  const handleLoadSample = async () => {
    try {
      const response = await fetch(SAMPLE_IMAGE_URL);
      if (!response.ok) throw new Error('Sample image unavailable');
      const blob = await response.blob();
      await loadImageBlob(blob, 'royal-chronometer-sample.jpg');
    } catch {
      onNotify('Unable to load the sample photo. Upload one from your device.', 'error');
    }
  };

  useEffect(() => {
    if (!sourceFile) return;
    let cancelled = false;
    setIsProcessing(true);

    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      const targetWidth =
        maxWidth > 0 && img.naturalWidth > maxWidth ? maxWidth : img.naturalWidth;
      const scale = targetWidth / img.naturalWidth;
      const targetHeight = Math.max(1, Math.round(img.naturalHeight * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setIsProcessing(false);
        return;
      }

      if (format === 'image/jpeg') {
        ctx.fillStyle = '#080808';
        ctx.fillRect(0, 0, targetWidth, targetHeight);
      }
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

      const q = format === 'image/png' ? undefined : quality / 100;
      canvas.toBlob(
        (blob) => {
          if (cancelled || !blob) {
            setIsProcessing(false);
            return;
          }
          if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
          const url = URL.createObjectURL(blob);
          resultUrlRef.current = url;
          setResult({
            url,
            blob,
            size: blob.size,
            width: targetWidth,
            height: targetHeight,
          });
          setIsProcessing(false);
        },
        format,
        q,
      );
    };
    img.src = sourceFile.url;

    return () => {
      cancelled = true;
    };
  }, [sourceFile, quality, format, maxWidth]);

  useEffect(() => {
    return () => {
      if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current);
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
    };
  }, []);

  const savedBytes = sourceFile && result ? sourceFile.size - result.size : 0;
  const savedPct =
    sourceFile && sourceFile.size > 0 && result
      ? Math.round(((sourceFile.size - result.size) / sourceFile.size) * 100)
      : 0;

  const getOutputName = () => {
    const ext = format === 'image/webp' ? 'webp' : format === 'image/png' ? 'png' : 'jpg';
    const base = (sourceFile?.name || 'image').replace(/\.[^.]+$/, '');
    return `${base}-compressed.${ext}`;
  };

  const handleDownload = () => {
    if (!result || !sourceFile) return;
    const link = document.createElement('a');
    link.href = result.url;
    link.download = getOutputName();
    link.click();

    const recordKey = `${sourceFile.name}-${result.size}`;
    if (lastRecordedRef.current !== recordKey && savedBytes > 0) {
      lastRecordedRef.current = recordKey;
      onCompressed(savedBytes);
    }
    onNotify(
      savedBytes > 0
        ? `Downloaded ${getOutputName()} · Saved ${formatBytes(savedBytes)}`
        : `Downloaded ${getOutputName()}`,
      'gold',
    );
  };

  const handleShare = async () => {
    if (!result) return;
    const file = new File([result.blob], getOutputName(), {type: format});
    if (navigator.canShare?.({files: [file]})) {
      try {
        await navigator.share({files: [file], title: 'Compressed Image'});
      } catch {
        // User cancelled share sheet
      }
    } else {
      handleDownload();
    }
  };

  const handleReset = () => {
    if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current);
    if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
    sourceUrlRef.current = null;
    resultUrlRef.current = null;
    setSourceFile(null);
    setResult(null);
    setQuality(defaultQuality);
    setMaxWidth(0);
    setFormat('image/jpeg');
  };

  return (
    <div className="space-y-6 animate-panel">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#F5F2EA] sm:text-3xl">
            Image Compressor
          </h1>
          <p className="mt-1 text-sm text-[#9E988C]">
            Compress and resize photos locally with real-time quality preview.
          </p>
        </div>
        {sourceFile && (
          <button
            type="button"
            onClick={handleReset}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-3.5 text-xs font-medium text-[#CFC9BC] hover:border-[#D4AF37]/40 hover:text-[#F5F2EA] transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            New Image
          </button>
        )}
      </div>

      {!sourceFile ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFileSelected(e.dataTransfer.files?.[0]);
          }}
          className={`flex flex-col items-center justify-center rounded-3xl border border-dashed px-6 py-14 text-center transition-colors ${
            isDragging
              ? 'border-[#D4AF37] bg-[#D4AF37]/10'
              : 'border-[#D4AF37]/30 bg-[#121211]'
          }`}
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D4AF37]/15 text-[#D4AF37]">
            <ImagePlus className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-[#F5F2EA]">Select a photo to compress</h2>
          <p className="mt-1 max-w-sm text-sm text-[#9E988C]">
            Supports JPG, PNG, and WebP. Compression runs privately inside your browser.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[48px] rounded-2xl bg-[#D4AF37] px-6 text-sm font-semibold text-[#080808] hover:bg-[#E5C558] active:scale-[0.98] transition"
            >
              Choose Image
            </button>
            <button
              type="button"
              onClick={handleLoadSample}
              className="min-h-[48px] rounded-2xl border border-white/15 bg-white/[0.03] px-5 text-sm font-medium text-[#F5F2EA] hover:border-[#D4AF37]/40 transition"
            >
              Try Sample Photo
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              handleFileSelected(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
          {/* Preview Panel */}
          <div className="lg:col-span-7 space-y-4 rounded-3xl border border-white/[0.08] bg-[#121211] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 rounded-xl bg-[#0B0B0A] p-1">
                {(['split', 'before', 'after'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setPreviewMode(mode)}
                    className={`min-h-[36px] rounded-lg px-3 text-xs font-medium capitalize transition-colors ${
                      previewMode === mode
                        ? 'bg-[#D4AF37] text-[#080808]'
                        : 'text-[#9E988C] hover:text-[#F5F2EA]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
              <span className="font-mono text-xs text-[#9E988C] tabular-nums">
                {result ? `${result.width} × ${result.height}` : `${sourceFile.width} × ${sourceFile.height}`}
              </span>
            </div>

            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#080808]">
              {result && previewMode === 'split' ? (
                <>
                  <img
                    src={result.url}
                    alt="Compressed preview"
                    className="h-full w-full object-contain"
                  />
                  <div
                    className="absolute inset-0 overflow-hidden"
                    style={{clipPath: `inset(0 ${100 - compareSplit}% 0 0)`}}
                  >
                    <img
                      src={sourceFile.url}
                      alt="Original preview"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div
                    className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-[#D4AF37]"
                    style={{left: `${compareSplit}%`}}
                  />
                  <span className="pointer-events-none absolute left-3 top-3 rounded-lg bg-black/75 px-2.5 py-1 text-[11px] font-medium text-[#F5F2EA]">
                    Original
                  </span>
                  <span className="pointer-events-none absolute right-3 top-3 rounded-lg bg-[#D4AF37]/90 px-2.5 py-1 text-[11px] font-semibold text-[#080808]">
                    Compressed
                  </span>
                </>
              ) : (
                <img
                  src={previewMode === 'before' || !result ? sourceFile.url : result.url}
                  alt={previewMode === 'before' ? 'Original image' : 'Compressed image'}
                  className="h-full w-full object-contain"
                />
              )}
            </div>

            {previewMode === 'split' && result && (
              <div className="px-1">
                <label className="sr-only" htmlFor="compare-split-slider">
                  Before and after comparison position
                </label>
                <input
                  id="compare-split-slider"
                  type="range"
                  min={5}
                  max={95}
                  value={compareSplit}
                  onChange={(e) => setCompareSplit(Number(e.target.value))}
                  className="gold-slider w-full"
                />
              </div>
            )}

            {/* Size Comparison Strip */}
            <div className="grid grid-cols-3 gap-3 border-t border-white/[0.06] pt-4 text-center">
              <div>
                <p className="text-[11px] text-[#9E988C]">Original</p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-[#F5F2EA] tabular-nums sm:text-base">
                  {formatBytes(sourceFile.size)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#9E988C]">Compressed</p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-[#D4AF37] tabular-nums sm:text-base">
                  {isProcessing || !result ? '…' : formatBytes(result.size)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#9E988C]">Reduction</p>
                <p
                  className={`mt-0.5 font-mono text-sm font-semibold tabular-nums sm:text-base ${
                    savedPct > 0 ? 'text-emerald-400' : 'text-[#CFC9BC]'
                  }`}
                >
                  {isProcessing || !result
                    ? '…'
                    : savedPct > 0
                      ? `-${savedPct}%`
                      : savedPct === 0
                        ? '0%'
                        : `+${Math.abs(savedPct)}%`}
                </p>
              </div>
            </div>
          </div>

          {/* Controls Panel */}
          <div className="lg:col-span-5 space-y-5 rounded-3xl border border-white/[0.08] bg-[#121211] p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F5F2EA]">
              <SlidersHorizontal className="h-4 w-4 text-[#D4AF37]" />
              Compression Settings
            </div>

            {/* Format */}
            <div>
              <p className="mb-2 text-xs font-medium text-[#9E988C]">Output Format</p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    {label: 'JPEG', value: 'image/jpeg'},
                    {label: 'WebP', value: 'image/webp'},
                    {label: 'PNG', value: 'image/png'},
                  ] as const
                ).map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setFormat(item.value)}
                    className={`min-h-[44px] rounded-xl border text-xs font-semibold transition-colors ${
                      format === item.value
                        ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]'
                        : 'border-white/10 bg-[#0B0B0A] text-[#CFC9BC] hover:border-white/25'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Quality Slider */}
            <div>
              <div className="mb-2 flex items-center justify-between text-xs">
                <label htmlFor="quality-slider" className="font-medium text-[#9E988C]">
                  Quality {format === 'image/png' ? '(lossless PNG)' : ''}
                </label>
                <span className="font-mono font-semibold text-[#D4AF37] tabular-nums">
                  {format === 'image/png' ? '100%' : `${quality}%`}
                </span>
              </div>
              <input
                id="quality-slider"
                type="range"
                min={10}
                max={100}
                step={1}
                disabled={format === 'image/png'}
                value={format === 'image/png' ? 100 : quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="gold-slider w-full disabled:opacity-40"
              />
              {format !== 'image/png' && (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {[
                    {label: 'Compact', value: 45},
                    {label: 'Balanced', value: 75},
                    {label: 'High', value: 90},
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setQuality(preset.value)}
                      className={`min-h-[34px] rounded-lg px-3 text-xs font-medium transition-colors ${
                        quality === preset.value
                          ? 'bg-[#D4AF37]/20 text-[#D4AF37]'
                          : 'bg-white/[0.04] text-[#9E988C] hover:text-[#F5F2EA]'
                      }`}
                    >
                      {preset.label} ({preset.value}%)
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Resize Width */}
            <div>
              <p className="mb-2 text-xs font-medium text-[#9E988C]">Maximum Width</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">
                {MAX_WIDTH_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setMaxWidth(opt.value)}
                    className={`min-h-[40px] rounded-xl border text-xs font-medium transition-colors ${
                      maxWidth === opt.value
                        ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]'
                        : 'border-white/10 bg-[#0B0B0A] text-[#CFC9BC] hover:border-white/25'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-2.5 pt-2">
              <button
                type="button"
                disabled={!result || isProcessing}
                onClick={handleDownload}
                className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#D4AF37] px-5 text-sm font-semibold text-[#080808] hover:bg-[#E5C558] active:scale-[0.98] transition disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                Download Compressed Image
              </button>
              <button
                type="button"
                disabled={!result || isProcessing}
                onClick={handleShare}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/[0.03] px-5 text-sm font-medium text-[#F5F2EA] hover:border-[#D4AF37]/40 transition disabled:opacity-50"
              >
                <Share2 className="h-4 w-4 text-[#D4AF37]" />
                Share File
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
