import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  DIRECTIONS,
  EMOTIONS,
  FIELD_LIMITS,
  getNowTime,
  getTodayIso,
  isValidHttpsUrl,
  POPULAR_PAIRS,
  SESSIONS,
  TRADE_STATUSES,
  type EmotionType,
  type Playbook,
  type Trade,
  type TradeDirection,
  type TradeStatus,
  type TradingAccount,
  type TradingSession,
} from '../types/journal';
import type { TradeInput } from '../services/journalService';
import { autoCalcRr } from '../utils/analytics';

interface TradeModalProps {
  open: boolean;
  accounts: TradingAccount[];
  playbooks: Playbook[];
  defaultAccountId: string;
  editingTrade?: Trade | null;
  saving: boolean;
  onClose: () => void;
  onSave: (input: TradeInput, tradeId?: string) => Promise<void>;
}

export function TradeModal({
  open,
  accounts,
  playbooks,
  defaultAccountId,
  editingTrade,
  saving,
  onClose,
  onSave,
}: TradeModalProps) {
  const [accountId, setAccountId] = useState(defaultAccountId);
  const [pair, setPair] = useState('XAUUSD');
  const [direction, setDirection] = useState<TradeDirection>('BUY');
  const [session, setSession] = useState<TradingSession>('New York');
  const [tradeDate, setTradeDate] = useState(getTodayIso());
  const [tradeTime, setTradeTime] = useState(getNowTime());
  const [lotSize, setLotSize] = useState('0.1');
  const [entryPrice, setEntryPrice] = useState('');
  const [stopLoss, setStopLoss] = useState('');
  const [takeProfit, setTakeProfit] = useState('');
  const [exitPrice, setExitPrice] = useState('');
  const [commission, setCommission] = useState('0');
  const [pnl, setPnl] = useState('');
  const [rr, setRr] = useState('');
  const [status, setStatus] = useState<TradeStatus>('Profit');
  const [playbookId, setPlaybookId] = useState('');
  const [emotion, setEmotion] = useState<EmotionType>('Disiplin');
  const [followedPlan, setFollowedPlan] = useState(true);
  const [screenshotUrl, setScreenshotUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingTrade) {
      setAccountId(editingTrade.accountId);
      setPair(editingTrade.pair);
      setDirection(editingTrade.direction);
      setSession(editingTrade.session);
      setTradeDate(editingTrade.tradeDate);
      setTradeTime(editingTrade.tradeTime);
      setLotSize(String(editingTrade.lotSize));
      setEntryPrice(editingTrade.entryPrice ? String(editingTrade.entryPrice) : '');
      setStopLoss(editingTrade.stopLoss ? String(editingTrade.stopLoss) : '');
      setTakeProfit(editingTrade.takeProfit ? String(editingTrade.takeProfit) : '');
      setExitPrice(editingTrade.exitPrice ? String(editingTrade.exitPrice) : '');
      setCommission(String(editingTrade.commission));
      setPnl(String(editingTrade.pnl));
      setRr(editingTrade.rr ? String(editingTrade.rr) : '');
      setStatus(editingTrade.status);
      setPlaybookId(editingTrade.playbookId);
      setEmotion(editingTrade.emotion);
      setFollowedPlan(editingTrade.followedPlan);
      setScreenshotUrl(editingTrade.screenshotUrl);
      setNotes(editingTrade.notes);
    } else {
      setAccountId(defaultAccountId || accounts[0]?.id || '');
      setPair('XAUUSD');
      setDirection('BUY');
      setSession('New York');
      setTradeDate(getTodayIso());
      setTradeTime(getNowTime());
      setLotSize('0.1');
      setEntryPrice('');
      setStopLoss('');
      setTakeProfit('');
      setExitPrice('');
      setCommission('0');
      setPnl('');
      setRr('');
      setStatus('Profit');
      setPlaybookId(playbooks[0]?.id || '');
      setEmotion('Disiplin');
      setFollowedPlan(true);
      setScreenshotUrl('');
      setNotes('');
    }
  }, [open, editingTrade, defaultAccountId, accounts, playbooks]);

  if (!open) return null;

  const handleAutoRr = () => {
    const e = Number(entryPrice);
    const sl = Number(stopLoss);
    const target = Number(exitPrice) || Number(takeProfit);
    const computed = autoCalcRr(direction, e, sl, target);
    if (computed !== 0) {
      setRr(String(computed));
    }
  };

  const handleSubmit = async (ev: FormEvent) => {
    ev.preventDefault();
    setError(null);

    if (!accountId) {
      setError('Silakan pilih atau buat akun trading terlebih dahulu.');
      return;
    }
    if (!pair.trim()) {
      setError('Nama pair/instrumen wajib diisi.');
      return;
    }
    if (!isValidHttpsUrl(screenshotUrl)) {
      setError('URL screenshot harus diawali https:// (maksimal 500 karakter).');
      return;
    }

    const pnlNum = Number(pnl || 0);
    const autoRr =
      rr !== ''
        ? Number(rr)
        : autoCalcRr(direction, Number(entryPrice || 0), Number(stopLoss || 0), Number(exitPrice || takeProfit || 0));

    const selectedPlaybook = playbooks.find((p) => p.id === playbookId);

    const input: TradeInput = {
      accountId,
      pair: pair.trim().toUpperCase().slice(0, FIELD_LIMITS.pairMax),
      direction,
      session,
      tradeDate,
      tradeTime: tradeTime.slice(0, FIELD_LIMITS.tradeTimeMax),
      lotSize: Number(lotSize || 0),
      entryPrice: Number(entryPrice || 0),
      stopLoss: Number(stopLoss || 0),
      takeProfit: Number(takeProfit || 0),
      exitPrice: Number(exitPrice || 0),
      commission: Number(commission || 0),
      pnl: Number.isFinite(pnlNum) ? pnlNum : 0,
      rr: Number.isFinite(autoRr) ? autoRr : 0,
      status,
      playbookId: selectedPlaybook?.id || '',
      playbookName: selectedPlaybook?.name || '',
      emotion,
      followedPlan,
      screenshotUrl: screenshotUrl.trim(),
      notes: notes.slice(0, FIELD_LIMITS.tradeNotesMax),
    };

    try {
      await onSave(input, editingTrade?.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan transaksi.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="trade-modal-title"
    >
      <div className="my-auto w-full max-w-2xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
          <h2
            id="trade-modal-title"
            className="font-display text-lg font-semibold text-slate-900 dark:text-white"
          >
            {editingTrade ? 'Edit Transaksi' : 'Tambah Transaksi Baru'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100 transition-colors"
            aria-label="Tutup"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="overflow-y-auto px-6 py-5 space-y-5">
          {error && (
            <div className="rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-4 py-2.5 text-sm text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {/* Account & Core */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Akun Trading
              </span>
              <select
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                required
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} ({acc.currency})
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Pair / Instrumen
              </span>
              <input
                type="text"
                list="popular-pairs-list"
                value={pair}
                onChange={(e) => setPair(e.target.value.toUpperCase())}
                maxLength={FIELD_LIMITS.pairMax}
                required
                placeholder="XAUUSD"
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm text-slate-900 dark:text-slate-100"
              />
              <datalist id="popular-pairs-list">
                {POPULAR_PAIRS.map((p) => (
                  <option key={p} value={p} />
                ))}
              </datalist>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Arah Posisi
              </span>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 dark:bg-slate-900 p-1">
                {DIRECTIONS.map((dir) => (
                  <button
                    key={dir}
                    type="button"
                    onClick={() => setDirection(dir)}
                    className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
                      direction === dir
                        ? dir === 'BUY'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-rose-600 text-white'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {dir === 'BUY' ? 'BUY / Long' : 'SELL / Short'}
                  </button>
                ))}
              </div>
            </label>
          </div>

          {/* Date, Time, Session, Lot */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Tanggal
              </span>
              <input
                type="date"
                value={tradeDate}
                onChange={(e) => setTradeDate(e.target.value)}
                required
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm text-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Jam (WIB)
              </span>
              <input
                type="time"
                value={tradeTime}
                onChange={(e) => setTradeTime(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm text-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Sesi Market
              </span>
              <select
                value={session}
                onChange={(e) => setSession(e.target.value as TradingSession)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              >
                {SESSIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Lot Size
              </span>
              <input
                type="number"
                step="any"
                min="0"
                value={lotSize}
                onChange={(e) => setLotSize(e.target.value)}
                required
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </label>
          </div>

          {/* Prices */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Entry Price
              </span>
              <input
                type="number"
                step="any"
                value={entryPrice}
                onChange={(e) => setEntryPrice(e.target.value)}
                placeholder="0.00"
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Stop Loss
              </span>
              <input
                type="number"
                step="any"
                value={stopLoss}
                onChange={(e) => setStopLoss(e.target.value)}
                placeholder="0.00"
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Take Profit
              </span>
              <input
                type="number"
                step="any"
                value={takeProfit}
                onChange={(e) => setTakeProfit(e.target.value)}
                placeholder="0.00"
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Exit Price
              </span>
              <input
                type="number"
                step="any"
                value={exitPrice}
                onChange={(e) => setExitPrice(e.target.value)}
                placeholder="0.00"
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </label>
          </div>

          {/* Outcome & RR */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Status
              </span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TradeStatus)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              >
                {TRADE_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Gross PnL
              </span>
              <input
                type="number"
                step="any"
                value={pnl}
                onChange={(e) => {
                  const val = e.target.value;
                  setPnl(val);
                  const n = Number(val);
                  if (Number.isFinite(n) && status !== 'Open') {
                    if (n > 0) setStatus('Profit');
                    else if (n < 0) setStatus('Loss');
                    else setStatus('BEP');
                  }
                }}
                placeholder="250 / -100"
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Komisi / Swap
              </span>
              <input
                type="number"
                step="any"
                value={commission}
                onChange={(e) => setCommission(e.target.value)}
                placeholder="-3.5"
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="block">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Realized RR
                </span>
                <button
                  type="button"
                  onClick={handleAutoRr}
                  className="text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Hitung
                </button>
              </div>
              <input
                type="number"
                step="any"
                value={rr}
                onChange={(e) => setRr(e.target.value)}
                placeholder="2.0"
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </label>
          </div>

          {/* Playbook & Psychology */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Playbook / Strategi
              </span>
              <select
                value={playbookId}
                onChange={(e) => setPlaybookId(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="">Tanpa Playbook</option>
                {playbooks.map((pb) => (
                  <option key={pb.id} value={pb.id}>
                    {pb.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Kondisi Psikologi
              </span>
              <select
                value={emotion}
                onChange={(e) => setEmotion(e.target.value as EmotionType)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              >
                {EMOTIONS.map((em) => (
                  <option key={em} value={em}>
                    {em}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex flex-col justify-end">
              <label className="flex h-[38px] items-center gap-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={followedPlan}
                  onChange={(e) => setFollowedPlan(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-400 accent-blue-600"
                />
                <span className="text-sm text-slate-700 dark:text-slate-200">
                  Sesuai trading plan
                </span>
              </label>
            </div>
          </div>

          {/* Screenshot & Notes */}
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              URL Screenshot Chart (opsional, TradingView / link https://)
            </span>
            <input
              type="url"
              value={screenshotUrl}
              onChange={(e) => setScreenshotUrl(e.target.value)}
              maxLength={FIELD_LIMITS.screenshotUrlMax}
              placeholder="https://www.tradingview.com/x/..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Catatan &amp; Evaluasi Trade
            </span>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={FIELD_LIMITS.tradeNotesMax}
              placeholder="Alasan entry, manajemen posisi, kesalahan atau hal yang perlu dipertahankan..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </label>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 dark:border-slate-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors disabled:opacity-60"
            >
              {saving ? 'Menyimpan...' : editingTrade ? 'Simpan Perubahan' : 'Simpan Transaksi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
