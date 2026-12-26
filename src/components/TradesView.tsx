import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Download, Plus, Search, Upload } from 'lucide-react';
import {
  DIRECTIONS,
  formatMoney,
  SESSIONS,
  TRADE_STATUSES,
  type CurrencyCode,
  type Playbook,
  type Trade,
  type TradeDirection,
  type TradeStatus,
  type TradingSession,
} from '../types/journal';
import type { TradeInput } from '../services/journalService';
import { exportTradesToCsv, getNetResult, sortTradesNewestFirst } from '../utils/analytics';

interface TradesViewProps {
  accountId: string;
  currency: CurrencyCode;
  trades: Trade[];
  playbooks: Playbook[];
  onAddTrade: () => void;
  onSelectTrade: (trade: Trade) => void;
  onImportCsvTrades: (inputs: TradeInput[]) => Promise<number>;
}

export function TradesView({
  accountId,
  currency,
  trades,
  playbooks,
  onAddTrade,
  onSelectTrade,
  onImportCsvTrades,
}: TradesViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [dirFilter, setDirFilter] = useState<string>('ALL');
  const [sessionFilter, setSessionFilter] = useState<string>('ALL');
  const [playbookFilter, setPlaybookFilter] = useState<string>('ALL');
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sortTradesNewestFirst(trades).filter((t) => {
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      if (dirFilter !== 'ALL' && t.direction !== dirFilter) return false;
      if (sessionFilter !== 'ALL' && t.session !== sessionFilter) return false;
      if (playbookFilter !== 'ALL' && t.playbookId !== playbookFilter) return false;
      if (q) {
        const hay = `${t.pair} ${t.notes} ${t.playbookName} ${t.emotion} ${t.tradeDate}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [trades, search, statusFilter, dirFilter, sessionFilter, playbookFilter]);

  const filteredNet = useMemo(
    () => filtered.reduce((acc, t) => acc + (t.status !== 'Open' ? getNetResult(t) : 0), 0),
    [filtered],
  );

  const handleExport = () => {
    const csv = exportTradesToCsv(filtered);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jurnalfx-trades-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportNotice(null);

    try {
      const text = await file.text();
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length < 2) {
        setImportNotice('File CSV kosong atau tidak memiliki baris data.');
        return;
      }

      const headers = lines[0].split(',').map((h) => h.replace(/"/g, '').trim().toLowerCase());
      const idx = (names: string[]) => headers.findIndex((h) => names.some((n) => h.includes(n)));

      const iDate = idx(['tanggal', 'date']);
      const iTime = idx(['waktu', 'time']);
      const iPair = idx(['pair', 'symbol', 'instrumen']);
      const iDir = idx(['arah', 'direction', 'type']);
      const iSes = idx(['sesi', 'session']);
      const iLot = idx(['lot', 'volume', 'size']);
      const iEntry = idx(['entry', 'open']);
      const iSl = idx(['sl', 'stop']);
      const iTp = idx(['tp', 'target', 'take']);
      const iExit = idx(['exit', 'close']);
      const iComm = idx(['komisi', 'commission', 'swap']);
      const iPnl = idx(['pnl', 'profit']);
      const iRr = idx(['rr']);
      const iNotes = idx(['catatan', 'note']);

      const parsed: TradeInput[] = [];

      for (let i = 1; i < lines.length && parsed.length < 150; i++) {
        const cols = lines[i].match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || lines[i].split(',');
        const clean = (colIdx: number) =>
          colIdx >= 0 && cols[colIdx] ? cols[colIdx].replace(/^"|"$/g, '').trim() : '';

        const rawDate = clean(iDate).replace(/\./g, '-').slice(0, 10);
        const dateVal = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(rawDate)
          ? rawDate
          : new Date().toISOString().slice(0, 10);

        const rawPair = clean(iPair).toUpperCase() || 'XAUUSD';
        const rawDir = clean(iDir).toUpperCase().includes('SELL') ? 'SELL' : 'BUY';
        const rawSes = clean(iSes);
        const sessionVal: TradingSession = SESSIONS.includes(rawSes as TradingSession)
          ? (rawSes as TradingSession)
          : 'London';
        const pnlVal = Number(clean(iPnl)) || 0;
        const statusVal: TradeStatus = pnlVal > 0 ? 'Profit' : pnlVal < 0 ? 'Loss' : 'BEP';

        parsed.push({
          accountId,
          pair: rawPair,
          direction: rawDir as TradeDirection,
          session: sessionVal,
          tradeDate: dateVal,
          tradeTime: clean(iTime).slice(0, 5) || '12:00',
          lotSize: Number(clean(iLot)) || 0.1,
          entryPrice: Number(clean(iEntry)) || 0,
          stopLoss: Number(clean(iSl)) || 0,
          takeProfit: Number(clean(iTp)) || 0,
          exitPrice: Number(clean(iExit)) || 0,
          commission: Number(clean(iComm)) || 0,
          pnl: pnlVal,
          rr: Number(clean(iRr)) || 0,
          status: statusVal,
          playbookId: '',
          playbookName: '',
          emotion: 'Disiplin',
          followedPlan: true,
          screenshotUrl: '',
          notes: clean(iNotes),
        });
      }

      if (parsed.length === 0) {
        setImportNotice('Tidak ada baris valid yang dapat diimpor.');
        return;
      }

      const count = await onImportCsvTrades(parsed);
      setImportNotice(`Berhasil mengimpor ${count} transaksi dari CSV.`);
    } catch {
      setImportNotice('Gagal membaca file CSV. Pastikan format sesuai header kolom.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari pair, playbook, emosi, catatan..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={(e) => void handleImportFile(e)}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" />
              Impor CSV
            </button>
            <button
              type="button"
              onClick={handleExport}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              Ekspor CSV
            </button>
            <button
              type="button"
              onClick={onAddTrade}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Trade
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-slate-700 dark:text-slate-200"
          >
            <option value="ALL">Semua Status</option>
            {TRADE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={dirFilter}
            onChange={(e) => setDirFilter(e.target.value)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-slate-700 dark:text-slate-200"
          >
            <option value="ALL">Semua Arah</option>
            {DIRECTIONS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            value={sessionFilter}
            onChange={(e) => setSessionFilter(e.target.value)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-slate-700 dark:text-slate-200"
          >
            <option value="ALL">Semua Sesi</option>
            {SESSIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={playbookFilter}
            onChange={(e) => setPlaybookFilter(e.target.value)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-slate-700 dark:text-slate-200"
          >
            <option value="ALL">Semua Playbook</option>
            {playbooks.map((pb) => (
              <option key={pb.id} value={pb.id}>
                {pb.name}
              </option>
            ))}
          </select>

          <div className="ml-auto flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="tabular-nums">{filtered.length} transaksi</span>
            <span aria-hidden="true">·</span>
            <span
              className={`font-mono font-semibold tabular-nums ${
                filteredNet > 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : filteredNet < 0
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {formatMoney(filteredNet, currency, true)}
            </span>
          </div>
        </div>

        {importNotice && (
          <p className="text-xs font-medium text-blue-600 dark:text-blue-400">{importNotice}</p>
        )}
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {trades.length === 0
                ? 'Belum ada transaksi di akun ini.'
                : 'Tidak ada transaksi yang cocok dengan filter saat ini.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3">Tanggal</th>
                  <th className="px-4 py-3">Pair</th>
                  <th className="px-4 py-3">Arah</th>
                  <th className="px-4 py-3">Sesi</th>
                  <th className="px-4 py-3 text-right">Lot</th>
                  <th className="px-4 py-3">Playbook</th>
                  <th className="px-4 py-3">Emosi</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">RR</th>
                  <th className="px-5 py-3 text-right">Net PnL</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/70">
                {filtered.map((t) => {
                  const net = getNetResult(t);
                  return (
                    <tr
                      key={t.id}
                      onClick={() => onSelectTrade(t)}
                      className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="px-5 py-3 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {t.tradeDate} <span className="text-slate-400 dark:text-slate-500">{t.tradeTime}</span>
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                        {t.pair}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold whitespace-nowrap">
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
                        {t.lotSize}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700 dark:text-slate-300 max-w-[160px] truncate">
                        {t.playbookName || '—'}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {t.emotion}
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {t.status}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {t.rr}R
                      </td>
                      <td
                        className={`px-5 py-3 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap ${
                          net > 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : net < 0
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {formatMoney(net, currency, true)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
