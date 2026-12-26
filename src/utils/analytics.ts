import type { Trade } from '../types/journal';

export interface PerformanceSummary {
  totalTrades: number;
  closedTrades: number;
  openTrades: number;
  wins: number;
  losses: number;
  beps: number;
  netPnl: number;
  grossProfit: number;
  grossLoss: number;
  winRate: number;
  profitFactor: number;
  avgWin: number;
  avgLoss: number;
  expectancy: number;
  avgRr: number;
  bestTrade: Trade | null;
  worstTrade: Trade | null;
  maxDrawdownAbs: number;
  maxDrawdownPct: number;
  currentStreak: { type: 'Win' | 'Loss' | 'Netral'; count: number };
  planAdherencePct: number;
  todayPnl: number;
}

export interface EquityPoint {
  index: number;
  label: string;
  date: string;
  pnl: number;
  balance: number;
  drawdown: number;
}

export interface GroupedStat {
  key: string;
  trades: number;
  wins: number;
  losses: number;
  beps: number;
  netPnl: number;
  winRate: number;
  avgRr: number;
}

export function sortTradesChronological(trades: Trade[]): Trade[] {
  return [...trades].sort((a, b) => {
    const ka = `${a.tradeDate} ${a.tradeTime || '00:00'}`;
    const kb = `${b.tradeDate} ${b.tradeTime || '00:00'}`;
    return ka.localeCompare(kb);
  });
}

export function sortTradesNewestFirst(trades: Trade[]): Trade[] {
  return [...trades].sort((a, b) => {
    const ka = `${a.tradeDate} ${a.tradeTime || '00:00'}`;
    const kb = `${b.tradeDate} ${b.tradeTime || '00:00'}`;
    return kb.localeCompare(ka);
  });
}

export function getNetResult(trade: Trade): number {
  return Number((trade.pnl + trade.commission).toFixed(2));
}

export function computeSummary(trades: Trade[], initialBalance: number, todayIso: string): PerformanceSummary {
  const sorted = sortTradesChronological(trades);
  const closed = sorted.filter((t) => t.status !== 'Open');
  const openTrades = sorted.length - closed.length;

  let wins = 0;
  let losses = 0;
  let beps = 0;
  let grossProfit = 0;
  let grossLoss = 0;
  let rrSum = 0;
  let rrCount = 0;
  let followedCount = 0;
  let bestTrade: Trade | null = null;
  let worstTrade: Trade | null = null;
  let todayPnl = 0;

  let equity = initialBalance;
  let peak = initialBalance;
  let maxDrawdownAbs = 0;
  let maxDrawdownPct = 0;

  for (const t of closed) {
    const net = getNetResult(t);
    if (t.followedPlan) followedCount++;
    if (t.tradeDate === todayIso) todayPnl += net;

    if (t.status === 'Profit' || (t.status !== 'Loss' && t.status !== 'BEP' && net > 0)) {
      wins++;
      grossProfit += Math.max(0, net);
    } else if (t.status === 'Loss' || net < 0) {
      losses++;
      grossLoss += Math.abs(Math.min(0, net));
    } else {
      beps++;
    }

    if (Number.isFinite(t.rr) && t.rr !== 0) {
      rrSum += t.rr;
      rrCount++;
    }

    if (!bestTrade || net > getNetResult(bestTrade)) bestTrade = t;
    if (!worstTrade || net < getNetResult(worstTrade)) worstTrade = t;

    equity += net;
    if (equity > peak) peak = equity;
    const dd = peak - equity;
    if (dd > maxDrawdownAbs) {
      maxDrawdownAbs = dd;
      maxDrawdownPct = peak > 0 ? (dd / peak) * 100 : 0;
    }
  }

  const netPnl = closed.reduce((acc, t) => acc + getNetResult(t), 0);
  const winDenom = wins + losses;
  const winRate = winDenom > 0 ? (wins / winDenom) * 100 : 0;
  const profitFactor = grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? 99.9 : 0;
  const avgWin = wins > 0 ? grossProfit / wins : 0;
  const avgLoss = losses > 0 ? grossLoss / losses : 0;
  const winProb = winDenom > 0 ? wins / winDenom : 0;
  const lossProb = winDenom > 0 ? losses / winDenom : 0;
  const expectancy = winProb * avgWin - lossProb * avgLoss;
  const avgRr = rrCount > 0 ? rrSum / rrCount : 0;
  const planAdherencePct = closed.length > 0 ? (followedCount / closed.length) * 100 : 0;

  // Streak from newest closed trade backward
  let streakType: 'Win' | 'Loss' | 'Netral' = 'Netral';
  let streakCount = 0;
  for (let i = closed.length - 1; i >= 0; i--) {
    const t = closed[i];
    const kind = t.status === 'Profit' ? 'Win' : t.status === 'Loss' ? 'Loss' : null;
    if (!kind) break;
    if (streakCount === 0) {
      streakType = kind;
      streakCount = 1;
    } else if (kind === streakType) {
      streakCount++;
    } else {
      break;
    }
  }

  return {
    totalTrades: trades.length,
    closedTrades: closed.length,
    openTrades,
    wins,
    losses,
    beps,
    netPnl,
    grossProfit,
    grossLoss,
    winRate,
    profitFactor,
    avgWin,
    avgLoss,
    expectancy,
    avgRr,
    bestTrade,
    worstTrade,
    maxDrawdownAbs,
    maxDrawdownPct,
    currentStreak: { type: streakType, count: streakCount },
    planAdherencePct,
    todayPnl,
  };
}

export function buildEquityCurve(trades: Trade[], initialBalance: number): EquityPoint[] {
  const closed = sortTradesChronological(trades).filter((t) => t.status !== 'Open');
  let balance = initialBalance;
  let peak = initialBalance;

  const points: EquityPoint[] = [
    {
      index: 0,
      label: 'Awal',
      date: closed[0]?.tradeDate || '',
      pnl: 0,
      balance: Number(balance.toFixed(2)),
      drawdown: 0,
    },
  ];

  closed.forEach((t, idx) => {
    const net = getNetResult(t);
    balance += net;
    if (balance > peak) peak = balance;
    const dd = peak > 0 ? ((peak - balance) / peak) * 100 : 0;
    const shortDate = t.tradeDate.slice(5); // MM-DD
    points.push({
      index: idx + 1,
      label: shortDate,
      date: t.tradeDate,
      pnl: net,
      balance: Number(balance.toFixed(2)),
      drawdown: Number(dd.toFixed(2)),
    });
  });

  return points;
}

export function groupTradesBy(trades: Trade[], keyFn: (trade: Trade) => string): GroupedStat[] {
  const map = new Map<string, { trades: number; wins: number; losses: number; beps: number; netPnl: number; rrSum: number; rrCount: number }>();

  for (const t of trades) {
    if (t.status === 'Open') continue;
    const key = keyFn(t) || 'Lainnya';
    const current = map.get(key) || { trades: 0, wins: 0, losses: 0, beps: 0, netPnl: 0, rrSum: 0, rrCount: 0 };
    const net = getNetResult(t);
    current.trades++;
    current.netPnl += net;
    if (t.status === 'Profit') current.wins++;
    else if (t.status === 'Loss') current.losses++;
    else current.beps++;
    if (Number.isFinite(t.rr) && t.rr !== 0) {
      current.rrSum += t.rr;
      current.rrCount++;
    }
    map.set(key, current);
  }

  return Array.from(map.entries())
    .map(([key, v]) => {
      const denom = v.wins + v.losses;
      return {
        key,
        trades: v.trades,
        wins: v.wins,
        losses: v.losses,
        beps: v.beps,
        netPnl: Number(v.netPnl.toFixed(2)),
        winRate: denom > 0 ? Number(((v.wins / denom) * 100).toFixed(1)) : 0,
        avgRr: v.rrCount > 0 ? Number((v.rrSum / v.rrCount).toFixed(2)) : 0,
      };
    })
    .sort((a, b) => b.netPnl - a.netPnl);
}

const WEEKDAY_NAMES_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export function getWeekdayName(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return 'Tidak diketahui';
  const dt = new Date(y, m - 1, d);
  return WEEKDAY_NAMES_ID[dt.getDay()] || 'Tidak diketahui';
}

export function exportTradesToCsv(trades: Trade[]): string {
  const headers = [
    'Tanggal',
    'Waktu',
    'Pair',
    'Arah',
    'Sesi',
    'Lot',
    'Entry',
    'SL',
    'TP',
    'Exit',
    'Komisi',
    'PnL',
    'Net',
    'RR',
    'Status',
    'Playbook',
    'Emosi',
    'SesuaiPlan',
    'Catatan',
  ];

  const escape = (val: string | number | boolean) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const rows = sortTradesNewestFirst(trades).map((t) =>
    [
      t.tradeDate,
      t.tradeTime,
      t.pair,
      t.direction,
      t.session,
      t.lotSize,
      t.entryPrice,
      t.stopLoss,
      t.takeProfit,
      t.exitPrice,
      t.commission,
      t.pnl,
      getNetResult(t),
      t.rr,
      t.status,
      t.playbookName,
      t.emotion,
      t.followedPlan ? 'Ya' : 'Tidak',
      t.notes,
    ]
      .map(escape)
      .join(','),
  );

  return [headers.join(','), ...rows].join('\n');
}

export function autoCalcRr(
  direction: 'BUY' | 'SELL',
  entry: number,
  sl: number,
  tpOrExit: number,
): number {
  if (!entry || !sl || !tpOrExit) return 0;
  const risk = direction === 'BUY' ? entry - sl : sl - entry;
  const reward = direction === 'BUY' ? tpOrExit - entry : entry - tpOrExit;
  if (Math.abs(risk) <= 1e-9) return 0;
  return Number((reward / risk).toFixed(2));
}
