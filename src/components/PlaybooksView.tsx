import { useMemo, useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  FIELD_LIMITS,
  formatMoney,
  type CurrencyCode,
  type Playbook,
  type Trade,
} from '../types/journal';
import type { PlaybookInput } from '../services/journalService';
import { getNetResult } from '../utils/analytics';

interface PlaybooksViewProps {
  currency: CurrencyCode;
  playbooks: Playbook[];
  trades: Trade[];
  onSavePlaybook: (input: PlaybookInput, playbookId?: string) => Promise<void>;
  onDeletePlaybook: (playbook: Playbook) => void;
}

export function PlaybooksView({
  currency,
  playbooks,
  trades,
  onSavePlaybook,
  onDeletePlaybook,
}: PlaybooksViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Playbook | null>(null);
  const [name, setName] = useState('');
  const [timeframe, setTimeframe] = useState('M15');
  const [targetRr, setTargetRr] = useState('2');
  const [description, setDescription] = useState('');
  const [rulesText, setRulesText] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const statsByPlaybook = useMemo(() => {
    const map = new Map<string, { trades: number; wins: number; losses: number; netPnl: number }>();
    for (const t of trades) {
      if (t.status === 'Open' || !t.playbookId) continue;
      const curr = map.get(t.playbookId) || { trades: 0, wins: 0, losses: 0, netPnl: 0 };
      curr.trades++;
      curr.netPnl += getNetResult(t);
      if (t.status === 'Profit') curr.wins++;
      else if (t.status === 'Loss') curr.losses++;
      map.set(t.playbookId, curr);
    }
    return map;
  }, [trades]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setTimeframe('M15');
    setTargetRr('2');
    setDescription('');
    setRulesText('');
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (pb: Playbook) => {
    setEditing(pb);
    setName(pb.name);
    setTimeframe(pb.timeframe);
    setTargetRr(String(pb.targetRr));
    setDescription(pb.description);
    setRulesText(pb.rules.join('\n'));
    setError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Nama playbook wajib diisi.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const rules = rulesText
        .split('\n')
        .map((line) => line.trim().slice(0, FIELD_LIMITS.playbookRuleMax))
        .filter(Boolean)
        .slice(0, FIELD_LIMITS.playbookRulesCountMax);

      await onSavePlaybook(
        {
          name: name.trim().slice(0, FIELD_LIMITS.playbookNameMax),
          timeframe: timeframe.trim().slice(0, FIELD_LIMITS.timeframeMax),
          targetRr: Number(targetRr) || 0,
          description: description.trim().slice(0, FIELD_LIMITS.playbookDescMax),
          rules,
        },
        editing?.id,
      );
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan playbook.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Playbook &amp; Strategi Trading
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Dokumentasikan aturan konfirmasi dan bandingkan performa tiap setup secara objektif
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5" />
          Tambah Playbook
        </button>
      </div>

      {playbooks.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-12 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Belum ada playbook tersimpan. Buat strategi pertama Anda agar setiap entry punya SOP
            yang jelas.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Buat Playbook Pertama
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {playbooks.map((pb) => {
            const st = statsByPlaybook.get(pb.id) || { trades: 0, wins: 0, losses: 0, netPnl: 0 };
            const denom = st.wins + st.losses;
            const winRate = denom > 0 ? ((st.wins / denom) * 100).toFixed(1) : '0.0';
            return (
              <div
                key={pb.id}
                className="flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      {pb.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      Timeframe {pb.timeframe || 'Fleksibel'} · Target RR {pb.targetRr}R
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(pb)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white transition-colors"
                      aria-label={`Edit ${pb.name}`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePlaybook(pb)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 transition-colors"
                      aria-label={`Hapus ${pb.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {pb.description && (
                  <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {pb.description}
                  </p>
                )}

                {pb.rules.length > 0 && (
                  <div className="mt-4 border-t border-slate-200 dark:border-slate-800 pt-4">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Aturan Konfirmasi
                    </p>
                    <ul className="mt-2 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                      {pb.rules.map((rule, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="font-mono text-slate-400 tabular-nums">{i + 1}.</span>
                          <span>{rule}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="mt-auto pt-5">
                  <div className="grid grid-cols-3 gap-3 border-t border-slate-200 dark:border-slate-800 pt-4 text-xs">
                    <div>
                      <p className="text-slate-500 dark:text-slate-400">Total Trade</p>
                      <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                        {st.trades}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500 dark:text-slate-400">Win Rate</p>
                      <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-white">
                        {winRate}%
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-slate-500 dark:text-slate-400">Net PnL</p>
                      <p
                        className={`mt-0.5 font-mono text-sm font-semibold tabular-nums ${
                          st.netPnl > 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : st.netPnl < 0
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {formatMoney(st.netPnl, currency, true)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-6 py-4">
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                {editing ? 'Edit Playbook' : 'Tambah Playbook Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleSubmit(e)} className="overflow-y-auto p-6 space-y-4">
              {error && (
                <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
              )}
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Nama Strategi
                </span>
                <input
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.playbookNameMax}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: SMC Order Block London"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </label>

              <div className="grid grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    Timeframe Utama
                  </span>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.timeframeMax}
                    value={timeframe}
                    onChange={(e) => setTimeframe(e.target.value)}
                    placeholder="M15 / H1"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    Target RR
                  </span>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    value={targetRr}
                    onChange={(e) => setTargetRr(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 font-mono text-sm text-slate-900 dark:text-slate-100"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Deskripsi Singkat
                </span>
                <textarea
                  rows={2}
                  maxLength={FIELD_LIMITS.playbookDescMax}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Kondisi market ideal untuk strategi ini..."
                  className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Checklist Aturan (1 baris = 1 aturan, maksimal 12 baris)
                </span>
                <textarea
                  rows={4}
                  value={rulesText}
                  onChange={(e) => setRulesText(e.target.value)}
                  placeholder={'Tandai high/low sesi Asia\nTunggu konfirmasi BOS\nMaksimal risiko 1% per trade'}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </label>

              <div className="flex items-center justify-end gap-3 border-t border-slate-200 dark:border-slate-800 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Playbook'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
