import { useState } from 'react';
import { ExternalLink, Pencil, Trash2, X } from 'lucide-react';
import { formatMoney, type CurrencyCode, type Trade } from '../types/journal';
import { getNetResult } from '../utils/analytics';

interface TradeDetailDrawerProps {
  trade: Trade | null;
  currency: CurrencyCode;
  accountName: string;
  onClose: () => void;
  onEdit: (trade: Trade) => void;
  onDelete: (trade: Trade) => void;
}

export function TradeDetailDrawer({
  trade,
  currency,
  accountName,
  onClose,
  onEdit,
  onDelete,
}: TradeDetailDrawerProps) {
  const [imgError, setImgError] = useState(false);

  if (!trade) return null;

  const net = getNetResult(trade);
  const isPositive = net > 0;
  const isNegative = net < 0;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs">
      <div className="h-full w-full max-w-lg overflow-y-auto border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              {trade.pair}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {trade.direction} · {trade.tradeDate} {trade.tradeTime} · {trade.session}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100 transition-colors"
            aria-label="Tutup detail"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 p-6">
          {/* Result Summary */}
          <div className="border-b border-slate-200 dark:border-slate-800 pb-6">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Hasil Bersih (termasuk komisi/swap)
            </p>
            <div className="mt-1 flex items-baseline gap-3">
              <p
                className={`font-mono text-3xl font-bold tabular-nums ${
                  isPositive
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : isNegative
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-slate-900 dark:text-slate-100'
                }`}
              >
                {formatMoney(net, currency, true)}
              </p>
              <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                {trade.status} · {trade.rr >= 0 ? `${trade.rr}R` : `${trade.rr}R`}
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Akun: {accountName} · Lot: <span className="font-mono tabular-nums">{trade.lotSize}</span>
            </p>
          </div>

          {/* Price Matrix */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Entry Price</p>
              <p className="mt-0.5 font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                {trade.entryPrice || '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Exit Price</p>
              <p className="mt-0.5 font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                {trade.exitPrice || '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Stop Loss</p>
              <p className="mt-0.5 font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                {trade.stopLoss || '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Take Profit</p>
              <p className="mt-0.5 font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                {trade.takeProfit || '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Gross PnL</p>
              <p className="mt-0.5 font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                {formatMoney(trade.pnl, currency, true)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Komisi / Swap</p>
              <p className="mt-0.5 font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                {formatMoney(trade.commission, currency, true)}
              </p>
            </div>
          </div>

          {/* Setup & Discipline */}
          <div className="border-t border-slate-200 dark:border-slate-800 pt-5 space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Playbook / Setup</span>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                {trade.playbookName || 'Tanpa Playbook'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Kondisi Emosi</span>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                {trade.emotion}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 dark:text-slate-400">Kepatuhan Plan</span>
              <span
                className={`font-medium ${
                  trade.followedPlan
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {trade.followedPlan ? 'Sesuai Trading Plan' : 'Melanggar Plan'}
              </span>
            </div>
          </div>

          {/* Notes */}
          <div className="border-t border-slate-200 dark:border-slate-800 pt-5">
            <h3 className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Catatan Evaluasi
            </h3>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {trade.notes || 'Belum ada catatan untuk transaksi ini.'}
            </p>
          </div>

          {/* Screenshot Link / Preview */}
          {trade.screenshotUrl && (
            <div className="border-t border-slate-200 dark:border-slate-800 pt-5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Lampiran Chart
                </h3>
                <a
                  href={trade.screenshotUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Buka Tautan
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
              {!imgError && (
                <div className="mt-3 overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950">
                  <img
                    src={trade.screenshotUrl}
                    alt={`Screenshot chart ${trade.pair}`}
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="max-h-72 w-full object-contain"
                  />
                </div>
              )}
              {imgError && (
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Pratinjau gambar langsung tidak tersedia untuk tautan ini. Gunakan tombol &ldquo;Buka Tautan&rdquo; di atas.
                </p>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800 px-6 py-4">
          <button
            type="button"
            onClick={() => onDelete(trade)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 dark:border-rose-800/70 px-3.5 py-2 text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
          >
            <Trash2 className="h-4 w-4" />
            Hapus
          </button>
          <button
            type="button"
            onClick={() => onEdit(trade)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
          >
            <Pencil className="h-4 w-4" />
            Edit Transaksi
          </button>
        </div>
      </div>
    </div>
  );
}
