import type { Timestamp } from 'firebase/firestore';

export type CurrencyCode = 'USD' | 'IDR' | 'CENT' | 'IDC';
export type ThemeMode = 'dark' | 'light';
export type AccountType = 'live' | 'funded' | 'challenge' | 'demo';
export type TradeDirection = 'BUY' | 'SELL';
export type TradingSession = 'Asia' | 'London' | 'New York' | 'Overlap';
export type TradeStatus = 'Profit' | 'Loss' | 'BEP' | 'Open';
export type EmotionType = 'Disiplin' | 'Tenang' | 'FOMO' | 'Serakah' | 'Takut' | 'Revenge' | 'Ragu';
export type MarketBias = 'Bullish' | 'Bearish' | 'Sideways' | 'Netral';
export type DailyMood = 'Tenang' | 'Fokus' | 'Percaya Diri' | 'Lelah' | 'Emosional';

export const CURRENCIES: CurrencyCode[] = ['USD', 'IDR', 'CENT', 'IDC'];
export const CURRENCY_LABELS: Record<CurrencyCode, string> = {
  USD: 'USD — US Dollar ($)',
  IDR: 'IDR — Rupiah (Rp)',
  CENT: 'CENT — USD Cent (¢)',
  IDC: 'IDC — Rupiah Cent',
};
export const ACCOUNT_TYPES: AccountType[] = ['live', 'funded', 'challenge', 'demo'];
export const DIRECTIONS: TradeDirection[] = ['BUY', 'SELL'];
export const SESSIONS: TradingSession[] = ['Asia', 'London', 'New York', 'Overlap'];
export const TRADE_STATUSES: TradeStatus[] = ['Profit', 'Loss', 'BEP', 'Open'];
export const EMOTIONS: EmotionType[] = ['Disiplin', 'Tenang', 'FOMO', 'Serakah', 'Takut', 'Revenge', 'Ragu'];
export const MARKET_BIASES: MarketBias[] = ['Bullish', 'Bearish', 'Sideways', 'Netral'];
export const DAILY_MOODS: DailyMood[] = ['Tenang', 'Fokus', 'Percaya Diri', 'Lelah', 'Emosional'];

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  live: 'Akun Live',
  funded: 'Funded',
  challenge: 'Challenge Prop Firm',
  demo: 'Akun Demo',
};

export const POPULAR_PAIRS = [
  'XAUUSD',
  'EURUSD',
  'GBPUSD',
  'USDJPY',
  'GBPJPY',
  'AUDUSD',
  'USDCAD',
  'EURJPY',
  'NZDUSD',
  'USDCHF',
  'US30',
  'NAS100',
  'BTCUSD',
];

export const PIP_PRESETS: { label: string; symbol: string; pipValuePerLot: number; unit: string }[] = [
  { label: 'Major FX (EURUSD, GBPUSD, AUDUSD)', symbol: 'EURUSD', pipValuePerLot: 10, unit: 'pips' },
  { label: 'Gold / XAUUSD (100 oz, $0.10 = 1 pip)', symbol: 'XAUUSD', pipValuePerLot: 10, unit: 'pips' },
  { label: 'USD/JPY (~155 rate)', symbol: 'USDJPY', pipValuePerLot: 6.45, unit: 'pips' },
  { label: 'GBP/JPY (~195 rate)', symbol: 'GBPJPY', pipValuePerLot: 6.45, unit: 'pips' },
  { label: 'USD/CAD (~1.38 rate)', symbol: 'USDCAD', pipValuePerLot: 7.25, unit: 'pips' },
  { label: 'USD/CHF (~0.88 rate)', symbol: 'USDCHF', pipValuePerLot: 11.36, unit: 'pips' },
  { label: 'Indeks US30 / NAS100 ($1/poin/lot)', symbol: 'NAS100', pipValuePerLot: 1, unit: 'poin' },
  { label: 'Crypto BTCUSD ($1/poin/lot)', symbol: 'BTCUSD', pipValuePerLot: 1, unit: 'poin' },
];

// Validation constants synced verbatim with firebase-blueprint.json
export const FIELD_LIMITS = {
  displayNameMax: 80,
  accountNameMax: 60,
  brokerMax: 60,
  pairMax: 20,
  tradeTimeMax: 8,
  playbookNameMax: 80,
  timeframeMax: 20,
  playbookDescMax: 800,
  playbookRuleMax: 200,
  playbookRulesCountMax: 12,
  screenshotUrlMax: 500,
  tradeNotesMax: 2000,
  dailyNoteFieldMax: 1000,
  datePattern: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  idPattern: /^[a-zA-Z0-9_-]+$/,
} as const;

export interface UserProfile {
  ownerId: string;
  displayName: string;
  defaultCurrency: CurrencyCode;
  theme: ThemeMode;
  defaultRiskPct: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface TradingAccount {
  id: string;
  ownerId: string;
  name: string;
  broker: string;
  type: AccountType;
  currency: CurrencyCode;
  initialBalance: number;
  dailyLossLimitPct: number;
  maxDrawdownPct: number;
  profitTargetPct: number;
  isArchived: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Trade {
  id: string;
  ownerId: string;
  accountId: string;
  pair: string;
  direction: TradeDirection;
  session: TradingSession;
  tradeDate: string; // YYYY-MM-DD
  tradeTime: string; // HH:mm
  lotSize: number;
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  exitPrice: number;
  commission: number;
  pnl: number;
  rr: number;
  status: TradeStatus;
  playbookId: string;
  playbookName: string;
  emotion: EmotionType;
  followedPlan: boolean;
  screenshotUrl: string;
  notes: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Playbook {
  id: string;
  ownerId: string;
  name: string;
  timeframe: string;
  targetRr: number;
  description: string;
  rules: string[];
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface DailyNote {
  id: string; // YYYY-MM-DD
  ownerId: string;
  date: string; // YYYY-MM-DD
  bias: MarketBias;
  mood: DailyMood;
  disciplineRating: number; // 1-5
  preMarketPlan: string;
  postMarketReview: string;
  lessonLearned: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type ActiveTab =
  | 'dashboard'
  | 'trades'
  | 'calendar'
  | 'analytics'
  | 'simulation'
  | 'playbooks'
  | 'calculator'
  | 'accounts';

export function formatMoney(amount: number, currency: CurrencyCode = 'USD', showSign = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const abs = Math.abs(safe);
  const sign = safe < 0 ? '-' : showSign && safe > 0 ? '+' : '';

  if (currency === 'IDR') {
    return `${sign}Rp${Math.round(abs).toLocaleString('id-ID')}`;
  }
  if (currency === 'IDC') {
    return `${sign}IDC ${Math.round(abs).toLocaleString('id-ID')}`;
  }
  if (currency === 'CENT') {
    return `${sign}${abs.toLocaleString('en-US', {
      minimumFractionDigits: abs >= 1000 ? 0 : 2,
      maximumFractionDigits: 2,
    })}¢`;
  }
  return `${sign}$${abs.toLocaleString('en-US', {
    minimumFractionDigits: abs >= 1000 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatMoneyCompact(amount: number, currency: CurrencyCode = 'USD', showSign = true): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const abs = Math.abs(safe);
  const sign = safe < 0 ? '-' : showSign && safe > 0 ? '+' : '';

  if (currency === 'IDR' || currency === 'IDC') {
    const prefix = currency === 'IDC' ? 'IDC ' : 'Rp';
    if (abs >= 1_000_000) return `${sign}${prefix}${(abs / 1_000_000).toFixed(1)}jt`;
    if (abs >= 1_000) return `${sign}${prefix}${Math.round(abs / 1_000)}rb`;
    return `${sign}${prefix}${Math.round(abs)}`;
  }

  if (currency === 'CENT') {
    if (abs >= 1000) return `${sign}${(abs / 1000).toFixed(1)}k¢`;
    return `${sign}${abs.toFixed(0)}¢`;
  }

  if (abs >= 1000) {
    return `${sign}$${(abs / 1000).toFixed(1)}k`;
  }
  return `${sign}$${abs.toFixed(0)}`;
}

export function isValidHttpsUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.length > FIELD_LIMITS.screenshotUrlMax) return false;
  return /^https:\/\/.+/.test(trimmed);
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getNowTime(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}
