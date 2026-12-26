import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Plus, Sparkles } from 'lucide-react';
import {
  ACCOUNT_TYPE_LABELS,
  formatMoney,
  getTodayIso,
  type Trade,
  type TradingAccount,
} from '../types/journal';
import {
  buildEquityCurve,
  computeSummary,
  getNetResult,
  groupTradesBy,
  sortTradesNewestFirst,
} from '../utils/analytics';

interface DashboardViewProps {
  account: TradingAccount;
  trades: Trade[];
  onAddTrade: () => void;
  onEditAccount: (account: TradingAccount) => void;
  onSelectTrade: (trade: Trade) => void;
  onGoToTrades: () => void;
  onSeedSample: () => Promise<void>;
  seeding: boolean;
}

export function DashboardView({
  account,
  trades,
  onAddTrade,
  onEditAccount,
  onSelectTrade,
  onGoToTrades,
  onSeedSample,
  seeding,
}: DashboardViewProps) {
  const todayIso = getTodayIso();
  const summary = computeSummary(trades, account.initialBalance, todayIso);
  const equityCurve = buildEquityCurve(trades, account.initialBalance);
  const sessionStats = groupTradesBy(trades, (t) => t.session);
  const recentTrades = sortTradesNewestFirst(trades).slice(0, 6);
  const currentBalance = account.initialBalance + summary.netPnl;

  const dailyLossLimitAbs = (account.initialBalance * account.dailyLossLimitPct) / 100;
  const dailyLossUsedAbs = summary.todayPnl < 0 ? Math.abs(summary.todayPnl) : 0;
  const dailyLossPctUsed = dailyLossLimitAbs > 0 ? Math.min(100, (dailyLossUsedAbs / dailyLossLimitAbs) * 100) : 0;

  const maxDdLimitAbs = (account.initialBalance * account.maxDrawdownPct) / 100;
  const maxDdPctUsed = maxDdLimitAbs > 0 ? Math.min(100, (summary.maxDrawdownAbs / maxDdLimitAbs) * 100) : 0;

  const targetProfitAbs = (account.initialBalance * account.profitTargetPct) / 100;
  const targetPctDone =
    targetProfitAbs > 0 ? Math.min(100, Math.max(0, (summary.netPnl / targetProfitAbs) * 100)) : 0;

  const isEquityPositive = summary.netPnl >= 0;

  if (trades.length === 0) {
    return (
      <div className="space-y-6">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-8 sm:p-12 text-center">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Mulai jurnal untuk {account.name}
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Belum ada transaksi yang tercatat di akun ini. Tambahkan transaksi pertama Anda untuk
            melihat kurva ekuitas, win rate, profit factor, dan analitik performa secara otomatis.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onEditAccount(account)}
              className="inline-flex items-center gap-2 rounded-lg border border-blue-600/50 bg-blue-600/10 px-5 py-2.5 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-600/20 transition-colors"
            >
              Atur Saldo Awal &amp; Mata Uang
            </button>
            <button
              type="button"
              onClick={onAddTrade}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
            >
              <Plus className="h-4 w-4" />
              Catat Trade Pertama
            </button>
            <button
              type="button"
              onClick={() => void onSeedSample()}
              disabled={seeding}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-5 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {seeding ? 'Memuat Contoh...' : 'Muat 6 Data Contoh'}
            </button>
          </div>
          <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
            Saldo Awal: <span className="font-mono tabular-nums">{formatMoney(account.initialBalance, account.currency)}</span> · {account.currency} · {ACCOUNT_TYPE_LABELS[account.type]}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top KPI Strip (Single elevation, clean dividers) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Saldo Saat Ini · {account.currency}
          </p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {formatMoney(currentBalance, account.currency)}
          </p>
          <p
            className={`mt-1.5 font-mono text-xs font-medium tabular-nums ${
              summary.netPnl > 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : summary.netPnl < 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {formatMoney(summary.netPnl, account.currency, true)} net ({summary.closedTrades} selesai)
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Win Rate</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {summary.winRate.toFixed(1)}%
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {summary.wins} Profit · {summary.losses} Loss · {summary.beps} BEP
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Profit Factor</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {summary.profitFactor >= 99 ? '∞' : summary.profitFactor.toFixed(2)}
          </p>
          <p className="mt-1.5 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Rata-rata RR {summary.avgRr >= 0 ? `${summary.avgRr.toFixed(2)}R` : `${summary.avgRr.toFixed(2)}R`}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Expectancy per Trade
          </p>
          <p
            className={`mt-2 font-mono text-2xl font-bold tabular-nums ${
              summary.expectancy >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatMoney(summary.expectancy, account.currency, true)}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Disiplin plan {summary.planAdherencePct.toFixed(0)}% · Streak{' '}
            {summary.currentStreak.count > 0
              ? `${summary.currentStreak.count} ${summary.currentStreak.type}`
              : '—'}
          </p>
        </div>
      </div>

      {/* Main Split: Equity Curve + Risk Guard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Kurva Ekuitas
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pertumbuhan saldo kumulatif berdasarkan urutan tanggal eksekusi
              </p>
            </div>
            <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              Max DD: {formatMoney(summary.maxDrawdownAbs, account.currency)} ({summary.maxDrawdownPct.toFixed(2)}%)
            </p>
          </div>

          <div className="mt-5 h-[280px] w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={equityCurve} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                <defs>
                  <linearGradient id="equityGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor={isEquityPositive ? '#10B981' : '#EF4444'}
                      stopOpacity={0.28}
                    />
                    <stop
                      offset="95%"
                      stopColor={isEquityPositive ? '#10B981' : '#EF4444'}
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" vertical={false} />
                <XAxis
                  dataKey="label"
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
                  tickFormatter={(val: number) =>
                    val >= 1000 ? `${(val / 1000).toFixed(1)}k` : String(val)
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
                  formatter={(value: unknown) => [
                    formatMoney(Number(value), account.currency),
                    'Saldo',
                  ]}
                  labelFormatter={(label: unknown, payload) => {
                    const first = payload?.[0]?.payload as { date?: string } | undefined;
                    return first?.date ? `Tanggal ${first.date}` : String(label);
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="balance"
                  stroke={isEquityPositive ? '#10B981' : '#EF4444'}
                  strokeWidth={2}
                  fill="url(#equityGrad)"
                  dot={{ r: 3, fill: isEquityPositive ? '#10B981' : '#EF4444', strokeWidth: 0 }}
                  activeDot={{ r: 5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Prop Firm Risk Meter */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 flex flex-col justify-between gap-6">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Kontrol Risiko Akun
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {ACCOUNT_TYPE_LABELS[account.type]} · {account.broker || 'Broker Pribadi'}
            </p>

            <div className="mt-6 space-y-5">
              {/* Daily Loss */}
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Batas Rugi Harian ({account.dailyLossLimitPct}%)
                  </span>
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {formatMoney(dailyLossUsedAbs, account.currency)} / {formatMoney(dailyLossLimitAbs, account.currency)}
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className={`h-full transition-all ${
                      dailyLossPctUsed >= 80
                        ? 'bg-rose-500'
                        : dailyLossPctUsed >= 50
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                    }`}
                    style={{ width: `${dailyLossPctUsed}%` }}
                  />
                </div>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  {dailyLossPctUsed >= 80
                    ? 'Peringatan: mendekati batas rugi harian'
                    : `PnL hari ini: ${formatMoney(summary.todayPnl, account.currency, true)}`}
                </p>
              </div>

              {/* Max Drawdown */}
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Max Drawdown ({account.maxDrawdownPct}%)
                  </span>
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {formatMoney(summary.maxDrawdownAbs, account.currency)} / {formatMoney(maxDdLimitAbs, account.currency)}
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className={`h-full transition-all ${
                      maxDdPctUsed >= 80
                        ? 'bg-rose-500'
                        : maxDdPctUsed >= 50
                          ? 'bg-amber-500'
                          : 'bg-blue-500'
                    }`}
                    style={{ width: `${maxDdPctUsed}%` }}
                  />
                </div>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  {maxDdPctUsed >= 80 ? 'Waspada: drawdown tinggi' : 'Batas risiko masih aman'}
                </p>
              </div>

              {/* Profit Target */}
              {account.profitTargetPct > 0 && (
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      Target Profit ({account.profitTargetPct}%)
                    </span>
                    <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {targetPctDone.toFixed(1)}%
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className="h-full bg-emerald-500 transition-all"
                      style={{ width: `${targetPctDone}%` }}
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    Target: {formatMoney(targetProfitAbs, account.currency)}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Avg Win vs Avg Loss */}
          <div className="border-t border-slate-200 dark:border-slate-800 pt-4 grid grid-cols-2 gap-4 text-xs">
            <div>
              <p className="text-slate-500 dark:text-slate-400">Rata-rata Profit</p>
              <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                {formatMoney(summary.avgWin, account.currency, true)}
              </p>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400">Rata-rata Loss</p>
              <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                {formatMoney(-summary.avgLoss, account.currency, true)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Split: Recent Trades + Session Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Transaksi Terbaru
            </h2>
            <button
              type="button"
              onClick={onGoToTrades}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              Lihat Semua
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-6 py-3">Tanggal</th>
                  <th className="px-4 py-3">Pair</th>
                  <th className="px-4 py-3">Arah</th>
                  <th className="px-4 py-3">Sesi</th>
                  <th className="px-4 py-3 text-right">RR</th>
                  <th className="px-6 py-3 text-right">Net PnL</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                {recentTrades.map((t) => {
                  const net = getNetResult(t);
                  return (
                    <tr
                      key={t.id}
                      onClick={() => onSelectTrade(t)}
                      className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="px-6 py-3 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {t.tradeDate}
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                        {t.pair}
                      </td>
                      <td className="px-4 py-3 text-xs font-medium whitespace-nowrap">
                        <span
                          className={
                            t.direction === 'BUY'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }
                        >
                          {t.direction}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {t.session}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {t.rr}R
                      </td>
                      <td
                        className={`px-6 py-3 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap ${
                          net > 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : net < 0
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {formatMoney(net, account.currency, true)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Performa per Sesi
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Ringkasan hasil transaksi berdasarkan sesi bursa
          </p>
          <div className="mt-5 divide-y divide-slate-200/70 dark:divide-slate-800/70">
            {sessionStats.map((st) => (
              <div key={st.key} className="flex items-center justify-between py-3 text-sm">
                <div>
                  <p className="font-medium text-slate-900 dark:text-slate-100">{st.key}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {st.trades} trade · Win {st.winRate}%
                  </p>
                </div>
                <p
                  className={`font-mono text-sm font-semibold tabular-nums ${
                    st.netPnl > 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : st.netPnl < 0
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {formatMoney(st.netPnl, account.currency, true)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
