import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Activity,
  BarChart3,
  BookOpen,
  Calculator,
  Calendar,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  Menu,
  Moon,
  Plus,
  Sun,
  Wallet,
  X,
} from 'lucide-react';
import { auth, signInWithGoogle, signOutUser } from './lib/firebase';
import {
  clearAllAccountTrades,
  createAccount,
  createPlaybook,
  createTrade,
  deleteAccountAndTrades,
  deletePlaybook,
  deleteTrade,
  ensureUserProfile,
  fetchAccounts,
  fetchDailyNotes,
  fetchPlaybooks,
  fetchTrades,
  importTradesBatch,
  saveDailyNote,
  seedSampleWorkspace,
  updateAccount,
  updatePlaybook,
  updateTrade,
  updateUserProfile,
  type AccountInput,
  type DailyNoteInput,
  type PlaybookInput,
  type TradeInput,
} from './services/journalService';
import type {
  ActiveTab,
  DailyNote,
  Playbook,
  ThemeMode,
  Trade,
  TradingAccount,
  UserProfile,
} from './types/journal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPage } from './components/LandingPage';
import { DashboardView } from './components/DashboardView';
import { TradesView } from './components/TradesView';
import { CalendarView } from './components/CalendarView';
import { AnalyticsView } from './components/AnalyticsView';
import { SimulationView } from './components/SimulationView';
import { PlaybooksView } from './components/PlaybooksView';
import { CalculatorView } from './components/CalculatorView';
import { AccountsView } from './components/AccountsView';
import { AccountModal } from './components/AccountModal';
import { TradeModal } from './components/TradeModal';
import { TradeDetailDrawer } from './components/TradeDetailDrawer';
import { ConfirmModal } from './components/ConfirmModal';

const NAV_ITEMS: { id: ActiveTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dasbor', icon: LayoutDashboard },
  { id: 'trades', label: 'Log Transaksi', icon: ListOrdered },
  { id: 'calendar', label: 'Kalender PnL', icon: Calendar },
  { id: 'analytics', label: 'Analitik', icon: BarChart3 },
  { id: 'simulation', label: 'Simulasi', icon: Activity },
  { id: 'playbooks', label: 'Playbook', icon: BookOpen },
  { id: 'calculator', label: 'Kalkulator', icon: Calculator },
  { id: 'accounts', label: 'Akun & Setelan', icon: Wallet },
];

const TAB_TITLES: Record<ActiveTab, string> = {
  dashboard: 'Dasbor Performa',
  trades: 'Log Transaksi',
  calendar: 'Kalender PnL',
  analytics: 'Analitik Mendalam',
  simulation: 'Simulasi Strategi',
  playbooks: 'Playbook & Strategi',
  calculator: 'Kalkulator Risiko',
  accounts: 'Akun & Pengaturan',
};

function JournalApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('jurnalfx_theme');
    return saved === 'light' ? 'light' : 'dark';
  });

  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [loadingData, setLoadingData] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [accounts, setAccounts] = useState<TradingAccount[]>([]);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [playbooks, setPlaybooks] = useState<Playbook[]>([]);
  const [dailyNotes, setDailyNotes] = useState<DailyNote[]>([]);
  const [activeAccountId, setActiveAccountId] = useState('');

  // Modals & Drawers
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<TradingAccount | null>(null);
  const [tradeModalOpen, setTradeModalOpen] = useState(false);
  const [editingTrade, setEditingTrade] = useState<Trade | null>(null);
  const [savingTrade, setSavingTrade] = useState(false);
  const [selectedTrade, setSelectedTrade] = useState<Trade | null>(null);
  const [seeding, setSeeding] = useState(false);

  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    destructive?: boolean;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  // Sync theme to <html> class
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('jurnalfx_theme', theme);
  }, [theme]);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const loadWorkspace = useCallback(async (uid: string, name: string) => {
    setLoadingData(true);
    try {
      const [prof, accList, trdList, pbList, noteList] = await Promise.all([
        ensureUserProfile(uid, name),
        fetchAccounts(uid),
        fetchTrades(uid),
        fetchPlaybooks(uid),
        fetchDailyNotes(uid),
      ]);

      setProfile(prof);
      if (prof.theme === 'dark' || prof.theme === 'light') {
        setTheme(prof.theme);
      }

      let resolvedAccounts = accList;
      if (resolvedAccounts.length === 0) {
        const defaultId = await createAccount(uid, {
          name: 'Akun Utama',
          broker: '',
          type: 'live',
          currency: prof.defaultCurrency || 'USD',
          initialBalance: 0,
          dailyLossLimitPct: 5,
          maxDrawdownPct: 10,
          profitTargetPct: 10,
          isArchived: false,
        });
        resolvedAccounts = await fetchAccounts(uid);
        setActiveAccountId(defaultId);
      } else {
        const savedAcc = localStorage.getItem(`jurnalfx_acc_${uid}`);
        const match = resolvedAccounts.find((a) => a.id === savedAcc);
        setActiveAccountId(match ? match.id : resolvedAccounts[0].id);
      }

      setAccounts(resolvedAccounts);
      setTrades(trdList);
      setPlaybooks(pbList);
      setDailyNotes(noteList);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setProfile(null);
      setAccounts([]);
      setTrades([]);
      setPlaybooks([]);
      setDailyNotes([]);
      return;
    }
    void loadWorkspace(user.uid, user.displayName || 'Trader');
  }, [authReady, user, loadWorkspace]);

  const activeAccount = useMemo(
    () => accounts.find((a) => a.id === activeAccountId) || accounts[0] || null,
    [accounts, activeAccountId],
  );

  const accountTrades = useMemo(
    () => (activeAccount ? trades.filter((t) => t.accountId === activeAccount.id) : []),
    [trades, activeAccount],
  );

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      const msg = err instanceof Error ? err.message : '';
      const currentHost = window.location.hostname;

      if (code === 'auth/popup-closed-by-user' || msg.includes('popup-closed-by-user')) {
        return;
      }

      if (code === 'auth/unauthorized-domain') {
        setAuthError(
          `Domain "${currentHost}" belum diizinkan di Firebase. Tambahkan persis "${currentHost}" (tanpa https://) di Firebase Console → Authentication → Settings → Authorized domains.`,
        );
      } else if (code === 'auth/operation-not-allowed' || code === 'auth/configuration-not-found') {
        setAuthError(
          `Login Google belum diaktifkan di Firebase (${code}). Buka Authentication → Sign-in method → aktifkan Google lalu klik Simpan.`,
        );
      } else if (code === 'auth/popup-blocked') {
        setAuthError(
          'Pop-up login diblokir browser. Izinkan pop-up untuk situs ini lalu coba lagi.',
        );
      } else if (code === 'auth/cancelled-popup-request') {
        setAuthError('Permintaan login sebelumnya dibatalkan. Silakan klik masuk sekali lagi.');
      } else {
        setAuthError(
          `Gagal masuk dengan Google${code ? ` (${code})` : ''}: ${msg || 'Cek konsol browser dan pengaturan Firebase Authentication.'}`,
        );
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleToggleTheme = () => {
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    if (user && profile) {
      setProfile({ ...profile, theme: next });
      void updateUserProfile(user.uid, profile, { theme: next });
    }
  };

  const handleSelectActiveAccount = (id: string) => {
    setActiveAccountId(id);
    if (user) {
      localStorage.setItem(`jurnalfx_acc_${user.uid}`, id);
    }
  };

  // CRUD handlers
  const handleSaveTrade = async (input: TradeInput, tradeId?: string) => {
    if (!user) return;
    setSavingTrade(true);
    try {
      if (tradeId) {
        await updateTrade(user.uid, tradeId, input);
      } else {
        await createTrade(user.uid, input);
      }
      const next = await fetchTrades(user.uid);
      setTrades(next);
      if (tradeId && selectedTrade?.id === tradeId) {
        setSelectedTrade(next.find((t) => t.id === tradeId) || null);
      }
    } finally {
      setSavingTrade(false);
    }
  };

  const handleImportCsvTrades = async (inputs: TradeInput[]): Promise<number> => {
    if (!user) return 0;
    const count = await importTradesBatch(user.uid, inputs);
    setTrades(await fetchTrades(user.uid));
    return count;
  };

  const requestDeleteTrade = (trade: Trade) => {
    if (!user) return;
    setConfirmState({
      open: true,
      title: `Hapus transaksi ${trade.pair}?`,
      description: 'Catatan transaksi ini akan dihapus secara permanen dari jurnal Anda.',
      confirmLabel: 'Hapus',
      destructive: true,
      onConfirm: async () => {
        await deleteTrade(user.uid, trade.id);
        setTrades((prev) => prev.filter((t) => t.id !== trade.id));
        setSelectedTrade(null);
      },
    });
  };

  const handleSavePlaybook = async (input: PlaybookInput, playbookId?: string) => {
    if (!user) return;
    if (playbookId) {
      await updatePlaybook(user.uid, playbookId, input);
    } else {
      await createPlaybook(user.uid, input);
    }
    setPlaybooks(await fetchPlaybooks(user.uid));
  };

  const requestDeletePlaybook = (pb: Playbook) => {
    if (!user) return;
    setConfirmState({
      open: true,
      title: `Hapus playbook "${pb.name}"?`,
      description: 'Riwayat transaksi Anda tidak akan terhapus, hanya tautan strategi ini yang dilepas.',
      confirmLabel: 'Hapus Playbook',
      destructive: true,
      onConfirm: async () => {
        await deletePlaybook(user.uid, pb.id);
        setPlaybooks((prev) => prev.filter((p) => p.id !== pb.id));
      },
    });
  };

  const handleSaveDailyNote = async (input: DailyNoteInput, existsAlready: boolean) => {
    if (!user) return;
    await saveDailyNote(user.uid, input, existsAlready);
    setDailyNotes(await fetchDailyNotes(user.uid));
  };

  const handleSaveAccount = async (input: AccountInput, accountId?: string) => {
    if (!user) return;
    if (accountId) {
      await updateAccount(user.uid, accountId, input);
      setAccounts(await fetchAccounts(user.uid));
    } else {
      const id = await createAccount(user.uid, input);
      setAccounts(await fetchAccounts(user.uid));
      handleSelectActiveAccount(id);
    }
  };

  const requestDeleteAccount = (acc: TradingAccount) => {
    if (!user) return;
    const accTrades = trades.filter((t) => t.accountId === acc.id);
    setConfirmState({
      open: true,
      title: `Hapus akun "${acc.name}"?`,
      description: `Tindakan ini akan menghapus akun beserta ${accTrades.length} transaksi di dalamnya secara permanen.`,
      confirmLabel: 'Hapus Akun',
      destructive: true,
      onConfirm: async () => {
        await deleteAccountAndTrades(user.uid, acc.id, accTrades);
        const remaining = await fetchAccounts(user.uid);
        setAccounts(remaining);
        setTrades((prev) => prev.filter((t) => t.accountId !== acc.id));
        if (activeAccountId === acc.id && remaining[0]) {
          handleSelectActiveAccount(remaining[0].id);
        }
      },
    });
  };

  const requestClearAccountTrades = (acc: TradingAccount) => {
    if (!user) return;
    const accTrades = trades.filter((t) => t.accountId === acc.id);
    setConfirmState({
      open: true,
      title: `Kosongkan log transaksi "${acc.name}"?`,
      description: `Seluruh ${accTrades.length} transaksi pada akun ini akan dihapus permanen. Pengaturan akun tetap tersimpan.`,
      confirmLabel: 'Kosongkan Log',
      destructive: true,
      onConfirm: async () => {
        await clearAllAccountTrades(user.uid, accTrades);
        setTrades((prev) => prev.filter((t) => t.accountId !== acc.id));
      },
    });
  };

  const handleSaveProfile = async (
    patch: Partial<Pick<UserProfile, 'displayName' | 'defaultCurrency' | 'defaultRiskPct'>>,
  ) => {
    if (!user || !profile) return;
    await updateUserProfile(user.uid, profile, patch);
    setProfile({ ...profile, ...patch });
  };

  const handleSeedSample = async () => {
    if (!user || !activeAccount) return;
    setSeeding(true);
    try {
      await seedSampleWorkspace(user.uid, activeAccount.id);
      const [trdList, pbList] = await Promise.all([
        fetchTrades(user.uid),
        fetchPlaybooks(user.uid),
      ]);
      setTrades(trdList);
      setPlaybooks(pbList);
    } finally {
      setSeeding(false);
    }
  };

  const runConfirm = async () => {
    if (!confirmState) return;
    setConfirmLoading(true);
    try {
      await confirmState.onConfirm();
      setConfirmState(null);
    } finally {
      setConfirmLoading(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0B0F19]">
        <div className="text-center">
          <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600 dark:border-slate-700 dark:border-t-blue-400" />
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">Memuat JurnalFX Pro...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <LandingPage
        onSignIn={handleSignIn}
        signingIn={signingIn}
        authError={authError}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />
    );
  }

  const avatarLetter = (profile?.displayName || user.displayName || 'T').charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#0B0F19] dark:text-slate-100 flex">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1422] flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/src/assets/images/trader_logo_1798299489692.jpg"
              alt="Logo JurnalFX Pro"
              referrerPolicy="no-referrer"
              className="h-8 w-8 rounded-lg object-cover border border-slate-700/60 shrink-0"
            />
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
              JurnalFX Pro
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-slate-500 lg:hidden"
            aria-label="Tutup menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Account Selector + Quick Add Account */}
        {accounts.length > 0 && (
          <div className="border-b border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
            <label className="block">
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Akun Aktif
              </span>
              <select
                value={activeAccount?.id || ''}
                onChange={(e) => handleSelectActiveAccount(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-2 text-xs font-medium text-slate-900 dark:text-slate-100"
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} ({acc.currency})
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={() => {
                setEditingAccount(null);
                setAccountModalOpen(true);
                setSidebarOpen(false);
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-blue-500 hover:text-blue-600 dark:hover:border-blue-400 dark:hover:text-blue-400 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Akun
            </button>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 space-y-1 p-3 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-600/10 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* User Footer */}
        <div className="border-t border-slate-200 dark:border-slate-800 p-4 space-y-3">
          <div className="flex items-center gap-3">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={profile?.displayName || 'Trader'}
                referrerPolicy="no-referrer"
                className="h-9 w-9 rounded-full object-cover border border-slate-200 dark:border-slate-700"
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-xs font-semibold text-white">
                {avatarLetter}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                {profile?.displayName || user.displayName || 'Trader'}
              </p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {user.email}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void signOutUser()}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            Keluar
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0B0F19]/90 backdrop-blur-md px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
              aria-label="Buka navigasi"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white truncate">
              {TAB_TITLES[activeTab]}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleTheme}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label={theme === 'dark' ? 'Mode terang' : 'Mode gelap'}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingTrade(null);
                setTradeModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              Catat Trade
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {loadingData || !activeAccount ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 animate-pulse">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-28 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]"
                />
              ))}
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <DashboardView
                  account={activeAccount}
                  trades={accountTrades}
                  onAddTrade={() => {
                    setEditingTrade(null);
                    setTradeModalOpen(true);
                  }}
                  onEditAccount={(acc) => {
                    setEditingAccount(acc);
                    setAccountModalOpen(true);
                  }}
                  onSelectTrade={setSelectedTrade}
                  onGoToTrades={() => setActiveTab('trades')}
                  onSeedSample={handleSeedSample}
                  seeding={seeding}
                />
              )}

              {activeTab === 'trades' && (
                <TradesView
                  accountId={activeAccount.id}
                  currency={activeAccount.currency}
                  trades={accountTrades}
                  playbooks={playbooks}
                  onAddTrade={() => {
                    setEditingTrade(null);
                    setTradeModalOpen(true);
                  }}
                  onSelectTrade={setSelectedTrade}
                  onImportCsvTrades={handleImportCsvTrades}
                />
              )}

              {activeTab === 'calendar' && (
                <CalendarView
                  currency={activeAccount.currency}
                  trades={accountTrades}
                  dailyNotes={dailyNotes}
                  onSelectTrade={setSelectedTrade}
                  onSaveDailyNote={handleSaveDailyNote}
                />
              )}

              {activeTab === 'analytics' && (
                <AnalyticsView
                  currency={activeAccount.currency}
                  initialBalance={activeAccount.initialBalance}
                  trades={accountTrades}
                />
              )}

              {activeTab === 'simulation' && (
                <SimulationView
                  defaultBalance={activeAccount.initialBalance}
                  defaultRiskPct={profile?.defaultRiskPct ?? 1}
                  defaultCurrency={activeAccount.currency}
                />
              )}

              {activeTab === 'playbooks' && (
                <PlaybooksView
                  currency={activeAccount.currency}
                  playbooks={playbooks}
                  trades={accountTrades}
                  onSavePlaybook={handleSavePlaybook}
                  onDeletePlaybook={requestDeletePlaybook}
                />
              )}

              {activeTab === 'calculator' && (
                <CalculatorView
                  defaultBalance={activeAccount.initialBalance}
                  defaultRiskPct={profile?.defaultRiskPct ?? 1}
                  currency={activeAccount.currency}
                />
              )}

              {activeTab === 'accounts' && (
                <AccountsView
                  profile={profile}
                  accounts={accounts}
                  trades={trades}
                  activeAccountId={activeAccount.id}
                  theme={theme}
                  onToggleTheme={handleToggleTheme}
                  onSelectActiveAccount={handleSelectActiveAccount}
                  onAddAccount={() => {
                    setEditingAccount(null);
                    setAccountModalOpen(true);
                  }}
                  onEditAccount={(acc) => {
                    setEditingAccount(acc);
                    setAccountModalOpen(true);
                  }}
                  onDeleteAccount={requestDeleteAccount}
                  onClearAccountTrades={requestClearAccountTrades}
                  onSaveProfile={handleSaveProfile}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Add/Edit Account Modal (accessible from sidebar, dashboard & accounts view) */}
      <AccountModal
        open={accountModalOpen}
        defaultCurrency={profile?.defaultCurrency || 'USD'}
        editingAccount={editingAccount}
        onClose={() => {
          setAccountModalOpen(false);
          setEditingAccount(null);
        }}
        onSave={handleSaveAccount}
      />

      {/* Add/Edit Trade Modal */}
      <TradeModal
        open={tradeModalOpen}
        accounts={accounts}
        playbooks={playbooks}
        defaultAccountId={activeAccount?.id || ''}
        editingTrade={editingTrade}
        saving={savingTrade}
        onClose={() => {
          setTradeModalOpen(false);
          setEditingTrade(null);
        }}
        onSave={handleSaveTrade}
      />

      {/* Trade Detail Drawer */}
      <TradeDetailDrawer
        trade={selectedTrade}
        currency={
          accounts.find((a) => a.id === selectedTrade?.accountId)?.currency ||
          activeAccount?.currency ||
          'USD'
        }
        accountName={
          accounts.find((a) => a.id === selectedTrade?.accountId)?.name ||
          activeAccount?.name ||
          ''
        }
        onClose={() => setSelectedTrade(null)}
        onEdit={(trade) => {
          setSelectedTrade(null);
          setEditingTrade(trade);
          setTradeModalOpen(true);
        }}
        onDelete={requestDeleteTrade}
      />

      {/* Custom Confirm Modal */}
      <ConfirmModal
        open={Boolean(confirmState?.open)}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        confirmLabel={confirmState?.confirmLabel}
        destructive={confirmState?.destructive}
        loading={confirmLoading}
        onConfirm={() => void runConfirm()}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <JournalApp />
    </ErrorBoundary>
  );
}
