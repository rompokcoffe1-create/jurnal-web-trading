import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  FIELD_LIMITS,
  getTodayIso,
  type CurrencyCode,
  type DailyNote,
  type Playbook,
  type ThemeMode,
  type Trade,
  type TradingAccount,
  type UserProfile,
} from '../types/journal';

function clampStr(value: string, max: number): string {
  return value.trim().slice(0, max);
}

function safeNum(value: number, min = -1e10, max = 1e10): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.min(max, Math.max(min, n));
}

function safeUrl(value: string): string {
  const t = value.trim().slice(0, FIELD_LIMITS.screenshotUrlMax);
  if (!t) return '';
  return /^https:\/\/.+/.test(t) ? t : '';
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

// --- User Profile ---
export async function ensureUserProfile(
  uid: string,
  displayName: string,
): Promise<UserProfile> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const payload = {
      ownerId: uid,
      displayName: clampStr(displayName || 'Trader', FIELD_LIMITS.displayNameMax) || 'Trader',
      defaultCurrency: 'USD' as CurrencyCode,
      theme: 'dark' as ThemeMode,
      defaultRiskPct: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    return {
      ownerId: uid,
      displayName: payload.displayName,
      defaultCurrency: payload.defaultCurrency,
      theme: payload.theme,
      defaultRiskPct: payload.defaultRiskPct,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  existing: UserProfile,
  patch: Partial<Pick<UserProfile, 'displayName' | 'defaultCurrency' | 'theme' | 'defaultRiskPct'>>,
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    await updateDoc(ref, {
      displayName: clampStr(patch.displayName ?? existing.displayName, FIELD_LIMITS.displayNameMax) || 'Trader',
      defaultCurrency: patch.defaultCurrency ?? existing.defaultCurrency,
      theme: patch.theme ?? existing.theme,
      defaultRiskPct: safeNum(patch.defaultRiskPct ?? existing.defaultRiskPct, 0.05, 10),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Trading Accounts ---
export async function fetchAccounts(uid: string): Promise<TradingAccount[]> {
  const path = `users/${uid}/accounts`;
  try {
    const q = query(
      collection(db, 'users', uid, 'accounts'),
      where('ownerId', '==', uid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TradingAccount, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export type AccountInput = Omit<TradingAccount, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>;

export async function createAccount(uid: string, input: AccountInput): Promise<string> {
  const id = makeDocId('acc');
  const path = `users/${uid}/accounts/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'accounts', id), {
      ownerId: uid,
      name: clampStr(input.name, FIELD_LIMITS.accountNameMax) || 'Akun Trading',
      broker: clampStr(input.broker, FIELD_LIMITS.brokerMax),
      type: input.type,
      currency: input.currency,
      initialBalance: safeNum(input.initialBalance, 0, 100000000000),
      dailyLossLimitPct: safeNum(input.dailyLossLimitPct, 0, 100),
      maxDrawdownPct: safeNum(input.maxDrawdownPct, 0, 100),
      profitTargetPct: safeNum(input.profitTargetPct, 0, 1000),
      isArchived: Boolean(input.isArchived),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAccount(
  uid: string,
  accountId: string,
  input: AccountInput,
): Promise<void> {
  const path = `users/${uid}/accounts/${accountId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'accounts', accountId), {
      name: clampStr(input.name, FIELD_LIMITS.accountNameMax) || 'Akun Trading',
      broker: clampStr(input.broker, FIELD_LIMITS.brokerMax),
      type: input.type,
      currency: input.currency,
      initialBalance: safeNum(input.initialBalance, 0, 100000000000),
      dailyLossLimitPct: safeNum(input.dailyLossLimitPct, 0, 100),
      maxDrawdownPct: safeNum(input.maxDrawdownPct, 0, 100),
      profitTargetPct: safeNum(input.profitTargetPct, 0, 1000),
      isArchived: Boolean(input.isArchived),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAccountAndTrades(uid: string, accountId: string, accountTrades: Trade[]): Promise<void> {
  const path = `users/${uid}/accounts/${accountId}`;
  try {
    // Delete associated trades in batches (<= 400 ops each) then account
    const chunkSize = 400;
    for (let i = 0; i < accountTrades.length; i += chunkSize) {
      const batch = writeBatch(db);
      accountTrades.slice(i, i + chunkSize).forEach((t) => {
        batch.delete(doc(db, 'users', uid, 'trades', t.id));
      });
      await batch.commit();
    }
    await deleteDoc(doc(db, 'users', uid, 'accounts', accountId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Trades ---
export async function fetchTrades(uid: string): Promise<Trade[]> {
  const path = `users/${uid}/trades`;
  try {
    const q = query(
      collection(db, 'users', uid, 'trades'),
      where('ownerId', '==', uid),
      limit(500),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Trade, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export type TradeInput = Omit<Trade, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>;

function sanitizeTradePayload(uid: string, input: TradeInput) {
  return {
    ownerId: uid,
    accountId: clampStr(input.accountId, 128),
    pair: clampStr(input.pair.toUpperCase(), FIELD_LIMITS.pairMax) || 'XAUUSD',
    direction: input.direction,
    session: input.session,
    tradeDate: FIELD_LIMITS.datePattern.test(input.tradeDate) ? input.tradeDate : getTodayIso(),
    tradeTime: clampStr(input.tradeTime, FIELD_LIMITS.tradeTimeMax),
    lotSize: safeNum(input.lotSize, 0, 10000),
    entryPrice: safeNum(input.entryPrice, 0, 10000000),
    stopLoss: safeNum(input.stopLoss, 0, 10000000),
    takeProfit: safeNum(input.takeProfit, 0, 10000000),
    exitPrice: safeNum(input.exitPrice, 0, 10000000),
    commission: safeNum(input.commission, -10000000, 10000000),
    pnl: safeNum(input.pnl, -10000000000, 10000000000),
    rr: safeNum(input.rr, -100, 500),
    status: input.status,
    playbookId: clampStr(input.playbookId, 128),
    playbookName: clampStr(input.playbookName, FIELD_LIMITS.playbookNameMax),
    emotion: input.emotion,
    followedPlan: Boolean(input.followedPlan),
    screenshotUrl: safeUrl(input.screenshotUrl),
    notes: clampStr(input.notes, FIELD_LIMITS.tradeNotesMax),
  };
}

export async function createTrade(uid: string, input: TradeInput): Promise<string> {
  const id = makeDocId('trd');
  const path = `users/${uid}/trades/${id}`;
  try {
    const clean = sanitizeTradePayload(uid, input);
    await setDoc(doc(db, 'users', uid, 'trades', id), {
      ...clean,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTrade(uid: string, tradeId: string, input: TradeInput): Promise<void> {
  const path = `users/${uid}/trades/${tradeId}`;
  try {
    const { ownerId: _ignored, ...clean } = sanitizeTradePayload(uid, input);
    void _ignored;
    await updateDoc(doc(db, 'users', uid, 'trades', tradeId), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTrade(uid: string, tradeId: string): Promise<void> {
  const path = `users/${uid}/trades/${tradeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'trades', tradeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function importTradesBatch(uid: string, inputs: TradeInput[]): Promise<number> {
  const path = `users/${uid}/trades`;
  try {
    const limited = inputs.slice(0, 150);
    const batch = writeBatch(db);
    limited.forEach((input) => {
      const id = makeDocId('imp');
      const clean = sanitizeTradePayload(uid, input);
      batch.set(doc(db, 'users', uid, 'trades', id), {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
    return limited.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Playbooks ---
export async function fetchPlaybooks(uid: string): Promise<Playbook[]> {
  const path = `users/${uid}/playbooks`;
  try {
    const q = query(
      collection(db, 'users', uid, 'playbooks'),
      where('ownerId', '==', uid),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Playbook, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export type PlaybookInput = Omit<Playbook, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>;

function sanitizeRules(rules: string[]): string[] {
  return rules
    .map((r) => clampStr(r, FIELD_LIMITS.playbookRuleMax))
    .filter(Boolean)
    .slice(0, FIELD_LIMITS.playbookRulesCountMax);
}

export async function createPlaybook(uid: string, input: PlaybookInput): Promise<string> {
  const id = makeDocId('pbk');
  const path = `users/${uid}/playbooks/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'playbooks', id), {
      ownerId: uid,
      name: clampStr(input.name, FIELD_LIMITS.playbookNameMax) || 'Setup Baru',
      timeframe: clampStr(input.timeframe, FIELD_LIMITS.timeframeMax),
      targetRr: safeNum(input.targetRr, 0, 100),
      description: clampStr(input.description, FIELD_LIMITS.playbookDescMax),
      rules: sanitizeRules(input.rules),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePlaybook(
  uid: string,
  playbookId: string,
  input: PlaybookInput,
): Promise<void> {
  const path = `users/${uid}/playbooks/${playbookId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'playbooks', playbookId), {
      name: clampStr(input.name, FIELD_LIMITS.playbookNameMax) || 'Setup Baru',
      timeframe: clampStr(input.timeframe, FIELD_LIMITS.timeframeMax),
      targetRr: safeNum(input.targetRr, 0, 100),
      description: clampStr(input.description, FIELD_LIMITS.playbookDescMax),
      rules: sanitizeRules(input.rules),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePlaybook(uid: string, playbookId: string): Promise<void> {
  const path = `users/${uid}/playbooks/${playbookId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'playbooks', playbookId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Daily Notes ---
export async function fetchDailyNotes(uid: string): Promise<DailyNote[]> {
  const path = `users/${uid}/dailyNotes`;
  try {
    const q = query(
      collection(db, 'users', uid, 'dailyNotes'),
      where('ownerId', '==', uid),
      limit(180),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DailyNote, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export type DailyNoteInput = Omit<DailyNote, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>;

export async function saveDailyNote(uid: string, input: DailyNoteInput, existsAlready: boolean): Promise<void> {
  const dateId = FIELD_LIMITS.datePattern.test(input.date) ? input.date : getTodayIso();
  const path = `users/${uid}/dailyNotes/${dateId}`;
  try {
    const ref = doc(db, 'users', uid, 'dailyNotes', dateId);
    const common = {
      bias: input.bias,
      mood: input.mood,
      disciplineRating: Math.min(5, Math.max(1, Math.round(Number(input.disciplineRating) || 3))),
      preMarketPlan: clampStr(input.preMarketPlan, FIELD_LIMITS.dailyNoteFieldMax),
      postMarketReview: clampStr(input.postMarketReview, FIELD_LIMITS.dailyNoteFieldMax),
      lessonLearned: clampStr(input.lessonLearned, FIELD_LIMITS.dailyNoteFieldMax),
      updatedAt: serverTimestamp(),
    };
    if (existsAlready) {
      await updateDoc(ref, common);
    } else {
      await setDoc(ref, {
        ownerId: uid,
        date: dateId,
        ...common,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Explicit User-Triggered Sample Seeder (<= 8 docs, never auto-run on mount) ---
export async function seedSampleWorkspace(uid: string, accountId: string): Promise<void> {
  const path = `users/${uid}/trades`;
  const daysAgo = (n: number) => {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  try {
    const batch = writeBatch(db);
    const pb1Id = makeDocId('pbk');
    const pb2Id = makeDocId('pbk');

    batch.set(doc(db, 'users', uid, 'playbooks', pb1Id), {
      ownerId: uid,
      name: 'SMC Liquidity Sweep NY',
      timeframe: 'M15',
      targetRr: 2.5,
      description: 'Menunggu sapuan likuiditas sesi London/Asia di awal sesi New York diikuti Break of Structure.',
      rules: [
        'Tandai high/low sesi London sebagai target likuiditas',
        'Tunggu konfirmasi MSS / BOS di M15 atau M5',
        'Entry di FVG atau Order Block segar setelah displacement',
        'Maksimal risiko 1% per posisi',
      ],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'users', uid, 'playbooks', pb2Id), {
      ownerId: uid,
      name: 'Breakout Retest London',
      timeframe: 'H1',
      targetRr: 2,
      description: 'Setup momentum breakout dari range Asia saat pembukaan pasar London.',
      rules: [
        'Range Asia jelas dan tidak terlalu lebar',
        'Candle H1 close tegas di luar range Asia',
        'Entry saat retest area breakout dengan rejection wick',
      ],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const sampleTrades: TradeInput[] = [
      {
        accountId,
        pair: 'XAUUSD',
        direction: 'BUY',
        session: 'New York',
        tradeDate: daysAgo(12),
        tradeTime: '20:15',
        lotSize: 0.4,
        entryPrice: 2642.5,
        stopLoss: 2637.5,
        takeProfit: 2655,
        exitPrice: 2654.8,
        commission: -2.8,
        pnl: 492,
        rr: 2.46,
        status: 'Profit',
        playbookId: pb1Id,
        playbookName: 'SMC Liquidity Sweep NY',
        emotion: 'Disiplin',
        followedPlan: true,
        screenshotUrl: '',
        notes: 'Sapuan low London sangat bersih, displacement kuat ke atas.',
      },
      {
        accountId,
        pair: 'EURUSD',
        direction: 'SELL',
        session: 'London',
        tradeDate: daysAgo(10),
        tradeTime: '14:40',
        lotSize: 1.0,
        entryPrice: 1.0865,
        stopLoss: 1.0885,
        takeProfit: 1.0825,
        exitPrice: 1.0885,
        commission: -7,
        pnl: -200,
        rr: -1,
        status: 'Loss',
        playbookId: pb2Id,
        playbookName: 'Breakout Retest London',
        emotion: 'FOMO',
        followedPlan: false,
        screenshotUrl: '',
        notes: 'Terlalu cepat entry sebelum candle H1 benar-benar close.',
      },
      {
        accountId,
        pair: 'XAUUSD',
        direction: 'SELL',
        session: 'London',
        tradeDate: daysAgo(8),
        tradeTime: '15:20',
        lotSize: 0.35,
        entryPrice: 2668.2,
        stopLoss: 2673.2,
        takeProfit: 2655.7,
        exitPrice: 2655.8,
        commission: -2.45,
        pnl: 434,
        rr: 2.48,
        status: 'Profit',
        playbookId: pb1Id,
        playbookName: 'SMC Liquidity Sweep NY',
        emotion: 'Tenang',
        followedPlan: true,
        screenshotUrl: '',
        notes: 'Menunggu konfirmasi M15 membuat eksekusi jauh lebih presisi.',
      },
      {
        accountId,
        pair: 'GBPUSD',
        direction: 'BUY',
        session: 'Overlap',
        tradeDate: daysAgo(5),
        tradeTime: '19:30',
        lotSize: 0.8,
        entryPrice: 1.2695,
        stopLoss: 1.267,
        takeProfit: 1.2745,
        exitPrice: 1.2696,
        commission: -5.6,
        pnl: 8,
        rr: 0.04,
        status: 'BEP',
        playbookId: pb2Id,
        playbookName: 'Breakout Retest London',
        emotion: 'Tenang',
        followedPlan: true,
        screenshotUrl: '',
        notes: 'SL digeser ke BEP menjelang rilis data US, tersentuh tipis.',
      },
      {
        accountId,
        pair: 'USDJPY',
        direction: 'BUY',
        session: 'Asia',
        tradeDate: daysAgo(3),
        tradeTime: '09:10',
        lotSize: 1.0,
        entryPrice: 154.2,
        stopLoss: 153.9,
        takeProfit: 154.95,
        exitPrice: 153.9,
        commission: -6,
        pnl: -193,
        rr: -1,
        status: 'Loss',
        playbookId: pb2Id,
        playbookName: 'Breakout Retest London',
        emotion: 'Ragu',
        followedPlan: false,
        screenshotUrl: '',
        notes: 'Volume sesi Asia masih rendah, tidak cocok untuk breakout.',
      },
      {
        accountId,
        pair: 'XAUUSD',
        direction: 'BUY',
        session: 'New York',
        tradeDate: daysAgo(1),
        tradeTime: '20:05',
        lotSize: 0.5,
        entryPrice: 2651.0,
        stopLoss: 2647.0,
        takeProfit: 2663.0,
        exitPrice: 2662.6,
        commission: -3.5,
        pnl: 580,
        rr: 2.9,
        status: 'Profit',
        playbookId: pb1Id,
        playbookName: 'SMC Liquidity Sweep NY',
        emotion: 'Disiplin',
        followedPlan: true,
        screenshotUrl: '',
        notes: 'Eksekusi terbaik minggu ini. Sesuai SOP dan tidak buru-buru tutup posisi.',
      },
    ];

    sampleTrades.forEach((t) => {
      const tid = makeDocId('trd');
      batch.set(doc(db, 'users', uid, 'trades', tid), {
        ...sanitizeTradePayload(uid, t),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function clearAllAccountTrades(uid: string, trades: Trade[]): Promise<void> {
  const path = `users/${uid}/trades`;
  try {
    const chunkSize = 400;
    for (let i = 0; i < trades.length; i += chunkSize) {
      const batch = writeBatch(db);
      trades.slice(i, i + chunkSize).forEach((t) => {
        batch.delete(doc(db, 'users', uid, 'trades', t.id));
      });
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
