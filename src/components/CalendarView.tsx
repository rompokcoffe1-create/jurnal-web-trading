import { useMemo, useState, type FormEvent } from 'react';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  DAILY_MOODS,
  FIELD_LIMITS,
  formatMoney,
  formatMoneyCompact,
  MARKET_BIASES,
  type CurrencyCode,
  type DailyMood,
  type DailyNote,
  type MarketBias,
  type Trade,
} from '../types/journal';
import type { DailyNoteInput } from '../services/journalService';
import { getNetResult } from '../utils/analytics';

interface CalendarViewProps {
  currency: CurrencyCode;
  trades: Trade[];
  dailyNotes: DailyNote[];
  onSelectTrade: (trade: Trade) => void;
  onSaveDailyNote: (input: DailyNoteInput, existsAlready: boolean) => Promise<void>;
}

const DAY_HEADERS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

export function CalendarView({
  currency,
  trades,
  dailyNotes,
  onSelectTrade,
  onSaveDailyNote,
}: CalendarViewProps) {
  const [monthDate, setMonthDate] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Daily Note Draft
  const [bias, setBias] = useState<MarketBias>('Netral');
  const [mood, setMood] = useState<DailyMood>('Tenang');
  const [disciplineRating, setDisciplineRating] = useState(4);
  const [preMarketPlan, setPreMarketPlan] = useState('');
  const [postMarketReview, setPostMarketReview] = useState('');
  const [lessonLearned, setLessonLearned] = useState('');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const tradesByDate = useMemo(() => {
    const map = new Map<string, Trade[]>();
    for (const t of trades) {
      const list = map.get(t.tradeDate) || [];
      list.push(t);
      map.set(t.tradeDate, list);
    }
    return map;
  }, [trades]);

  const notesByDate = useMemo(() => {
    const map = new Map<string, DailyNote>();
    dailyNotes.forEach((n) => map.set(n.date, n));
    return map;
  }, [dailyNotes]);

  const calendarDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(monthDate), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(monthDate), { weekStartsOn: 1 });
    return eachDayOfInterval({ start, end });
  }, [monthDate]);

  const monthPrefix = format(monthDate, 'yyyy-MM');
  const monthlyNet = useMemo(() => {
    let sum = 0;
    let activeDays = new Set<string>();
    for (const t of trades) {
      if (t.tradeDate.startsWith(monthPrefix) && t.status !== 'Open') {
        sum += getNetResult(t);
        activeDays.add(t.tradeDate);
      }
    }
    return { sum, days: activeDays.size };
  }, [trades, monthPrefix]);

  const openDateDrawer = (iso: string) => {
    setSelectedDate(iso);
    setSaveMessage(null);
    const existing = notesByDate.get(iso);
    if (existing) {
      setBias(existing.bias);
      setMood(existing.mood);
      setDisciplineRating(existing.disciplineRating);
      setPreMarketPlan(existing.preMarketPlan);
      setPostMarketReview(existing.postMarketReview);
      setLessonLearned(existing.lessonLearned);
    } else {
      setBias('Netral');
      setMood('Tenang');
      setDisciplineRating(4);
      setPreMarketPlan('');
      setPostMarketReview('');
      setLessonLearned('');
    }
  };

  const handleSaveNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedDate) return;
    setSaving(true);
    setSaveMessage(null);
    try {
      await onSaveDailyNote(
        {
          date: selectedDate,
          bias,
          mood,
          disciplineRating,
          preMarketPlan,
          postMarketReview,
          lessonLearned,
        },
        notesByDate.has(selectedDate),
      );
      setSaveMessage('Catatan harian tersimpan.');
    } finally {
      setSaving(false);
    }
  };

  const selectedDayTrades = selectedDate ? tradesByDate.get(selectedDate) || [] : [];
  const selectedDayNet = selectedDayTrades
    .filter((t) => t.status !== 'Open')
    .reduce((acc, t) => acc + getNetResult(t), 0);

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-5 py-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMonthDate((d) => subMonths(d, 1))}
            className="rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Bulan sebelumnya"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <h2 className="font-display text-lg font-bold capitalize text-slate-900 dark:text-white min-w-[160px] text-center">
            {format(monthDate, 'MMMM yyyy', { locale: idLocale })}
          </h2>
          <button
            type="button"
            onClick={() => setMonthDate((d) => addMonths(d, 1))}
            className="rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Bulan berikutnya"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setMonthDate(new Date())}
            className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            Bulan Ini
          </button>
        </div>

        <div className="text-right">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Net Bulan Ini ({monthlyNet.days} hari aktif)
          </p>
          <p
            className={`font-mono text-lg font-bold tabular-nums ${
              monthlyNet.sum > 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : monthlyNet.sum < 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-slate-900 dark:text-white'
            }`}
          >
            {formatMoney(monthlyNet.sum, currency, true)}
          </p>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 sm:p-5 overflow-x-auto">
        <div className="min-w-[640px]">
          <div className="grid grid-cols-7 gap-2 pb-2 text-center text-xs font-medium text-slate-500 dark:text-slate-400">
            {DAY_HEADERS.map((h) => (
              <span key={h}>{h}</span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-2">
            {calendarDays.map((day) => {
              const iso = format(day, 'yyyy-MM-dd');
              const inMonth = isSameMonth(day, monthDate);
              const list = tradesByDate.get(iso) || [];
              const closed = list.filter((t) => t.status !== 'Open');
              const dayPnl = closed.reduce((acc, t) => acc + getNetResult(t), 0);
              const hasNote = notesByDate.has(iso);

              let cellBg =
                'border-slate-200/80 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-900/40';
              if (closed.length > 0) {
                if (dayPnl > 0) {
                  cellBg =
                    'border-emerald-300/80 dark:border-emerald-800/70 bg-emerald-50/80 dark:bg-emerald-950/35';
                } else if (dayPnl < 0) {
                  cellBg =
                    'border-rose-300/80 dark:border-rose-800/70 bg-rose-50/80 dark:bg-rose-950/35';
                } else {
                  cellBg =
                    'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/60';
                }
              }

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => openDateDrawer(iso)}
                  className={`min-h-[86px] rounded-lg border p-2.5 text-left transition-colors hover:border-blue-500 dark:hover:border-blue-400 flex flex-col justify-between ${cellBg} ${
                    inMonth ? 'opacity-100' : 'opacity-40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-medium tabular-nums text-slate-600 dark:text-slate-300">
                      {format(day, 'd')}
                    </span>
                    {hasNote && (
                      <span className="text-[10px] font-medium text-blue-600 dark:text-blue-400">
                        Catatan
                      </span>
                    )}
                  </div>

                  {closed.length > 0 ? (
                    <div className="mt-1">
                      <p
                        className={`font-mono text-xs sm:text-sm font-bold tabular-nums ${
                          dayPnl > 0
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : dayPnl < 0
                              ? 'text-rose-700 dark:text-rose-400'
                              : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {formatMoneyCompact(dayPnl, currency)}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {closed.length} trade
                      </p>
                    </div>
                  ) : list.length > 0 ? (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {list.length} open
                    </p>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Selected Date Drawer */}
      {selectedDate && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs">
          <div className="h-full w-full max-w-lg overflow-y-auto border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Jurnal {selectedDate}
                </h3>
                <p
                  className={`font-mono text-xs font-medium tabular-nums ${
                    selectedDayNet > 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : selectedDayNet < 0
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {selectedDayTrades.length} transaksi · {formatMoney(selectedDayNet, currency, true)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDate(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Tutup panel harian"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 p-6 space-y-6">
              {/* Trades on this day */}
              <div>
                <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Transaksi Tanggal Ini
                </h4>
                {selectedDayTrades.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    Tidak ada eksekusi posisi pada tanggal ini.
                  </p>
                ) : (
                  <div className="mt-2 divide-y divide-slate-200 dark:divide-slate-800 rounded-lg border border-slate-200 dark:border-slate-800">
                    {selectedDayTrades.map((t) => {
                      const net = getNetResult(t);
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => onSelectTrade(t)}
                          className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                        >
                          <div>
                            <p className="font-mono text-sm font-semibold text-slate-900 dark:text-white">
                              {t.pair} · {t.direction}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {t.tradeTime} · {t.session} · {t.emotion}
                            </p>
                          </div>
                          <span
                            className={`font-mono text-sm font-semibold tabular-nums ${
                              net > 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : net < 0
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {formatMoney(net, currency, true)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Daily Reflection Form */}
              <form
                onSubmit={(e) => void handleSaveNote(e)}
                className="space-y-4 border-t border-slate-200 dark:border-slate-800 pt-5"
              >
                <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Catatan &amp; Refleksi Harian
                </h4>

                <div className="grid grid-cols-3 gap-3">
                  <label className="block">
                    <span className="text-xs text-slate-500 dark:text-slate-400">Bias Market</span>
                    <select
                      value={bias}
                      onChange={(e) => setBias(e.target.value as MarketBias)}
                      className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                    >
                      {MARKET_BIASES.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="text-xs text-slate-500 dark:text-slate-400">Mood</span>
                    <select
                      value={mood}
                      onChange={(e) => setMood(e.target.value as DailyMood)}
                      className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                    >
                      {DAILY_MOODS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="text-xs text-slate-500 dark:text-slate-400">Disiplin (1-5)</span>
                    <select
                      value={disciplineRating}
                      onChange={(e) => setDisciplineRating(Number(e.target.value))}
                      className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 font-mono text-xs text-slate-900 dark:text-slate-100"
                    >
                      {[1, 2, 3, 4, 5].map((r) => (
                        <option key={r} value={r}>
                          {r} / 5
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="block">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Rencana Pre-Market
                  </span>
                  <textarea
                    rows={2}
                    maxLength={FIELD_LIMITS.dailyNoteFieldMax}
                    value={preMarketPlan}
                    onChange={(e) => setPreMarketPlan(e.target.value)}
                    placeholder="Area kunci, berita berdampak tinggi, dan skenario hari ini..."
                    className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                  />
                </label>

                <label className="block">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Evaluasi Post-Market
                  </span>
                  <textarea
                    rows={2}
                    maxLength={FIELD_LIMITS.dailyNoteFieldMax}
                    value={postMarketReview}
                    onChange={(e) => setPostMarketReview(e.target.value)}
                    placeholder="Bagaimana eksekusi hari ini dibandingkan rencana?"
                    className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                  />
                </label>

                <label className="block">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Pelajaran Utama
                  </span>
                  <textarea
                    rows={2}
                    maxLength={FIELD_LIMITS.dailyNoteFieldMax}
                    value={lessonLearned}
                    onChange={(e) => setLessonLearned(e.target.value)}
                    placeholder="Satu hal konkret untuk diperbaiki besok..."
                    className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                  />
                </label>

                {saveMessage && (
                  <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    {saveMessage}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors disabled:opacity-60"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Catatan Harian'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
