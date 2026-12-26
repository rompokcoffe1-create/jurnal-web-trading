import { useState, type FormEvent } from 'react';
import { Moon, Pencil, Plus, Sun, Trash2 } from 'lucide-react';
import {
  ACCOUNT_TYPE_LABELS,
  CURRENCIES,
  CURRENCY_LABELS,
  FIELD_LIMITS,
  formatMoney,
  type CurrencyCode,
  type ThemeMode,
  type Trade,
  type TradingAccount,
  type UserProfile,
} from '../types/journal';
import { getNetResult } from '../utils/analytics';

interface AccountsViewProps {
  profile: UserProfile | null;
  accounts: TradingAccount[];
  trades: Trade[];
  activeAccountId: string;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onSelectActiveAccount: (accountId: string) => void;
  onAddAccount: () => void;
  onEditAccount: (account: TradingAccount) => void;
  onDeleteAccount: (account: TradingAccount) => void;
  onClearAccountTrades: (account: TradingAccount) => void;
  onSaveProfile: (patch: Partial<Pick<UserProfile, 'displayName' | 'defaultCurrency' | 'defaultRiskPct'>>) => Promise<void>;
}

export function AccountsView({
  profile,
  accounts,
  trades,
  activeAccountId,
  theme,
  onToggleTheme,
  onSelectActiveAccount,
  onAddAccount,
  onEditAccount,
  onDeleteAccount,
  onClearAccountTrades,
  onSaveProfile,
}: AccountsViewProps) {
  const [displayName, setDisplayName] = useState(profile?.displayName || 'Trader');
  const [defaultCurrency, setDefaultCurrency] = useState<CurrencyCode>(profile?.defaultCurrency || 'USD');
  const [defaultRiskPct, setDefaultRiskPct] = useState(String(profile?.defaultRiskPct ?? 1));
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  const handleSavePref = async (e: FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    await onSaveProfile({
      displayName: displayName.trim().slice(0, FIELD_LIMITS.displayNameMax) || 'Trader',
      defaultCurrency,
      defaultRiskPct: Math.min(10, Math.max(0.05, Number(defaultRiskPct) || 1)),
    });
    setProfileMsg('Preferensi berhasil diperbarui.');
  };

  return (
    <div className="space-y-6">
      {/* Accounts Section */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Daftar Akun Trading
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Kelola beberapa akun terpisah (USD, IDR, CENT, IDC) beserta saldo awal dan batas risiko
            </p>
          </div>
          <button
            type="button"
            onClick={onAddAccount}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Akun
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {accounts.map((acc) => {
            const accTrades = trades.filter((t) => t.accountId === acc.id);
            const net = accTrades
              .filter((t) => t.status !== 'Open')
              .reduce((sum, t) => sum + getNetResult(t), 0);
            const isActive = acc.id === activeAccountId;

            return (
              <div
                key={acc.id}
                className={`rounded-xl border bg-white dark:bg-[#111827] p-6 transition-colors ${
                  isActive
                    ? 'border-blue-600 dark:border-blue-500'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      {acc.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {ACCOUNT_TYPE_LABELS[acc.type]} · {acc.broker || 'Tanpa Nama Broker'} · {acc.currency}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEditAccount(acc)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
                      aria-label={`Edit ${acc.name}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    {accounts.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteAccount(acc)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                        aria-label={`Hapus ${acc.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-3 border-t border-slate-200 dark:border-slate-800 pt-4 text-xs">
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Saldo Awal</p>
                    <p className="mt-0.5 font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                      {formatMoney(acc.initialBalance, acc.currency)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Saldo Kini</p>
                    <p className="mt-0.5 font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                      {formatMoney(acc.initialBalance + net, acc.currency)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-slate-500 dark:text-slate-400">Transaksi</p>
                    <p className="mt-0.5 font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                      {accTrades.length}
                    </p>
                  </div>
                </div>

                <p className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
                  Daily Loss {acc.dailyLossLimitPct}% · Max DD {acc.maxDrawdownPct}% · Target {acc.profitTargetPct}%
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200/70 dark:border-slate-800/70">
                  {isActive ? (
                    <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                      Akun Aktif di Dasbor
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSelectActiveAccount(acc.id)}
                      className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      Jadikan Aktif
                    </button>
                  )}

                  {accTrades.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onClearAccountTrades(acc)}
                      className="text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline"
                    >
                      Kosongkan Log
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Preferences */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Preferensi Pribadi
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Sesuaikan tampilan aplikasi, mata uang default, dan risiko default kalkulator
            </p>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            {theme === 'dark' ? 'Beralih ke Terang' : 'Beralih ke Gelap'}
          </button>
        </div>

        <form onSubmit={(e) => void handleSavePref(e)} className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Nama Tampilan
            </span>
            <input
              type="text"
              maxLength={FIELD_LIMITS.displayNameMax}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Mata Uang Default
            </span>
            <select
              value={defaultCurrency}
              onChange={(e) => setDefaultCurrency(e.target.value as CurrencyCode)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {CURRENCY_LABELS[c]}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Risiko Default (%)
            </span>
            <input
              type="number"
              step="0.1"
              min="0.05"
              max="10"
              value={defaultRiskPct}
              onChange={(e) => setDefaultRiskPct(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm text-slate-900 dark:text-slate-100"
            />
          </label>

          <div className="sm:col-span-3 flex flex-wrap items-center justify-between gap-3 pt-2">
            {profileMsg ? (
              <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                {profileMsg}
              </p>
            ) : (
              <span />
            )}
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
            >
              Simpan Preferensi
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
