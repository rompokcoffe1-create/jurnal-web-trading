import { useState } from 'react';
import { formatMoney, PIP_PRESETS, type CurrencyCode } from '../types/journal';

interface CalculatorViewProps {
  defaultBalance: number;
  defaultRiskPct: number;
  currency: CurrencyCode;
}

export function CalculatorView({
  defaultBalance,
  defaultRiskPct,
  currency,
}: CalculatorViewProps) {
  // Position Size Calculator
  const [balance, setBalance] = useState(String(defaultBalance || 10000));
  const [riskPct, setRiskPct] = useState(String(defaultRiskPct || 1));
  const [stopLossPips, setStopLossPips] = useState('25');
  const [presetIdx, setPresetIdx] = useState(1); // XAUUSD
  const [customPipValue, setCustomPipValue] = useState('10');
  const [useCustom, setUseCustom] = useState(false);
  const [targetRr, setTargetRr] = useState('2.5');

  // Compounding Calculator
  const [compStart, setCompStart] = useState(String(defaultBalance || 10000));
  const [compMonthlyPct, setCompMonthlyPct] = useState('5');
  const [compMonths, setCompMonths] = useState('12');

  const activePreset = PIP_PRESETS[presetIdx];
  const pipValuePerLot = useCustom
    ? Math.max(0.01, Number(customPipValue) || 10)
    : activePreset.pipValuePerLot;

  const balNum = Math.max(0, Number(balance) || 0);
  const riskPctNum = Math.max(0, Number(riskPct) || 0);
  const slNum = Math.max(0.1, Number(stopLossPips) || 0);
  const rrNum = Math.max(0, Number(targetRr) || 0);

  const riskAmount = (balNum * riskPctNum) / 100;
  const lotSize = slNum > 0 && pipValuePerLot > 0 ? riskAmount / (slNum * pipValuePerLot) : 0;
  const rewardAmount = riskAmount * rrNum;

  // Compounding projection rows
  const compStartNum = Math.max(0, Number(compStart) || 0);
  const compRate = (Number(compMonthlyPct) || 0) / 100;
  const compCount = Math.min(36, Math.max(1, Math.round(Number(compMonths) || 12)));

  const projection = Array.from({ length: compCount }, (_, idx) => {
    const month = idx + 1;
    const endBal = compStartNum * Math.pow(1 + compRate, month);
    const startBal = compStartNum * Math.pow(1 + compRate, month - 1);
    return { month, startBal, gain: endBal - startBal, endBal };
  });

  const finalComp = projection[projection.length - 1]?.endBal ?? compStartNum;

  return (
    <div className="space-y-6">
      {/* Position Size Calculator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Kalkulator Ukuran Lot &amp; Risiko
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Hitung ukuran posisi presisi sebelum membuka transaksi agar risiko selalu terkendali
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Saldo Akun ({currency})
              </span>
              <input
                type="number"
                step="any"
                min="0"
                value={balance}
                onChange={(e) => setBalance(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Risiko per Trade (%)
              </span>
              <input
                type="number"
                step="0.1"
                min="0.05"
                max="100"
                value={riskPct}
                onChange={(e) => setRiskPct(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="block sm:col-span-2">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Instrumen / Nilai Pip
              </span>
              <select
                value={useCustom ? 'custom' : String(presetIdx)}
                onChange={(e) => {
                  if (e.target.value === 'custom') {
                    setUseCustom(true);
                  } else {
                    setUseCustom(false);
                    setPresetIdx(Number(e.target.value));
                  }
                }}
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              >
                {PIP_PRESETS.map((p, i) => (
                  <option key={p.symbol} value={String(i)}>
                    {p.label} — ${p.pipValuePerLot}/{p.unit}/lot
                  </option>
                ))}
                <option value="custom">Kustom Nilai Pip</option>
              </select>
            </label>

            {useCustom && (
              <label className="block sm:col-span-2">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Nilai per Pip per 1.00 Lot
                </span>
                <input
                  type="number"
                  step="any"
                  min="0.01"
                  value={customPipValue}
                  onChange={(e) => setCustomPipValue(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100"
                />
              </label>
            )}

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Jarak Stop Loss ({useCustom ? 'pips' : activePreset.unit})
              </span>
              <input
                type="number"
                step="any"
                min="0.1"
                value={stopLossPips}
                onChange={(e) => setStopLossPips(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Target Risk-to-Reward (R)
              </span>
              <input
                type="number"
                step="0.1"
                min="0.1"
                value={targetRr}
                onChange={(e) => setTargetRr(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </label>
          </div>
        </div>

        {/* Result Panel */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Rekomendasi Ukuran Lot
            </p>
            <p className="mt-2 font-mono text-5xl font-bold tabular-nums text-blue-600 dark:text-blue-400">
              {lotSize.toFixed(2)}
              <span className="ml-2 font-sans text-lg font-medium text-slate-500 dark:text-slate-400">
                Lot
              </span>
            </p>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Berdasarkan nilai {pipValuePerLot} per {useCustom ? 'pip' : activePreset.unit} untuk 1.00 lot
            </p>
          </div>

          <div className="mt-8 space-y-3 border-t border-slate-200 dark:border-slate-800 pt-5 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-400">Risiko Maksimal</span>
              <span className="font-mono font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                {formatMoney(-riskAmount, currency, true)} ({riskPctNum}%)
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-400">Potensi Profit ({rrNum}R)</span>
              <span className="font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                {formatMoney(rewardAmount, currency, true)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-400">Estimasi Saldo jika TP</span>
              <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                {formatMoney(balNum + rewardAmount, currency)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-400">Estimasi Saldo jika SL</span>
              <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                {formatMoney(Math.max(0, balNum - riskAmount), currency)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Compounding Projection */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Simulasi Pertumbuhan Majemuk (Compounding)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Proyeksi konsistensi target profit bulanan dalam jangka menengah
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Estimasi Saldo Bulan ke-{compCount}
            </p>
            <p className="font-mono text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {formatMoney(finalComp, currency)}
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Modal Awal ({currency})
            </span>
            <input
              type="number"
              min="0"
              value={compStart}
              onChange={(e) => setCompStart(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Target Profit / Bulan (%)
            </span>
            <input
              type="number"
              step="0.5"
              value={compMonthlyPct}
              onChange={(e) => setCompMonthlyPct(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Durasi (Bulan, maks 36)
            </span>
            <input
              type="number"
              min="1"
              max="36"
              value={compMonths}
              onChange={(e) => setCompMonths(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100"
            />
          </label>
        </div>

        <div className="mt-6 max-h-[280px] overflow-y-auto overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-white dark:bg-[#111827] border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
              <tr>
                <th className="py-2 pr-4">Bulan</th>
                <th className="py-2 px-4 text-right">Saldo Awal</th>
                <th className="py-2 px-4 text-right">Estimasi Profit</th>
                <th className="py-2 pl-4 text-right">Saldo Akhir</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800/60">
              {projection.map((row) => (
                <tr key={row.month}>
                  <td className="py-2.5 pr-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    Bulan {row.month}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                    {formatMoney(row.startBal, currency)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                    {formatMoney(row.gain, currency, true)}
                  </td>
                  <td className="py-2.5 pl-4 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                    {formatMoney(row.endBal, currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
