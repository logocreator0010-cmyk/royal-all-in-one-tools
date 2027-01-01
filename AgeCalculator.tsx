import {useEffect, useMemo, useState} from 'react';
import {BookmarkPlus, CalendarDays, Trash2} from 'lucide-react';
import {SavedBirthday} from '../types/app';

interface AgeCalculatorProps {
  savedBirthdays: SavedBirthday[];
  onSaveBirthday: (b: SavedBirthday) => void;
  onDeleteBirthday: (id: string) => void;
  onNotify: (text: string, tone?: 'gold' | 'neutral' | 'error') => void;
}

function getTodayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function parseIsoLocal(iso: string): Date | null {
  if (!iso) return null;
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

function getWesternZodiac(month: number, day: number): string {
  const signs: [number, number, string][] = [
    [1, 19, 'Capricorn'],
    [2, 18, 'Aquarius'],
    [3, 20, 'Pisces'],
    [4, 19, 'Aries'],
    [5, 20, 'Taurus'],
    [6, 20, 'Gemini'],
    [7, 22, 'Cancer'],
    [8, 22, 'Leo'],
    [9, 22, 'Virgo'],
    [10, 22, 'Libra'],
    [11, 21, 'Scorpio'],
    [12, 21, 'Sagittarius'],
    [12, 31, 'Capricorn'],
  ];
  for (const [m, d, name] of signs) {
    if (month < m || (month === m && day <= d)) return name;
  }
  return 'Capricorn';
}

function getChineseZodiac(year: number): string {
  const animals = [
    'Rat',
    'Ox',
    'Tiger',
    'Rabbit',
    'Dragon',
    'Snake',
    'Horse',
    'Goat',
    'Monkey',
    'Rooster',
    'Dog',
    'Pig',
  ];
  return animals[((year - 4) % 12 + 12) % 12];
}

const BIRTHSTONES = [
  'Garnet',
  'Amethyst',
  'Aquamarine',
  'Diamond',
  'Emerald',
  'Pearl',
  'Ruby',
  'Peridot',
  'Sapphire',
  'Opal',
  'Topaz',
  'Turquoise',
];

function computeCalendarDiff(from: Date, to: Date) {
  let start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  let end = new Date(to.getFullYear(), to.getMonth(), to.getDate());
  const inverted = start > end;
  if (inverted) {
    const tmp = start;
    start = end;
    end = tmp;
  }

  let years = end.getFullYear() - start.getFullYear();
  let months = end.getMonth() - start.getMonth();
  let days = end.getDate() - start.getDate();

  if (days < 0) {
    months -= 1;
    const prevMonthLast = new Date(end.getFullYear(), end.getMonth(), 0).getDate();
    days += prevMonthLast;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const msDiff = end.getTime() - start.getTime();
  const totalDays = Math.round(msDiff / 86400000);
  const totalWeeks = Math.floor(totalDays / 7);
  const totalMonths = years * 12 + months;

  let weekdays = 0;
  let weekends = 0;
  if (totalDays <= 50000) {
    const cursor = new Date(start);
    while (cursor < end) {
      const dow = cursor.getDay();
      if (dow === 0 || dow === 6) weekends++;
      else weekdays++;
      cursor.setDate(cursor.getDate() + 1);
    }
  }

  return {years, months, days, totalDays, totalWeeks, totalMonths, weekdays, weekends, inverted};
}

export function AgeCalculator({
  savedBirthdays,
  onSaveBirthday,
  onDeleteBirthday,
  onNotify,
}: AgeCalculatorProps) {
  const [tab, setTab] = useState<'age' | 'diff'>('age');
  const [birthIso, setBirthIso] = useState('1996-05-15');
  const [asOfIso, setAsOfIso] = useState(getTodayIso());
  const [diffStartIso, setDiffStartIso] = useState(getTodayIso());
  const [diffEndIso, setDiffEndIso] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 100);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  const [saveName, setSaveName] = useState('');
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const ageData = useMemo(() => {
    const dob = parseIsoLocal(birthIso);
    const asOf = parseIsoLocal(asOfIso);
    if (!dob || !asOf || dob > asOf) return null;

    const diff = computeCalendarDiff(dob, asOf);

    // Next birthday countdown relative to live clock
    const nextBday = new Date(now.getFullYear(), dob.getMonth(), dob.getDate());
    if (
      nextBday.getFullYear() === now.getFullYear() &&
      nextBday.getMonth() === now.getMonth() &&
      nextBday.getDate() === now.getDate()
    ) {
      // Today is birthday!
    } else if (nextBday < new Date(now.getFullYear(), now.getMonth(), now.getDate())) {
      nextBday.setFullYear(now.getFullYear() + 1);
    }

    const countdownMs = Math.max(0, nextBday.getTime() - now.getTime());
    const cdDays = Math.floor(countdownMs / 86400000);
    const cdHours = Math.floor((countdownMs % 86400000) / 3600000);
    const cdMins = Math.floor((countdownMs % 3600000) / 60000);
    const cdSecs = Math.floor((countdownMs % 60000) / 1000);

    const isBirthdayToday =
      dob.getMonth() === now.getMonth() && dob.getDate() === now.getDate();

    const liveElapsedSec = Math.max(0, Math.floor((now.getTime() - dob.getTime()) / 1000));
    const tenThousandthDay = new Date(dob.getTime() + 10000 * 86400000);

    const milestones = [18, 21, 25, 30, 40, 50, 60, 75, 100]
      .map((yrs) => ({
        label: `${yrs}th Birthday`,
        date: new Date(dob.getFullYear() + yrs, dob.getMonth(), dob.getDate()),
      }))
      .filter((m) => m.date >= now)
      .slice(0, 4);

    return {
      dob,
      ...diff,
      isBirthdayToday,
      nextBday,
      nextBdayWeekday: nextBday.toLocaleDateString(undefined, {weekday: 'long'}),
      cdDays,
      cdHours,
      cdMins,
      cdSecs,
      liveElapsedSec,
      zodiac: getWesternZodiac(dob.getMonth() + 1, dob.getDate()),
      chineseZodiac: getChineseZodiac(dob.getFullYear()),
      birthstone: BIRTHSTONES[dob.getMonth()],
      bornWeekday: dob.toLocaleDateString(undefined, {weekday: 'long'}),
      tenThousandthDay,
      milestones,
    };
  }, [birthIso, asOfIso, now]);

  const dateDiffData = useMemo(() => {
    const a = parseIsoLocal(diffStartIso);
    const b = parseIsoLocal(diffEndIso);
    if (!a || !b) return null;
    return computeCalendarDiff(a, b);
  }, [diffStartIso, diffEndIso]);

  const handleSave = () => {
    const label = saveName.trim();
    if (!label || !birthIso) {
      onNotify('Enter a name to bookmark this birthday.', 'error');
      return;
    }
    onSaveBirthday({id: `${Date.now()}`, name: label, date: birthIso});
    setSaveName('');
    onNotify(`Saved ${label}'s birthday`, 'gold');
  };

  const inputClass =
    'w-full min-h-[46px] rounded-xl border border-white/10 bg-[#0B0B0A] px-3.5 text-sm text-[#F5F2EA] focus:border-[#D4AF37] focus:outline-none';

  return (
    <div className="space-y-6 animate-panel">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#F5F2EA] sm:text-3xl">
          Age Calculator
        </h1>
        <p className="mt-1 text-sm text-[#9E988C]">
          Calculate exact age, live birthday countdowns, milestones, and date differences.
        </p>
      </div>

      {/* Tabs */}
      <div className="inline-flex w-full sm:w-auto gap-1 rounded-2xl border border-white/[0.08] bg-[#121211] p-1.5">
        <button
          type="button"
          onClick={() => setTab('age')}
          className={`min-h-[40px] flex-1 sm:flex-none rounded-xl px-5 text-xs font-semibold transition-colors ${
            tab === 'age' ? 'bg-[#D4AF37] text-[#080808]' : 'text-[#CFC9BC] hover:text-[#F5F2EA]'
          }`}
        >
          Exact Age
        </button>
        <button
          type="button"
          onClick={() => setTab('diff')}
          className={`min-h-[40px] flex-1 sm:flex-none rounded-xl px-5 text-xs font-semibold transition-colors ${
            tab === 'diff' ? 'bg-[#D4AF37] text-[#080808]' : 'text-[#CFC9BC] hover:text-[#F5F2EA]'
          }`}
        >
          Date Difference
        </button>
      </div>

      {tab === 'age' ? (
        <div className="space-y-5">
          {/* Date Inputs */}
          <div className="rounded-3xl border border-white/[0.08] bg-[#121211] p-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="dob-input" className="mb-1.5 block text-xs font-medium text-[#9E988C]">
                  Date of Birth
                </label>
                <input
                  id="dob-input"
                  type="date"
                  value={birthIso}
                  max={asOfIso}
                  onChange={(e) => setBirthIso(e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="asof-input" className="text-xs font-medium text-[#9E988C]">
                    Calculate Age On
                  </label>
                  <button
                    type="button"
                    onClick={() => setAsOfIso(getTodayIso())}
                    className="text-[11px] font-medium text-[#D4AF37] hover:text-[#E5C558]"
                  >
                    Reset to Today
                  </button>
                </div>
                <input
                  id="asof-input"
                  type="date"
                  value={asOfIso}
                  onChange={(e) => setAsOfIso(e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </div>
            </div>
          </div>

          {!ageData ? (
            <div className="rounded-3xl border border-white/[0.08] bg-[#121211] p-6 text-center text-sm text-[#9E988C]">
              Choose a date of birth on or before the target date.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Primary Result */}
              <div className="lg:col-span-7 rounded-3xl border border-[#D4AF37]/25 bg-[#121211] p-6">
                <p className="text-xs font-medium text-[#D4AF37]">
                  Exact Age · Born on a {ageData.bornWeekday}
                </p>

                <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-2xl bg-[#0B0B0A] py-4 px-2">
                    <p className="font-mono text-3xl font-semibold text-[#D4AF37] tabular-nums sm:text-4xl">
                      {ageData.years}
                    </p>
                    <p className="mt-1 text-xs text-[#9E988C]">Years</p>
                  </div>
                  <div className="rounded-2xl bg-[#0B0B0A] py-4 px-2">
                    <p className="font-mono text-3xl font-semibold text-[#F5F2EA] tabular-nums sm:text-4xl">
                      {ageData.months}
                    </p>
                    <p className="mt-1 text-xs text-[#9E988C]">Months</p>
                  </div>
                  <div className="rounded-2xl bg-[#0B0B0A] py-4 px-2">
                    <p className="font-mono text-3xl font-semibold text-[#F5F2EA] tabular-nums sm:text-4xl">
                      {ageData.days}
                    </p>
                    <p className="mt-1 text-xs text-[#9E988C]">Days</p>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-white/[0.06] pt-5 sm:grid-cols-3 text-sm">
                  <div>
                    <p className="text-xs text-[#9E988C]">Total Months</p>
                    <p className="mt-0.5 font-mono font-semibold text-[#F5F2EA] tabular-nums">
                      {ageData.totalMonths.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#9E988C]">Total Weeks</p>
                    <p className="mt-0.5 font-mono font-semibold text-[#F5F2EA] tabular-nums">
                      {ageData.totalWeeks.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#9E988C]">Total Days</p>
                    <p className="mt-0.5 font-mono font-semibold text-[#F5F2EA] tabular-nums">
                      {ageData.totalDays.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#9E988C]">Total Hours</p>
                    <p className="mt-0.5 font-mono font-semibold text-[#F5F2EA] tabular-nums">
                      {(ageData.totalDays * 24).toLocaleString()}
                    </p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-xs text-[#9E988C]">Live Seconds Lived</p>
                    <p className="mt-0.5 font-mono font-semibold text-[#D4AF37] tabular-nums">
                      {ageData.liveElapsedSec.toLocaleString()} s
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/[0.06] pt-4 text-xs text-[#CFC9BC]">
                  <span>{ageData.zodiac}</span>
                  <span aria-hidden="true" className="text-[#9E988C]">·</span>
                  <span>Year of the {ageData.chineseZodiac}</span>
                  <span aria-hidden="true" className="text-[#9E988C]">·</span>
                  <span>Birthstone: {ageData.birthstone}</span>
                </div>
              </div>

              {/* Next Birthday & Milestones */}
              <div className="lg:col-span-5 space-y-5">
                <div className="rounded-3xl border border-white/[0.08] bg-[#121211] p-5">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#D4AF37]">
                    <CalendarDays className="h-4 w-4" />
                    Next Birthday
                  </div>
                  {ageData.isBirthdayToday ? (
                    <p className="mt-3 font-display text-2xl font-semibold text-[#F5F2EA]">
                      Happy Birthday today!
                    </p>
                  ) : (
                    <>
                      <p className="mt-3 font-mono text-2xl font-semibold text-[#F5F2EA] tabular-nums">
                        {ageData.cdDays}d {ageData.cdHours}h {ageData.cdMins}m {ageData.cdSecs}s
                      </p>
                      <p className="mt-1 text-xs text-[#9E988C]">
                        Falls on {ageData.nextBdayWeekday},{' '}
                        {ageData.nextBday.toLocaleDateString(undefined, {
                          month: 'long',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </p>
                    </>
                  )}
                </div>

                <div className="rounded-3xl border border-white/[0.08] bg-[#121211] p-5">
                  <h2 className="text-sm font-semibold text-[#F5F2EA]">Upcoming Milestones</h2>
                  <div className="mt-3 divide-y divide-white/[0.06] text-xs">
                    {ageData.tenThousandthDay >= now && (
                      <div className="flex items-center justify-between py-2">
                        <span className="text-[#CFC9BC]">10,000th Day</span>
                        <span className="font-mono text-[#D4AF37] tabular-nums">
                          {ageData.tenThousandthDay.toLocaleDateString()}
                        </span>
                      </div>
                    )}
                    {ageData.milestones.map((m) => (
                      <div key={m.label} className="flex items-center justify-between py-2">
                        <span className="text-[#CFC9BC]">{m.label}</span>
                        <span className="font-mono text-[#F5F2EA] tabular-nums">
                          {m.date.toLocaleDateString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Save Birthday */}
          <div className="rounded-3xl border border-white/[0.08] bg-[#121211] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
                placeholder="Save current date under a name (e.g., Mom, David)"
                className={`${inputClass} flex-1`}
              />
              <button
                type="button"
                onClick={handleSave}
                className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-5 text-xs font-semibold text-[#080808] hover:bg-[#E5C558] transition whitespace-nowrap shrink-0"
              >
                <BookmarkPlus className="h-4 w-4" />
                Save Date
              </button>
            </div>

            {savedBirthdays.length > 0 && (
              <div className="divide-y divide-white/[0.06] pt-1">
                {savedBirthdays.map((b) => (
                  <div key={b.id} className="flex items-center justify-between gap-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => setBirthIso(b.date)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="text-sm font-medium text-[#F5F2EA] hover:text-[#D4AF37] transition-colors">
                        {b.name}
                      </p>
                      <p className="text-xs font-mono text-[#9E988C] tabular-nums">{b.date}</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteBirthday(b.id)}
                      aria-label={`Delete ${b.name}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#9E988C] hover:bg-red-500/10 hover:text-red-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="rounded-3xl border border-white/[0.08] bg-[#121211] p-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="diff-start" className="mb-1.5 block text-xs font-medium text-[#9E988C]">
                  Start Date
                </label>
                <input
                  id="diff-start"
                  type="date"
                  value={diffStartIso}
                  onChange={(e) => setDiffStartIso(e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label htmlFor="diff-end" className="mb-1.5 block text-xs font-medium text-[#9E988C]">
                  End Date
                </label>
                <input
                  id="diff-end"
                  type="date"
                  value={diffEndIso}
                  onChange={(e) => setDiffEndIso(e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </div>
            </div>
          </div>

          {dateDiffData && (
            <div className="rounded-3xl border border-[#D4AF37]/25 bg-[#121211] p-6">
              <p className="text-xs font-medium text-[#D4AF37]">
                {dateDiffData.inverted ? 'Duration between dates (End before Start)' : 'Total Span'}
              </p>
              <p className="mt-2 font-display text-3xl font-semibold text-[#F5F2EA]">
                {dateDiffData.years}y {dateDiffData.months}m {dateDiffData.days}d
              </p>
              <div className="mt-5 grid grid-cols-2 gap-4 border-t border-white/[0.06] pt-4 sm:grid-cols-4">
                <div>
                  <p className="text-xs text-[#9E988C]">Calendar Days</p>
                  <p className="mt-0.5 font-mono text-lg font-semibold text-[#D4AF37] tabular-nums">
                    {dateDiffData.totalDays.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#9E988C]">Weeks</p>
                  <p className="mt-0.5 font-mono text-lg font-semibold text-[#F5F2EA] tabular-nums">
                    {dateDiffData.totalWeeks.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#9E988C]">Weekdays</p>
                  <p className="mt-0.5 font-mono text-lg font-semibold text-[#F5F2EA] tabular-nums">
                    {dateDiffData.weekdays.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#9E988C]">Weekend Days</p>
                  <p className="mt-0.5 font-mono text-lg font-semibold text-[#F5F2EA] tabular-nums">
                    {dateDiffData.weekends.toLocaleString()}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
