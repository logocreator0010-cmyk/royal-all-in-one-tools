import {useMemo, useState} from 'react';
import {ArrowLeftRight, Copy, Star, Trash2} from 'lucide-react';
import {FavoriteConversion} from '../types/app';

interface UnitConverterProps {
  favorites: FavoriteConversion[];
  onToggleFavorite: (fav: FavoriteConversion) => void;
  onNotify: (text: string, tone?: 'gold' | 'neutral' | 'error') => void;
}

interface UnitDef {
  id: string;
  label: string;
  factor: number; // to base unit (ignored for temperature)
}

interface CategoryDef {
  id: string;
  label: string;
  units: UnitDef[];
  isTemperature?: boolean;
}

const CATEGORIES: CategoryDef[] = [
  {
    id: 'length',
    label: 'Length',
    units: [
      {id: 'm', label: 'Meters (m)', factor: 1},
      {id: 'km', label: 'Kilometers (km)', factor: 1000},
      {id: 'cm', label: 'Centimeters (cm)', factor: 0.01},
      {id: 'mm', label: 'Millimeters (mm)', factor: 0.001},
      {id: 'mi', label: 'Miles (mi)', factor: 1609.344},
      {id: 'yd', label: 'Yards (yd)', factor: 0.9144},
      {id: 'ft', label: 'Feet (ft)', factor: 0.3048},
      {id: 'in', label: 'Inches (in)', factor: 0.0254},
    ],
  },
  {
    id: 'weight',
    label: 'Weight',
    units: [
      {id: 'kg', label: 'Kilograms (kg)', factor: 1},
      {id: 'g', label: 'Grams (g)', factor: 0.001},
      {id: 'mg', label: 'Milligrams (mg)', factor: 0.000001},
      {id: 't', label: 'Metric Tons (t)', factor: 1000},
      {id: 'lb', label: 'Pounds (lb)', factor: 0.45359237},
      {id: 'oz', label: 'Ounces (oz)', factor: 0.028349523125},
      {id: 'st', label: 'Stone (st)', factor: 6.35029318},
    ],
  },
  {
    id: 'temperature',
    label: 'Temperature',
    isTemperature: true,
    units: [
      {id: 'C', label: 'Celsius (°C)', factor: 1},
      {id: 'F', label: 'Fahrenheit (°F)', factor: 1},
      {id: 'K', label: 'Kelvin (K)', factor: 1},
    ],
  },
  {
    id: 'area',
    label: 'Area',
    units: [
      {id: 'm2', label: 'Square Meters (m²)', factor: 1},
      {id: 'km2', label: 'Square Kilometers (km²)', factor: 1000000},
      {id: 'ha', label: 'Hectares (ha)', factor: 10000},
      {id: 'ac', label: 'Acres (ac)', factor: 4046.8564224},
      {id: 'ft2', label: 'Square Feet (ft²)', factor: 0.09290304},
      {id: 'yd2', label: 'Square Yards (yd²)', factor: 0.83612736},
      {id: 'mi2', label: 'Square Miles (mi²)', factor: 2589988.110336},
    ],
  },
  {
    id: 'volume',
    label: 'Volume',
    units: [
      {id: 'L', label: 'Liters (L)', factor: 1},
      {id: 'mL', label: 'Milliliters (mL)', factor: 0.001},
      {id: 'm3', label: 'Cubic Meters (m³)', factor: 1000},
      {id: 'gal', label: 'US Gallons (gal)', factor: 3.785411784},
      {id: 'qt', label: 'US Quarts (qt)', factor: 0.946352946},
      {id: 'pt', label: 'US Pints (pt)', factor: 0.473176473},
      {id: 'cup', label: 'US Cups', factor: 0.2365882365},
      {id: 'floz', label: 'Fluid Ounces (fl oz)', factor: 0.02957352956},
    ],
  },
  {
    id: 'speed',
    label: 'Speed',
    units: [
      {id: 'kmh', label: 'km/h', factor: 1 / 3.6},
      {id: 'ms', label: 'm/s', factor: 1},
      {id: 'mph', label: 'mph', factor: 0.44704},
      {id: 'kn', label: 'Knots (kn)', factor: 0.514444444},
      {id: 'fts', label: 'ft/s', factor: 0.3048},
    ],
  },
  {
    id: 'data',
    label: 'Data',
    units: [
      {id: 'B', label: 'Bytes (B)', factor: 1},
      {id: 'KB', label: 'Kilobytes (KB)', factor: 1024},
      {id: 'MB', label: 'Megabytes (MB)', factor: 1024 ** 2},
      {id: 'GB', label: 'Gigabytes (GB)', factor: 1024 ** 3},
      {id: 'TB', label: 'Terabytes (TB)', factor: 1024 ** 4},
      {id: 'bit', label: 'Bits (b)', factor: 0.125},
    ],
  },
  {
    id: 'time',
    label: 'Time',
    units: [
      {id: 's', label: 'Seconds (s)', factor: 1},
      {id: 'min', label: 'Minutes (min)', factor: 60},
      {id: 'h', label: 'Hours (h)', factor: 3600},
      {id: 'd', label: 'Days (d)', factor: 86400},
      {id: 'wk', label: 'Weeks (wk)', factor: 604800},
      {id: 'mo', label: 'Months (avg)', factor: 2629746},
      {id: 'yr', label: 'Years (avg)', factor: 31556952},
    ],
  },
];

function convertValue(value: number, fromId: string, toId: string, cat: CategoryDef): number {
  if (!Number.isFinite(value)) return NaN;
  if (cat.isTemperature) {
    let celsius = value;
    if (fromId === 'F') celsius = ((value - 32) * 5) / 9;
    else if (fromId === 'K') celsius = value - 273.15;

    if (toId === 'C') return celsius;
    if (toId === 'F') return (celsius * 9) / 5 + 32;
    return celsius + 273.15;
  }
  const from = cat.units.find((u) => u.id === fromId);
  const to = cat.units.find((u) => u.id === toId);
  if (!from || !to) return NaN;
  return (value * from.factor) / to.factor;
}

function formatNumber(n: number, decimals: number): string {
  if (!Number.isFinite(n)) return '—';
  if (n === 0) return '0';
  const abs = Math.abs(n);
  if (abs < 1e-6 || abs >= 1e12) return n.toExponential(decimals);
  return Number(n.toFixed(decimals)).toLocaleString(undefined, {
    maximumFractionDigits: decimals,
  });
}

export function UnitConverter({favorites, onToggleFavorite, onNotify}: UnitConverterProps) {
  const [categoryId, setCategoryId] = useState('length');
  const [fromUnit, setFromUnit] = useState('km');
  const [toUnit, setToUnit] = useState('mi');
  const [rawInput, setRawInput] = useState('1');
  const [decimals, setDecimals] = useState<2 | 4 | 6>(4);

  const category = useMemo(
    () => CATEGORIES.find((c) => c.id === categoryId) ?? CATEGORIES[0],
    [categoryId],
  );

  const handleCategoryChange = (id: string) => {
    const next = CATEGORIES.find((c) => c.id === id);
    if (!next) return;
    setCategoryId(id);
    setFromUnit(next.units[0].id);
    setToUnit(next.units[1]?.id ?? next.units[0].id);
  };

  const numericInput = rawInput === '' ? NaN : Number(rawInput);
  const outputValue = useMemo(
    () => convertValue(numericInput, fromUnit, toUnit, category),
    [numericInput, fromUnit, toUnit, category],
  );
  const formattedOutput = formatNumber(outputValue, decimals);

  const favId = `${categoryId}-${fromUnit}-${toUnit}`;
  const isFavorited = favorites.some((f) => f.id === favId);

  const handleSwap = () => {
    const prevFrom = fromUnit;
    setFromUnit(toUnit);
    setToUnit(prevFrom);
  };

  const handleCopy = async () => {
    if (!Number.isFinite(outputValue)) return;
    try {
      await navigator.clipboard.writeText(`${outputValue.toFixed(decimals).replace(/\.?0+$/, '')} ${toUnit}`);
      onNotify(`Copied ${formattedOutput} ${toUnit}`, 'gold');
    } catch {
      onNotify('Clipboard unavailable.', 'error');
    }
  };

  const selectClass =
    'w-full min-h-[46px] rounded-xl border border-white/10 bg-[#0B0B0A] px-3.5 text-sm text-[#F5F2EA] focus:border-[#D4AF37] focus:outline-none';

  return (
    <div className="space-y-6 animate-panel">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#F5F2EA] sm:text-3xl">
          Unit Converter
        </h1>
        <p className="mt-1 text-sm text-[#9E988C]">
          Convert instantly across 8 everyday measurement categories.
        </p>
      </div>

      {/* Category Scroller */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar rounded-2xl border border-white/[0.08] bg-[#121211] p-1.5">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => handleCategoryChange(cat.id)}
            className={`min-h-[40px] rounded-xl px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              categoryId === cat.id
                ? 'bg-[#D4AF37] text-[#080808]'
                : 'text-[#CFC9BC] hover:bg-white/[0.04] hover:text-[#F5F2EA]'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Converter Panel */}
      <div className="rounded-3xl border border-[#D4AF37]/20 bg-[#121211] p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[1fr_auto_1fr] items-end">
          {/* From */}
          <div className="space-y-2">
            <label htmlFor="conv-from-val" className="block text-xs font-medium text-[#9E988C]">
              From Value
            </label>
            <input
              id="conv-from-val"
              type="number"
              inputMode="decimal"
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              placeholder="Enter value"
              className="w-full min-h-[54px] rounded-2xl border border-white/10 bg-[#0B0B0A] px-4 font-mono text-2xl font-semibold text-[#F5F2EA] tabular-nums focus:border-[#D4AF37] focus:outline-none"
            />
            <select
              aria-label="From unit"
              value={fromUnit}
              onChange={(e) => setFromUnit(e.target.value)}
              className={selectClass}
            >
              {category.units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.label}
                </option>
              ))}
            </select>
          </div>

          {/* Swap button */}
          <button
            type="button"
            onClick={handleSwap}
            aria-label="Swap units"
            className="mx-auto min-h-[48px] min-w-[48px] flex items-center justify-center rounded-2xl border border-[#D4AF37]/35 bg-[#D4AF37]/10 text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#080808] active:scale-[0.96] transition md:mb-[54px]"
          >
            <ArrowLeftRight className="h-5 w-5" />
          </button>

          {/* To */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-[#9E988C]">Converted Result</span>
            <div className="flex min-h-[54px] items-center justify-between gap-2 rounded-2xl border border-[#D4AF37]/30 bg-[#0B0B0A] px-4">
              <span className="truncate font-mono text-2xl font-semibold text-[#D4AF37] tabular-nums">
                {formattedOutput}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                aria-label="Copy converted value"
                className="min-h-[38px] min-w-[38px] -mr-1.5 flex items-center justify-center rounded-xl text-[#9E988C] hover:text-[#F5F2EA]"
              >
                <Copy className="h-4 w-4" />
              </button>
            </div>
            <select
              aria-label="To unit"
              value={toUnit}
              onChange={(e) => setToUnit(e.target.value)}
              className={selectClass}
            >
              {category.units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Controls row */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#9E988C]">Precision:</span>
            {([2, 4, 6] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDecimals(d)}
                className={`min-h-[34px] rounded-lg px-2.5 font-mono text-xs font-medium transition-colors ${
                  decimals === d
                    ? 'bg-[#D4AF37]/20 text-[#D4AF37]'
                    : 'bg-white/[0.04] text-[#9E988C] hover:text-[#F5F2EA]'
                }`}
              >
                {d} dec
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onToggleFavorite({id: favId, category: categoryId, fromUnit, toUnit})}
            className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border px-3.5 text-xs font-medium transition-colors ${
              isFavorited
                ? 'border-[#D4AF37]/50 bg-[#D4AF37]/15 text-[#D4AF37]'
                : 'border-white/10 text-[#CFC9BC] hover:border-[#D4AF37]/30'
            }`}
          >
            <Star className={`h-3.5 w-3.5 ${isFavorited ? 'fill-current' : ''}`} />
            {isFavorited ? 'Pinned' : 'Pin Conversion'}
          </button>
        </div>
      </div>

      {/* All Equivalents Table */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
        <section className="lg:col-span-7 rounded-3xl border border-white/[0.08] bg-[#121211] p-5">
          <h2 className="text-sm font-semibold text-[#F5F2EA]">
            All {category.label} Equivalents
          </h2>
          <div className="mt-3 divide-y divide-white/[0.06]">
            {category.units.map((u) => {
              const val = convertValue(numericInput, fromUnit, u.id, category);
              const isTarget = u.id === toUnit;
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => setToUnit(u.id)}
                  className="flex w-full items-center justify-between gap-4 py-2.5 text-left text-sm hover:bg-white/[0.02] transition-colors"
                >
                  <span className={isTarget ? 'font-medium text-[#D4AF37]' : 'text-[#CFC9BC]'}>
                    {u.label}
                  </span>
                  <span
                    className={`font-mono tabular-nums ${
                      isTarget ? 'font-semibold text-[#D4AF37]' : 'text-[#F5F2EA]'
                    }`}
                  >
                    {formatNumber(val, decimals)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Pinned Favorites */}
        <section className="lg:col-span-5 rounded-3xl border border-white/[0.08] bg-[#121211] p-5">
          <h2 className="text-sm font-semibold text-[#F5F2EA]">Pinned Shortcuts</h2>
          {favorites.length === 0 ? (
            <p className="mt-3 text-xs text-[#9E988C]">Pin frequent pairs for one-tap access.</p>
          ) : (
            <div className="mt-3 divide-y divide-white/[0.06]">
              {favorites.map((fav) => (
                <div key={fav.id} className="flex items-center justify-between gap-2 py-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryId(fav.category);
                      setFromUnit(fav.fromUnit);
                      setToUnit(fav.toUnit);
                    }}
                    className="flex-1 text-left text-sm text-[#F5F2EA] hover:text-[#D4AF37] transition-colors"
                  >
                    <span className="font-mono font-medium">{fav.fromUnit}</span>
                    <span className="mx-2 text-[#9E988C]">→</span>
                    <span className="font-mono font-medium">{fav.toUnit}</span>
                    <span className="ml-2 text-xs text-[#9E988C] capitalize">{fav.category}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(fav)}
                    aria-label={`Remove ${fav.fromUnit} to ${fav.toUnit}`}
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-[#9E988C] hover:bg-red-500/10 hover:text-red-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
