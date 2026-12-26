import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  ACCOUNT_TYPE_LABELS,
  ACCOUNT_TYPES,
  CURRENCIES,
  CURRENCY_LABELS,
  FIELD_LIMITS,
  type AccountType,
  type CurrencyCode,
  type TradingAccount,
} from '../types/journal';
import type { AccountInput } from '../services/journalService';

interface AccountModalProps {
  open: boolean;
  defaultCurrency: CurrencyCode;
  editingAccount?: TradingAccount | null;
  onClose: () => void;
  onSave: (input: AccountInput, accountId?: string) => Promise<void>;
}

export function AccountModal({
  open,
  defaultCurrency,
  editingAccount,
  onClose,
  onSave,
}: AccountModalProps) {
  const [name, setName] = useState('');
  const [broker, setBroker] = useState('');
  const [type, setType] = useState<AccountType>('live');
  const [currency, setCurrency] = useState<CurrencyCode>(defaultCurrency);
  const [initialBalance, setInitialBalance] = useState('0');
  const [dailyLossLimitPct, setDailyLossLimitPct] = useState('5');
  const [maxDrawdownPct, setMaxDrawdownPct] = useState('10');
  const [profitTargetPct, setProfitTargetPct] = useState('10');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingAccount) {
      setName(editingAccount.name);
      setBroker(editingAccount.broker);
      setType(editingAccount.type);
      setCurrency(editingAccount.currency);
      setInitialBalance(String(editingAccount.initialBalance));
      setDailyLossLimitPct(String(editingAccount.dailyLossLimitPct));
      setMaxDrawdownPct(String(editingAccount.maxDrawdownPct));
      setProfitTargetPct(String(editingAccount.profitTargetPct));
    } else {
      setName('');
      setBroker('');
      setType('live');
      setCurrency(defaultCurrency || 'USD');
      setInitialBalance('0');
      setDailyLossLimitPct('5');
      setMaxDrawdownPct('10');
      setProfitTargetPct('10');
    }
  }, [open, editingAccount, defaultCurrency]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Nama akun wajib diisi.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave(
        {
          name: name.trim().slice(0, FIELD_LIMITS.accountNameMax),
          broker: broker.trim().slice(0, FIELD_LIMITS.brokerMax),
          type,
          currency,
          initialBalance: Math.max(0, Number(initialBalance) || 0),
          dailyLossLimitPct: Math.max(0, Number(dailyLossLimitPct) || 0),
          maxDrawdownPct: Math.max(0, Number(maxDrawdownPct) || 0),
          profitTargetPct: Math.max(0, Number(profitTargetPct) || 0),
          isArchived: editingAccount?.isArchived ?? false,
        },
        editingAccount?.id,
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan akun.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
          <h3
            id="account-modal-title"
            className="font-display text-lg font-semibold text-slate-900 dark:text-white"
          >
            {editingAccount ? 'Edit Akun Trading' : 'Tambah Akun Trading'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="overflow-y-auto p-6 space-y-4">
          {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Nama Akun
              </span>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.accountNameMax}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Exness Cent 1"
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Broker / Prop Firm
              </span>
              <input
                type="text"
                maxLength={FIELD_LIMITS.brokerMax}
                value={broker}
                onChange={(e) => setBroker(e.target.value)}
                placeholder="Contoh: Exness / HFM / FTMO"
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Tipe Akun
              </span>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as AccountType)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              >
                {ACCOUNT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {ACCOUNT_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Mata Uang Akun
              </span>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {CURRENCY_LABELS[c]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Saldo Awal ({currency}) — mulai dari 0, isi manual sesuai modal Anda
            </span>
            <input
              type="number"
              step="any"
              min="0"
              required
              value={initialBalance}
              onChange={(e) => setInitialBalance(e.target.value)}
              placeholder="0"
              className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100"
            />
          </label>

          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Daily Loss (%)
              </span>
              <input
                type="number"
                step="0.5"
                min="0"
                max="100"
                value={dailyLossLimitPct}
                onChange={(e) => setDailyLossLimitPct(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Max DD (%)
              </span>
              <input
                type="number"
                step="0.5"
                min="0"
                max="100"
                value={maxDrawdownPct}
                onChange={(e) => setMaxDrawdownPct(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Target (%)
              </span>
              <input
                type="number"
                step="0.5"
                min="0"
                max="1000"
                value={profitTargetPct}
                onChange={(e) => setProfitTargetPct(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 dark:border-slate-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {saving ? 'Menyimpan...' : editingAccount ? 'Simpan Perubahan' : 'Buat Akun'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
