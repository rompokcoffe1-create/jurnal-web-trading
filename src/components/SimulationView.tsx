import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RefreshCw } from 'lucide-react';
import { CURRENCIES, formatMoney, type CurrencyCode } from '../types/journal';

interface SimulationViewProps {
  defaultBalance?: number;
  defaultRiskPct?: number;
  defaultCurrency?: CurrencyCode;
  embedded?: boolean;
}

interface SimPreset {
  label: string;
  winRate: number;
  rr: number;
  riskPct: number;
  trades: number;
}

const PRESETS: SimPreset[] = [
  { label: 'Prop Firm Konservatif', winRate: 52, rr: 2.0, riskPct: 0.5, trades: 100 },
  { label: 'Intraday RR 1:2', winRate: 48, rr: 2.0, riskPct: 1.0, trades: 100 },
  { label: 'SMC Sniper RR 1:3', winRate: 38, rr: 3.0, riskPct: 1.0, trades: 100 },
  { label: 'Scalping RR 1:1.5', winRate: 58, rr: 1.5, riskPct: 1.0, trades: 150 },
];

// Deterministic fast PRNG (Mulberry32) so simulations re-run cleanly on seed bump
function createRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface RunResult {
  curve: number[];
  finalBalance: number;
  maxDrawdownPct: number;
  maxLossStreak: number;
  maxWinStreak: number;
  breachedDd: boolean;
}

function runSingleSimulation(
  rng: () => number,
  initialBalance: number,
  winRatePct: number,
  rr: number,
  riskPct: number,
  numTrades: number,
  compounding: boolean,
  ddLimitPct: number,
): RunResult {
  let bal = initialBalance;
  let peak = initialBalance;
  let maxDd = 0;
  let curLoss = 0;
  let maxLoss = 0;
  let curWin = 0;
  let maxWin = 0;
  const fixedRisk = (initialBalance * riskPct) / 100;
  const curve: number[] = [initialBalance];

  for (let i = 0; i < numTrades; i++) {
    const riskAmt = compounding ? (bal * riskPct) / 100 : fixedRisk;
    const isWin = rng() * 100 < winRatePct;
    if (isWin) {
      bal += riskAmt * rr;
      curWin++;
      curLoss = 0;
      if (curWin > maxWin) maxWin = curWin;
    } else {
      bal = Math.max(0, bal - riskAmt);
      curLoss++;
      curWin = 0;
      if (curLoss > maxLoss) maxLoss = curLoss;
    }
    if (bal > peak) peak = bal;
    const dd = peak > 0 ? ((peak - bal) / peak) * 100 : 0;
    if (dd > maxDd) maxDd = dd;
    curve.push(Math.round(bal));
  }

  return {
    curve,
    finalBalance: bal,
    maxDrawdownPct: maxDd,
    maxLossStreak: maxLoss,
    maxWinStreak: maxWin,
    breachedDd: maxDd >= ddLimitPct,
  };
}

export function SimulationView({
  defaultBalance = 10000,
  defaultRiskPct = 1,
  defaultCurrency = 'USD',
  embedded = false,
}: SimulationViewProps) {
  const [currency, setCurrency] = useState<CurrencyCode>(defaultCurrency);
  const [balance, setBalance] = useState(String(defaultBalance || 10000));
  const [riskPct, setRiskPct] = useState(defaultRiskPct || 1);
  const [winRate, setWinRate] = useState(48);
  const [rr, setRr] = useState(2.0);
  const [numTrades, setNumTrades] = useState(100);
  const [compounding, setCompounding] = useState(true);
  const [ddLimitPct, setDdLimitPct] = useState(10);
  const [seed, setSeed] = useState(2026);

  const initialBalance = Math.max(100, Number(balance) || 10000);

  const simulation = useMemo(() => {
    const runsCount = 60;
    const rng = createRng(seed);
    const results: RunResult[] = [];

    for (let r = 0; r < runsCount; r++) {
      results.push(
        runSingleSimulation(
          rng,
          initialBalance,
          winRate,
          rr,
          riskPct,
          numTrades,
          compounding,
          ddLimitPct,
        ),
      );
    }

    results.sort((a, b) => a.finalBalance - b.finalBalance);
    const worst = results[0];
    const p25 = results[Math.floor(runsCount * 0.25)];
    const median = results[Math.floor(runsCount * 0.5)];
    const p75 = results[Math.floor(runsCount * 0.75)];
    const best = results[runsCount - 1];

    const profitableCount = results.filter((r) => r.finalBalance > initialBalance).length;
    const safeDdCount = results.filter((r) => !r.breachedDd).length;
    const avgMaxDd = results.reduce((acc, r) => acc + r.maxDrawdownPct, 0) / runsCount;
    const worstLossStreak = Math.max(...results.map((r) => r.maxLossStreak));
    const avgWinStreak = Math.round(
      results.reduce((acc, r) => acc + r.maxWinStreak, 0) / runsCount,
    );

    const pWin = winRate / 100;
    const expectancyR = pWin * rr - (1 - pWin) * 1;
    const breakevenWinRate = (1 / (1 + rr)) * 100;
    const profitFactor = (pWin * rr) / Math.max(0.0001, 1 - pWin);

    const chartData = Array.from({ length: numTrades + 1 }, (_, idx) => ({
      trade: idx,
      terbaik: best.curve[idx],
      p75: p75.curve[idx],
      median: median.curve[idx],
      p25: p25.curve[idx],
      terburuk: worst.curve[idx],
    }));

    return {
      chartData,
      bestFinal: best.finalBalance,
      medianFinal: median.finalBalance,
      worstFinal: worst.finalBalance,
      profitProb: (profitableCount / runsCount) * 100,
      passDdProb: (safeDdCount / runsCount) * 100,
      avgMaxDd,
      worstLossStreak,
      avgWinStreak,
      expectancyR,
      breakevenWinRate,
      profitFactor,
    };
  }, [initialBalance, winRate, rr, riskPct, numTrades, compounding, ddLimitPct, seed]);

  const ddFloorValue = initialBalance * (1 - ddLimitPct / 100);

  return (
    <div className="space-y-6">
      {!embedded && (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Simulasi Strategi &amp; Monte Carlo
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Uji ekspektasi profit, batas drawdown, dan variasi hasil dalam 60 skenario acak
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSeed((s) => s + 137)}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Acak Ulang Simulasi
          </button>
        </div>
      )}

      {/* Strategy Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mr-1">
          Preset Cepat:
        </span>
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => {
              setWinRate(p.winRate);
              setRr(p.rr);
              setRiskPct(p.riskPct);
              setNumTrades(p.trades);
              setSeed((s) => s + 29);
            }}
            className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-blue-500 dark:hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors whitespace-nowrap"
          >
            {p.label}
          </button>
        ))}
        {embedded && (
          <button
            type="button"
            onClick={() => setSeed((s) => s + 137)}
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Acak Ulang
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Parameters Panel */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-5">
          <div className="grid grid-cols-3 gap-2">
            <label className="col-span-2 block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Modal Awal
              </span>
              <input
                type="number"
                min="100"
                step="any"
                value={balance}
                onChange={(e) => setBalance(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Valuta
              </span>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-2 text-sm text-slate-900 dark:text-slate-100"
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-600 dark:text-slate-400">Win Rate</span>
              <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                {winRate}%
              </span>
            </div>
            <input
              type="range"
              min={20}
              max={85}
              step={1}
              value={winRate}
              onChange={(e) => setWinRate(Number(e.target.value))}
              className="mt-2 w-full accent-blue-600"
            />
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              Titik impas (BEP) pada RR 1:{rr} adalah {simulation.breakevenWinRate.toFixed(1)}%
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-600 dark:text-slate-400">
                Risk-to-Reward (RR)
              </span>
              <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                1 : {rr.toFixed(1)}
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={5}
              step={0.1}
              value={rr}
              onChange={(e) => setRr(Number(e.target.value))}
              className="mt-2 w-full accent-blue-600"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-600 dark:text-slate-400">
                Risiko per Trade
              </span>
              <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                {riskPct.toFixed(1)}%
              </span>
            </div>
            <input
              type="range"
              min={0.2}
              max={5}
              step={0.1}
              value={riskPct}
              onChange={(e) => setRiskPct(Number(e.target.value))}
              className="mt-2 w-full accent-blue-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-600 dark:text-slate-400">Jumlah Trade</span>
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                  {numTrades}
                </span>
              </div>
              <input
                type="range"
                min={20}
                max={250}
                step={10}
                value={numTrades}
                onChange={(e) => setNumTrades(Number(e.target.value))}
                className="mt-2 w-full accent-blue-600"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-600 dark:text-slate-400">Batas Max DD</span>
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                  {ddLimitPct}%
                </span>
              </div>
              <input
                type="range"
                min={4}
                max={30}
                step={1}
                value={ddLimitPct}
                onChange={(e) => setDdLimitPct(Number(e.target.value))}
                className="mt-2 w-full accent-blue-600"
              />
            </div>
          </div>

          {/* Sizing Mode */}
          <div>
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Mode Risiko
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 dark:bg-slate-900 p-1">
              <button
                type="button"
                onClick={() => setCompounding(true)}
                className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                  compounding
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Compounding
              </button>
              <button
                type="button"
                onClick={() => setCompounding(false)}
                className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                  !compounding
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Fixed Risk
              </button>
            </div>
          </div>
        </div>

        {/* Chart & KPIs */}
        <div className="lg:col-span-8 flex flex-col gap-5">
          {/* 4-column summary strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Saldo Median</p>
              <p
                className={`mt-1 font-mono text-lg font-bold tabular-nums ${
                  simulation.medianFinal >= initialBalance
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {formatMoney(simulation.medianFinal, currency)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Expectancy</p>
              <p
                className={`mt-1 font-mono text-lg font-bold tabular-nums ${
                  simulation.expectancyR >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {simulation.expectancyR >= 0 ? '+' : ''}
                {simulation.expectancyR.toFixed(2)}R
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Peluang Profit</p>
              <p className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                {simulation.profitProb.toFixed(0)}%
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Aman Max DD ({ddLimitPct}%)
              </p>
              <p
                className={`mt-1 font-mono text-lg font-bold tabular-nums ${
                  simulation.passDdProb >= 75
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : simulation.passDdProb >= 45
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {simulation.passDdProb.toFixed(0)}%
              </p>
            </div>
          </div>

          {/* Multi-Line Equity Paths Chart */}
          <div className="flex-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Proyeksi Kurva Ekuitas (60 Skenario Monte Carlo)
              </h3>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-3 bg-emerald-500" /> Terbaik
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-3 bg-blue-500" /> Median
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-3 bg-rose-500" /> Terburuk
                </span>
              </div>
            </div>

            <div className="mt-4 h-[270px] w-full flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={simulation.chartData} margin={{ top: 8, right: 10, left: 4, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" vertical={false} />
                  <XAxis
                    dataKey="trade"
                    tick={{ fill: '#94A3B8', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: '#94A3B8', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={68}
                    domain={['auto', 'auto']}
                    tickFormatter={(v: number) =>
                      v >= 1_000_000
                        ? `${(v / 1_000_000).toFixed(1)}jt`
                        : v >= 1000
                          ? `${(v / 1000).toFixed(1)}k`
                          : String(v)
                    }
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      border: '1px solid #334155',
                      borderRadius: '8px',
                      color: '#F8FAFC',
                      fontSize: '12px',
                    }}
                    labelFormatter={(lbl: unknown) => `Trade ke-${String(lbl)}`}
                    formatter={(val: unknown, name: unknown) => {
                      const labels: Record<string, string> = {
                        terbaik: 'Skenario Terbaik',
                        p75: 'Persentil 75%',
                        median: 'Median',
                        p25: 'Persentil 25%',
                        terburuk: 'Skenario Terburuk',
                      };
                      return [
                        formatMoney(Number(val), currency),
                        labels[String(name)] || String(name),
                      ];
                    }}
                  />
                  <ReferenceLine
                    y={initialBalance}
                    stroke="#64748B"
                    strokeDasharray="4 4"
                  />
                  <ReferenceLine
                    y={ddFloorValue}
                    stroke="#EF4444"
                    strokeOpacity={0.5}
                    strokeDasharray="2 4"
                  />
                  <Line type="monotone" dataKey="terbaik" stroke="#10B981" strokeWidth={1.75} dot={false} />
                  <Line type="monotone" dataKey="p75" stroke="#34D399" strokeOpacity={0.45} strokeWidth={1.2} dot={false} />
                  <Line type="monotone" dataKey="median" stroke="#3B82F6" strokeWidth={2.5} dot={false} />
                  <Line type="monotone" dataKey="p25" stroke="#F59E0B" strokeOpacity={0.45} strokeWidth={1.2} dot={false} />
                  <Line type="monotone" dataKey="terburuk" stroke="#EF4444" strokeWidth={1.75} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Bottom Variance Summary Row */}
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-slate-200 dark:border-slate-800 pt-4 text-xs">
              <div>
                <p className="text-slate-500 dark:text-slate-400">Profit Factor Teori</p>
                <p className="mt-0.5 font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                  {simulation.profitFactor.toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Rata-rata Max DD</p>
                <p className="mt-0.5 font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                  {simulation.avgMaxDd.toFixed(1)}%
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Streak Loss Terburuk</p>
                <p className="mt-0.5 font-mono font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                  {simulation.worstLossStreak} kali beruntun
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Hasil Terburuk / Terbaik</p>
                <p className="mt-0.5 font-mono font-semibold tabular-nums text-slate-900 dark:text-white truncate">
                  {formatMoney(simulation.worstFinal, currency)} / {formatMoney(simulation.bestFinal, currency)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
