import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatMoney, getTodayIso, type CurrencyCode, type Trade } from '../types/journal';
import {
  computeSummary,
  getNetResult,
  getWeekdayName,
  groupTradesBy,
  type GroupedStat,
} from '../utils/analytics';

interface AnalyticsViewProps {
  currency: CurrencyCode;
  initialBalance: number;
  trades: Trade[];
}

function StatChartCard({
  title,
  subtitle,
  data,
  currency,
}: {
  title: string;
  subtitle: string;
  data: GroupedStat[];
  currency: CurrencyCode;
}) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
      <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
        {title}
      </h3>
      <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>

      <div className="mt-4 h-[230px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" vertical={false} />
            <XAxis
              dataKey="key"
              tick={{ fill: '#94A3B8', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: '#94A3B8', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={60}
            />
            <Tooltip
              cursor={{ fill: 'rgba(148,163,184,0.08)' }}
              contentStyle={{
                backgroundColor: '#0F172A',
                border: '1px solid #334155',
                borderRadius: '8px',
                color: '#F8FAFC',
                fontSize: '12px',
              }}
              formatter={(value: unknown) => [
                formatMoney(Number(value), currency, true),
                'Net PnL',
              ]}
            />
            <Bar dataKey="netPnl" radius={[4, 4, 0, 0]} maxBarSize={44}>
              {data.map((entry) => (
                <Cell
                  key={entry.key}
                  fill={entry.netPnl >= 0 ? '#10B981' : '#EF4444'}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-4 overflow-x-auto border-t border-slate-200 dark:border-slate-800 pt-3">
        <table className="w-full text-left text-xs">
          <thead className="text-slate-500 dark:text-slate-400">
            <tr>
              <th className="py-1.5">Kategori</th>
              <th className="py-1.5 text-right">Trade</th>
              <th className="py-1.5 text-right">Win Rate</th>
              <th className="py-1.5 text-right">Net PnL</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/60 dark:divide-slate-800/60">
            {data.map((row) => (
              <tr key={row.key}>
                <td className="py-2 font-medium text-slate-800 dark:text-slate-200">{row.key}</td>
                <td className="py-2 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                  {row.trades}
                </td>
                <td className="py-2 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                  {row.winRate}%
                </td>
                <td
                  className={`py-2 text-right font-mono font-semibold tabular-nums ${
                    row.netPnl > 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : row.netPnl < 0
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {formatMoney(row.netPnl, currency, true)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AnalyticsView({ currency, initialBalance, trades }: AnalyticsViewProps) {
  const closed = trades.filter((t) => t.status !== 'Open');

  if (closed.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-12 text-center">
        <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
          Belum Ada Data Analitik
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Catat minimal satu transaksi selesai (Profit, Loss, atau BEP) untuk melihat statistik per
          pair, sesi, emosi, hari, dan playbook.
        </p>
      </div>
    );
  }

  const summary = computeSummary(trades, initialBalance, getTodayIso());
  const byPair = groupTradesBy(closed, (t) => t.pair);
  const bySession = groupTradesBy(closed, (t) => t.session);
  const byEmotion = groupTradesBy(closed, (t) => t.emotion);
  const byWeekday = groupTradesBy(closed, (t) => getWeekdayName(t.tradeDate));
  const byPlaybook = groupTradesBy(closed, (t) => t.playbookName || 'Tanpa Playbook');
  const byPlan = groupTradesBy(closed, (t) =>
    t.followedPlan ? 'Sesuai Plan' : 'Melanggar Plan',
  );

  return (
    <div className="space-y-6">
      {/* Highlights Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Trade Terbaik</p>
          <p className="mt-1.5 font-mono text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
            {summary.bestTrade ? formatMoney(getNetResult(summary.bestTrade), currency, true) : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {summary.bestTrade ? `${summary.bestTrade.pair} · ${summary.bestTrade.tradeDate}` : ''}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Trade Terburuk</p>
          <p className="mt-1.5 font-mono text-xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
            {summary.worstTrade ? formatMoney(getNetResult(summary.worstTrade), currency, true) : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {summary.worstTrade ? `${summary.worstTrade.pair} · ${summary.worstTrade.tradeDate}` : ''}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Gross Profit</p>
          <p className="mt-1.5 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-white">
            {formatMoney(summary.grossProfit, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {summary.wins} posisi menang
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Gross Loss</p>
          <p className="mt-1.5 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-white">
            {formatMoney(-summary.grossLoss, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {summary.losses} posisi rugi
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <StatChartCard
          title="Performa per Pair / Instrumen"
          subtitle="Net PnL dan win rate tiap instrumen"
          data={byPair}
          currency={currency}
        />
        <StatChartCard
          title="Performa per Sesi Trading"
          subtitle="Bandingkan hasil sesi Asia, London, Overlap, dan New York"
          data={bySession}
          currency={currency}
        />
        <StatChartCard
          title="Dampak Psikologi & Emosi"
          subtitle="Pengaruh kondisi mental terhadap hasil transaksi"
          data={byEmotion}
          currency={currency}
        />
        <StatChartCard
          title="Performa per Hari Bursa"
          subtitle="Temukan hari paling konsisten dalam seminggu"
          data={byWeekday}
          currency={currency}
        />
        <StatChartCard
          title="Performa per Playbook"
          subtitle="Evaluasi strategi mana yang memberi ekspektasi tertinggi"
          data={byPlaybook}
          currency={currency}
        />
        <StatChartCard
          title="Kepatuhan Trading Plan"
          subtitle="Selisih hasil antara disiplin mengikuti SOP vs melanggar"
          data={byPlan}
          currency={currency}
        />
      </div>
    </div>
  );
}
