import {useRef, useState} from 'react';
import {PDFDocument, StandardFonts, degrees, rgb} from 'pdf-lib';
import {
  ArrowDown,
  ArrowUp,
  Download,
  FilePlus2,
  FileText,
  ImagePlus,
  RotateCw,
  Trash2,
} from 'lucide-react';
import {formatBytes} from '../services/storage';

interface PdfToolsProps {
  onNotify: (text: string, tone?: 'gold' | 'neutral' | 'error') => void;
}

type PdfMode = 'merge' | 'split' | 'img2pdf' | 'rotate' | 'watermark';

interface PdfFileItem {
  id: string;
  file: File;
  pages: number | null;
}

interface ImageFileItem {
  id: string;
  file: File;
  previewUrl: string;
}

function downloadBytes(bytes: Uint8Array, filename: string) {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy], {type: 'application/pdf'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function parsePageRanges(spec: string, totalPages: number): number[] {
  const result = new Set<number>();
  const parts = spec.split(',').map((p) => p.trim()).filter(Boolean);
  for (const part of parts) {
    if (part.includes('-')) {
      const [aStr, bStr] = part.split('-');
      const a = Math.max(1, parseInt(aStr, 10));
      const b = Math.min(totalPages, parseInt(bStr, 10));
      if (!Number.isNaN(a) && !Number.isNaN(b) && a <= b) {
        for (let i = a; i <= b; i++) result.add(i - 1);
      }
    } else {
      const n = parseInt(part, 10);
      if (!Number.isNaN(n) && n >= 1 && n <= totalPages) result.add(n - 1);
    }
  }
  return Array.from(result).sort((a, b) => a - b);
}

export function PdfTools({onNotify}: PdfToolsProps) {
  const [mode, setMode] = useState<PdfMode>('merge');
  const [busy, setBusy] = useState(false);

  // Merge state
  const mergeInputRef = useRef<HTMLInputElement>(null);
  const [mergeFiles, setMergeFiles] = useState<PdfFileItem[]>([]);

  // Single PDF state (shared by split, rotate, watermark)
  const singleInputRef = useRef<HTMLInputElement>(null);
  const [singleFile, setSingleFile] = useState<File | null>(null);
  const [singleMeta, setSingleMeta] = useState<{
    pages: number;
    title: string;
    author: string;
    dimensions: string;
  } | null>(null);

  // Split
  const [pageRange, setPageRange] = useState('1');

  // Rotate
  const [rotationAngle, setRotationAngle] = useState<90 | 180 | 270>(90);
  const [rotateTarget, setRotateTarget] = useState('all');

  // Watermark
  const [watermarkText, setWatermarkText] = useState('CONFIDENTIAL');
  const [watermarkOpacity, setWatermarkOpacity] = useState(25);
  const [watermarkColor, setWatermarkColor] = useState<'gold' | 'charcoal'>('gold');

  // Images to PDF
  const imgInputRef = useRef<HTMLInputElement>(null);
  const [imageItems, setImageItems] = useState<ImageFileItem[]>([]);
  const [pageSize, setPageSize] = useState<'a4' | 'letter' | 'fit'>('a4');
  const [pageMargin, setPageMargin] = useState(24);

  const inspectPdf = async (file: File) => {
    try {
      const buf = await file.arrayBuffer();
      const doc = await PDFDocument.load(buf, {ignoreEncryption: false});
      const firstPage = doc.getPages()[0];
      const {width, height} = firstPage ? firstPage.getSize() : {width: 0, height: 0};
      setSingleFile(file);
      setSingleMeta({
        pages: doc.getPageCount(),
        title: doc.getTitle() || 'Untitled',
        author: doc.getAuthor() || 'Not specified',
        dimensions: width ? `${Math.round(width)} × ${Math.round(height)} pt` : '—',
      });
      setPageRange(doc.getPageCount() > 1 ? `1-${doc.getPageCount()}` : '1');
    } catch {
      onNotify('Could not open PDF. Make sure it is not password-protected or corrupted.', 'error');
    }
  };

  const handleAddMergeFiles = async (files: FileList | null) => {
    if (!files) return;
    const next: PdfFileItem[] = [];
    for (const file of Array.from(files)) {
      if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) continue;
      let pages: number | null = null;
      try {
        const doc = await PDFDocument.load(await file.arrayBuffer());
        pages = doc.getPageCount();
      } catch {
        onNotify(`Skipped "${file.name}" (encrypted or invalid PDF).`, 'error');
        continue;
      }
      next.push({id: `${Date.now()}-${Math.random()}`, file, pages});
    }
    setMergeFiles((prev) => [...prev, ...next]);
  };

  const moveMergeFile = (idx: number, delta: -1 | 1) => {
    setMergeFiles((prev) => {
      const target = idx + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const handleMerge = async () => {
    if (mergeFiles.length < 2) {
      onNotify('Select at least 2 PDF files to merge.', 'error');
      return;
    }
    setBusy(true);
    try {
      const merged = await PDFDocument.create();
      for (const item of mergeFiles) {
        const src = await PDFDocument.load(await item.file.arrayBuffer());
        const copied = await merged.copyPages(src, src.getPageIndices());
        copied.forEach((p) => merged.addPage(p));
      }
      const bytes = await merged.save();
      downloadBytes(bytes, `merged-${mergeFiles.length}-pdfs.pdf`);
      onNotify(`Merged ${mergeFiles.length} PDFs (${merged.getPageCount()} pages)`, 'gold');
    } catch {
      onNotify('Failed to merge PDFs. Please verify all files are unencrypted.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSplit = async () => {
    if (!singleFile || !singleMeta) return;
    const indices = parsePageRanges(pageRange, singleMeta.pages);
    if (indices.length === 0) {
      onNotify(`Enter valid page numbers between 1 and ${singleMeta.pages}.`, 'error');
      return;
    }
    setBusy(true);
    try {
      const src = await PDFDocument.load(await singleFile.arrayBuffer());
      const out = await PDFDocument.create();
      const pages = await out.copyPages(src, indices);
      pages.forEach((p) => out.addPage(p));
      const bytes = await out.save();
      downloadBytes(bytes, `extracted-pages-${singleFile.name}`);
      onNotify(`Extracted ${indices.length} page${indices.length === 1 ? '' : 's'}`, 'gold');
    } catch {
      onNotify('Could not extract pages from this PDF.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRotate = async () => {
    if (!singleFile || !singleMeta) return;
    setBusy(true);
    try {
      const doc = await PDFDocument.load(await singleFile.arrayBuffer());
      const allPages = doc.getPages();
      const indices =
        rotateTarget.trim().toLowerCase() === 'all' || !rotateTarget.trim()
          ? allPages.map((_, i) => i)
          : parsePageRanges(rotateTarget, allPages.length);

      if (indices.length === 0) {
        onNotify(`Enter "all" or page numbers between 1 and ${allPages.length}.`, 'error');
        setBusy(false);
        return;
      }

      for (const idx of indices) {
        const page = allPages[idx];
        const current = page.getRotation().angle;
        page.setRotation(degrees((current + rotationAngle) % 360));
      }
      const bytes = await doc.save();
      downloadBytes(bytes, `rotated-${singleFile.name}`);
      onNotify(`Rotated ${indices.length} page${indices.length === 1 ? '' : 's'} by ${rotationAngle}°`, 'gold');
    } catch {
      onNotify('Failed to rotate PDF pages.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleWatermark = async () => {
    if (!singleFile || !watermarkText.trim()) {
      onNotify('Upload a PDF and enter watermark text.', 'error');
      return;
    }
    setBusy(true);
    try {
      const doc = await PDFDocument.load(await singleFile.arrayBuffer());
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      const color = watermarkColor === 'gold' ? rgb(0.83, 0.69, 0.22) : rgb(0.28, 0.28, 0.28);
      const opacity = watermarkOpacity / 100;
      const label = watermarkText.trim();

      for (const page of doc.getPages()) {
        const {width, height} = page.getSize();
        const fontSize = Math.max(24, Math.min(64, width / (label.length * 0.65 + 4)));
        const textWidth = font.widthOfTextAtSize(label, fontSize);
        page.drawText(label, {
          x: (width - textWidth * 0.72) / 2,
          y: height * 0.42,
          size: fontSize,
          font,
          color,
          opacity,
          rotate: degrees(35),
        });
      }
      const bytes = await doc.save();
      downloadBytes(bytes, `watermarked-${singleFile.name}`);
      onNotify('Watermark applied to all pages', 'gold');
    } catch {
      onNotify('Failed to apply watermark.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleAddImages = (files: FileList | null) => {
    if (!files) return;
    const added: ImageFileItem[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) continue;
      added.push({
        id: `${Date.now()}-${Math.random()}`,
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }
    setImageItems((prev) => [...prev, ...added]);
  };

  const removeImageItem = (id: string) => {
    setImageItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  const handleImagesToPdf = async () => {
    if (imageItems.length === 0) {
      onNotify('Add at least one image first.', 'error');
      return;
    }
    setBusy(true);
    try {
      const pdf = await PDFDocument.create();
      for (const item of imageItems) {
        let embedded;
        const mime = item.file.type;
        if (mime === 'image/png') {
          embedded = await pdf.embedPng(await item.file.arrayBuffer());
        } else if (mime === 'image/jpeg') {
          embedded = await pdf.embedJpg(await item.file.arrayBuffer());
        } else {
          // Convert WebP or other image formats to JPEG via canvas
          const img = new Image();
          img.src = item.previewUrl;
          await new Promise<void>((res, rej) => {
            img.onload = () => res();
            img.onerror = () => rej();
          });
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx = canvas.getContext('2d');
          if (!ctx) continue;
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0);
          const jpgBlob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.92));
          if (!jpgBlob) continue;
          embedded = await pdf.embedJpg(await jpgBlob.arrayBuffer());
        }

        const dims = embedded.scale(1);
        if (pageSize === 'fit') {
          const p = pdf.addPage([dims.width + pageMargin * 2, dims.height + pageMargin * 2]);
          p.drawImage(embedded, {
            x: pageMargin,
            y: pageMargin,
            width: dims.width,
            height: dims.height,
          });
        } else {
          const [pw, ph] = pageSize === 'a4' ? [595.28, 841.89] : [612, 792];
          const p = pdf.addPage([pw, ph]);
          const maxW = pw - pageMargin * 2;
          const maxH = ph - pageMargin * 2;
          const ratio = Math.min(maxW / dims.width, maxH / dims.height);
          const dw = dims.width * ratio;
          const dh = dims.height * ratio;
          p.drawImage(embedded, {
            x: (pw - dw) / 2,
            y: (ph - dh) / 2,
            width: dw,
            height: dh,
          });
        }
      }
      const bytes = await pdf.save();
      downloadBytes(bytes, `images-collection-${imageItems.length}.pdf`);
      onNotify(`Created PDF from ${imageItems.length} image${imageItems.length === 1 ? '' : 's'}`, 'gold');
    } catch {
      onNotify('Could not convert one or more images to PDF.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const singleUploadBox = (
    <div className="rounded-2xl border border-dashed border-[#D4AF37]/30 bg-[#0B0B0A] p-5">
      {singleFile && singleMeta ? (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#D4AF37]/15 text-[#D4AF37]">
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#F5F2EA]">{singleFile.name}</p>
              <p className="text-xs text-[#9E988C] font-mono tabular-nums">
                {singleMeta.pages} pages · {formatBytes(singleFile.size)} · {singleMeta.dimensions}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => singleInputRef.current?.click()}
            className="min-h-[40px] rounded-xl border border-white/15 px-3.5 text-xs font-medium text-[#F5F2EA] hover:border-[#D4AF37]/40 transition-colors"
          >
            Replace PDF
          </button>
        </div>
      ) : (
        <div className="flex flex-col items-center py-6 text-center">
          <FilePlus2 className="h-8 w-8 text-[#D4AF37]" />
          <p className="mt-3 text-sm font-medium text-[#F5F2EA]">Select a PDF file</p>
          <p className="mt-1 text-xs text-[#9E988C]">Processed privately on your device</p>
          <button
            type="button"
            onClick={() => singleInputRef.current?.click()}
            className="mt-4 min-h-[44px] rounded-xl bg-[#D4AF37] px-5 text-xs font-semibold text-[#080808] hover:bg-[#E5C558] transition"
          >
            Choose PDF
          </button>
        </div>
      )}
      <input
        ref={singleInputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) inspectPdf(f);
          e.target.value = '';
        }}
      />
    </div>
  );

  const inputClass =
    'w-full min-h-[44px] rounded-xl border border-white/10 bg-[#0B0B0A] px-3.5 text-sm text-[#F5F2EA] placeholder:text-[#6E695F] focus:border-[#D4AF37] focus:outline-none';

  return (
    <div className="space-y-6 animate-panel">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#F5F2EA] sm:text-3xl">
          PDF Tools
        </h1>
        <p className="mt-1 text-sm text-[#9E988C]">
          Merge, split, convert images, rotate, and watermark PDF documents offline.
        </p>
      </div>

      {/* Mode Tabs */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar rounded-2xl border border-white/[0.08] bg-[#121211] p-1.5">
        {(
          [
            {id: 'merge', label: 'Merge'},
            {id: 'split', label: 'Extract'},
            {id: 'img2pdf', label: 'Images to PDF'},
            {id: 'rotate', label: 'Rotate'},
            {id: 'watermark', label: 'Watermark'},
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setMode(t.id)}
            className={`min-h-[40px] flex-1 rounded-xl px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              mode === t.id
                ? 'bg-[#D4AF37] text-[#080808]'
                : 'text-[#CFC9BC] hover:bg-white/[0.04] hover:text-[#F5F2EA]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Workspace Card */}
      <div className="rounded-3xl border border-white/[0.08] bg-[#121211] p-5 sm:p-6 space-y-5">
        {mode === 'merge' && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#F5F2EA]">Merge Multiple PDFs</h2>
                <p className="text-xs text-[#9E988C]">
                  Add two or more PDFs and arrange them in the order you want.
                </p>
              </div>
              <button
                type="button"
                onClick={() => mergeInputRef.current?.click()}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-4 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37]/20 transition-colors"
              >
                <FilePlus2 className="h-4 w-4" />
                Add PDFs
              </button>
              <input
                ref={mergeInputRef}
                type="file"
                accept="application/pdf,.pdf"
                multiple
                className="hidden"
                onChange={(e) => {
                  handleAddMergeFiles(e.target.files);
                  e.target.value = '';
                }}
              />
            </div>

            {mergeFiles.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/15 bg-[#0B0B0A] px-4 py-12 text-center">
                <p className="text-sm text-[#9E988C]">No PDFs added yet. Tap &ldquo;Add PDFs&rdquo; to begin.</p>
              </div>
            ) : (
              <div className="divide-y divide-white/[0.06] rounded-2xl border border-white/[0.08] bg-[#0B0B0A]">
                {mergeFiles.map((item, idx) => (
                  <div key={item.id} className="flex items-center gap-3 px-3.5 py-3">
                    <span className="font-mono text-xs text-[#D4AF37] w-5 tabular-nums">{idx + 1}.</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-[#F5F2EA]">{item.file.name}</p>
                      <p className="text-xs font-mono text-[#9E988C] tabular-nums">
                        {item.pages ?? '?'} pages · {formatBytes(item.file.size)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveMergeFile(idx, -1)}
                        aria-label="Move up"
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#9E988C] hover:bg-white/5 hover:text-[#F5F2EA] disabled:opacity-30"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === mergeFiles.length - 1}
                        onClick={() => moveMergeFile(idx, 1)}
                        aria-label="Move down"
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#9E988C] hover:bg-white/5 hover:text-[#F5F2EA] disabled:opacity-30"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setMergeFiles((p) => p.filter((x) => x.id !== item.id))}
                        aria-label={`Remove ${item.file.name}`}
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#9E988C] hover:bg-red-500/10 hover:text-red-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              disabled={busy || mergeFiles.length < 2}
              onClick={handleMerge}
              className="min-h-[48px] w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-[#D4AF37] px-6 text-sm font-semibold text-[#080808] hover:bg-[#E5C558] active:scale-[0.98] transition disabled:opacity-45"
            >
              <Download className="h-4 w-4" />
              {busy ? 'Merging PDFs…' : `Merge ${mergeFiles.length} PDFs`}
            </button>
          </>
        )}

        {mode === 'split' && (
          <>
            {singleUploadBox}
            <div>
              <label htmlFor="split-range" className="mb-1.5 block text-xs font-medium text-[#9E988C]">
                Pages to extract (e.g., 1-3, 5)
              </label>
              <input
                id="split-range"
                type="text"
                value={pageRange}
                onChange={(e) => setPageRange(e.target.value)}
                placeholder="1-2, 4"
                className={`${inputClass} font-mono`}
              />
            </div>
            <button
              type="button"
              disabled={busy || !singleFile}
              onClick={handleSplit}
              className="min-h-[48px] w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-[#D4AF37] px-6 text-sm font-semibold text-[#080808] hover:bg-[#E5C558] active:scale-[0.98] transition disabled:opacity-45"
            >
              <Download className="h-4 w-4" />
              {busy ? 'Extracting…' : 'Extract Selected Pages'}
            </button>
          </>
        )}

        {mode === 'img2pdf' && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#F5F2EA]">Images to PDF</h2>
                <p className="text-xs text-[#9E988C]">
                  Combine JPG, PNG, or WebP photos into a clean PDF document.
                </p>
              </div>
              <button
                type="button"
                onClick={() => imgInputRef.current?.click()}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-4 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37]/20 transition-colors"
              >
                <ImagePlus className="h-4 w-4" />
                Add Images
              </button>
              <input
                ref={imgInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="hidden"
                onChange={(e) => {
                  handleAddImages(e.target.files);
                  e.target.value = '';
                }}
              />
            </div>

            {imageItems.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {imageItems.map((img, i) => (
                  <div key={img.id} className="group relative overflow-hidden rounded-2xl border border-white/10 bg-[#0B0B0A]">
                    <img
                      src={img.previewUrl}
                      alt={img.file.name}
                      className="h-28 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeImageItem(img.id)}
                      aria-label={`Remove image ${i + 1}`}
                      className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-lg bg-black/75 text-white hover:bg-red-600/90 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                    <p className="truncate px-2.5 py-1.5 text-[11px] font-mono text-[#CFC9BC]">
                      {i + 1}. {img.file.name}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-1.5 text-xs font-medium text-[#9E988C]">Page Size</p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      {id: 'a4', label: 'A4'},
                      {id: 'letter', label: 'Letter'},
                      {id: 'fit', label: 'Fit Image'},
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPageSize(opt.id)}
                      className={`min-h-[42px] rounded-xl border text-xs font-medium transition-colors ${
                        pageSize === opt.id
                          ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]'
                          : 'border-white/10 bg-[#0B0B0A] text-[#CFC9BC]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <label htmlFor="pdf-margin" className="font-medium text-[#9E988C]">Page Margin</label>
                  <span className="font-mono text-[#D4AF37] tabular-nums">{pageMargin} pt</span>
                </div>
                <input
                  id="pdf-margin"
                  type="range"
                  min={0}
                  max={60}
                  value={pageMargin}
                  onChange={(e) => setPageMargin(Number(e.target.value))}
                  className="gold-slider w-full mt-2"
                />
              </div>
            </div>

            <button
              type="button"
              disabled={busy || imageItems.length === 0}
              onClick={handleImagesToPdf}
              className="min-h-[48px] w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-[#D4AF37] px-6 text-sm font-semibold text-[#080808] hover:bg-[#E5C558] active:scale-[0.98] transition disabled:opacity-45"
            >
              <Download className="h-4 w-4" />
              {busy ? 'Building PDF…' : 'Create PDF'}
            </button>
          </>
        )}

        {mode === 'rotate' && (
          <>
            {singleUploadBox}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-1.5 text-xs font-medium text-[#9E988C]">Rotation Angle</p>
                <div className="grid grid-cols-3 gap-2">
                  {([90, 180, 270] as const).map((deg) => (
                    <button
                      key={deg}
                      type="button"
                      onClick={() => setRotationAngle(deg)}
                      className={`min-h-[44px] inline-flex items-center justify-center gap-1 rounded-xl border text-xs font-semibold transition-colors ${
                        rotationAngle === deg
                          ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]'
                          : 'border-white/10 bg-[#0B0B0A] text-[#CFC9BC]'
                      }`}
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                      {deg}°
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label htmlFor="rotate-pages" className="mb-1.5 block text-xs font-medium text-[#9E988C]">
                  Target Pages (&ldquo;all&rdquo; or e.g. 1, 3-5)
                </label>
                <input
                  id="rotate-pages"
                  type="text"
                  value={rotateTarget}
                  onChange={(e) => setRotateTarget(e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </div>
            </div>
            <button
              type="button"
              disabled={busy || !singleFile}
              onClick={handleRotate}
              className="min-h-[48px] w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-[#D4AF37] px-6 text-sm font-semibold text-[#080808] hover:bg-[#E5C558] active:scale-[0.98] transition disabled:opacity-45"
            >
              <Download className="h-4 w-4" />
              {busy ? 'Rotating…' : 'Rotate & Download PDF'}
            </button>
          </>
        )}

        {mode === 'watermark' && (
          <>
            {singleUploadBox}
            {singleMeta && (
              <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#0B0B0A] p-4 text-xs sm:grid-cols-4">
                <div>
                  <p className="text-[#9E988C]">Pages</p>
                  <p className="mt-0.5 font-mono font-semibold text-[#F5F2EA] tabular-nums">{singleMeta.pages}</p>
                </div>
                <div>
                  <p className="text-[#9E988C]">Dimensions</p>
                  <p className="mt-0.5 font-mono font-semibold text-[#F5F2EA] tabular-nums">{singleMeta.dimensions}</p>
                </div>
                <div>
                  <p className="text-[#9E988C]">Title</p>
                  <p className="mt-0.5 truncate font-medium text-[#F5F2EA]">{singleMeta.title}</p>
                </div>
                <div>
                  <p className="text-[#9E988C]">Author</p>
                  <p className="mt-0.5 truncate font-medium text-[#F5F2EA]">{singleMeta.author}</p>
                </div>
              </div>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label htmlFor="wm-text" className="mb-1.5 block text-xs font-medium text-[#9E988C]">
                  Watermark Text
                </label>
                <input
                  id="wm-text"
                  type="text"
                  value={watermarkText}
                  onChange={(e) => setWatermarkText(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <p className="mb-1.5 text-xs font-medium text-[#9E988C]">Ink Color</p>
                <div className="grid grid-cols-2 gap-2">
                  {(['gold', 'charcoal'] as const).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setWatermarkColor(c)}
                      className={`min-h-[44px] rounded-xl border text-xs font-medium capitalize ${
                        watermarkColor === c
                          ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#D4AF37]'
                          : 'border-white/10 bg-[#0B0B0A] text-[#CFC9BC]'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <label htmlFor="wm-opacity" className="font-medium text-[#9E988C]">Opacity</label>
                <span className="font-mono text-[#D4AF37] tabular-nums">{watermarkOpacity}%</span>
              </div>
              <input
                id="wm-opacity"
                type="range"
                min={10}
                max={65}
                value={watermarkOpacity}
                onChange={(e) => setWatermarkOpacity(Number(e.target.value))}
                className="gold-slider w-full"
              />
            </div>
            <button
              type="button"
              disabled={busy || !singleFile || !watermarkText.trim()}
              onClick={handleWatermark}
              className="min-h-[48px] w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-[#D4AF37] px-6 text-sm font-semibold text-[#080808] hover:bg-[#E5C558] active:scale-[0.98] transition disabled:opacity-45"
            >
              <Download className="h-4 w-4" />
              {busy ? 'Applying…' : 'Watermark & Download PDF'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
