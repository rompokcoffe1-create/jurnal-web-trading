import { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Calculator,
  Calendar,
  Check,
  Lock,
  Moon,
  Sun,
  TrendingUp,
} from 'lucide-react';
import type { ThemeMode } from '../types/journal';
import { SimulationView } from './SimulationView';

interface LandingPageProps {
  onSignIn: () => Promise<void>;
  signingIn: boolean;
  authError: string | null;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const PREVIEW_DAYS = [
  { d: '02', val: '+$420', positive: true, count: '2 trade' },
  { d: '03', val: '-$185', positive: false, count: '1 trade' },
  { d: '04', val: '+$610', positive: true, count: '3 trade' },
  { d: '05', val: '+$140', positive: true, count: '1 trade' },
  { d: '06', val: '$0', neutral: true, count: 'BEP' },
  { d: '09', val: '+$380', positive: true, count: '2 trade' },
  { d: '10', val: '-$210', positive: false, count: '2 trade' },
  { d: '11', val: '+$545', positive: true, count: '2 trade' },
  { d: '12', val: '+$295', positive: true, count: '1 trade' },
  { d: '13', val: '+$480', positive: true, count: '2 trade' },
];

export function LandingPage({
  onSignIn,
  signingIn,
  authError,
  theme,
  onToggleTheme,
}: LandingPageProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [studyImgFailed, setStudyImgFailed] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#0B0F19] dark:text-slate-100">
      {/* Top Bar Contract: strictly 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-[#0B0F19]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6">
          <a
            href="#top"
            className="flex items-center gap-2.5 font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            <img
              src="/src/assets/images/trader_logo_1798299489692.jpg"
              alt="Logo JurnalFX Pro"
              referrerPolicy="no-referrer"
              className="h-8 w-8 rounded-lg object-cover border border-slate-700/60"
            />
            <span>JurnalFX Pro</span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#fitur"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Fitur
            </a>
            <a
              href="#analitik"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Analitik
            </a>
            <a
              href="#simulasi"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Simulasi
            </a>
            <a
              href="#keamanan"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Privasi
            </a>
          </nav>

          <button
            type="button"
            onClick={() => void onSignIn()}
            disabled={signingIn}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            {signingIn ? 'Menghubungkan...' : 'Masuk dengan Google'}
          </button>
        </div>
      </header>

      <main id="top">
        {/* Hero Split Section */}
        <section className="mx-auto max-w-6xl px-6 pt-16 pb-16 lg:pt-20 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-blue-600 dark:text-blue-400">
                Jurnal Trading Forex, Gold &amp; Prop Firm
              </p>
              <h1
                className="mt-4 font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.1]"
                style={{ textWrap: 'balance' }}
              >
                Catat setiap eksekusi, kendalikan risiko, tingkatkan konsistensi.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
                Ruang kerja jurnal trading pribadi yang rapi dan terstruktur. Pantau kurva ekuitas,
                kalender PnL harian, statistik playbook, psikologi trading, serta batas drawdown
                prop firm dalam satu dasbor terintegrasi.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => void onSignIn()}
                  disabled={signingIn}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  {signingIn ? 'Membuka Google...' : 'Mulai Jurnal Sekarang'}
                  <ArrowRight className="h-4 w-4" />
                </button>
                <a
                  href="#simulasi"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-5 py-3 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors whitespace-nowrap shrink-0"
                >
                  Coba Simulasi
                </a>
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  aria-label={theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
                  title={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
                >
                  {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </button>
              </div>

              {authError && (
                <p className="mt-4 text-sm text-rose-600 dark:text-rose-400">
                  {authError}
                </p>
              )}

              <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                <span>Multi-akun Live &amp; Prop Firm</span>
                <span aria-hidden="true">·</span>
                <span>Simpan otomatis di cloud</span>
                <span aria-hidden="true">·</span>
                <span>Data pribadi terisolasi</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[300px] overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-[#0B0F19] relative">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/trader_hero_visual_1798299490451.jpg"
                    alt="Ilustrasi grafik candlestick ascending dengan aksen emerald dan biru"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 p-10 text-center">
                    <TrendingUp className="h-12 w-12 text-blue-400" />
                    <p className="mt-4 font-display text-lg font-semibold text-white">
                      JurnalFX Pro Workspace
                    </p>
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent p-6">
                  <p className="text-xs text-slate-300">Disiplin &amp; Evaluasi Terukur</p>
                  <p className="mt-1 font-display text-lg font-semibold text-white">
                    Ubah riwayat transaksi menjadi keunggulan statistik.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Summary Strip below Hero Split */}
          <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-4 border-t border-slate-200 dark:border-slate-800 pt-10">
            <div>
              <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
                Multi-Akun
              </p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Pisahkan akun Live, Funded, Challenge, dan Demo
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
                Kalender PnL
              </p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Ringkasan profit harian, mingguan &amp; catatan refleksi
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
                Playbook
              </p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Bandingkan win rate tiap strategi dan setup entry
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
                Risk Guard
              </p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Pantau batas rugi harian &amp; max drawdown real-time
              </p>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section
          id="fitur"
          className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1422] py-20"
        >
          <div className="mx-auto max-w-6xl px-6">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-blue-600 dark:text-blue-400">
                Fitur Lengkap untuk Trader Serius
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Semua alat evaluasi yang Anda butuhkan dalam satu alur kerja
              </h2>
            </div>

            <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10">
              <div className="border-t border-slate-200 dark:border-slate-800 pt-6">
                <Calendar className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
                  01. Kalender PnL &amp; Catatan Harian
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Visualisasikan hari profit, loss, dan BEP secara instan. Klik tanggal mana saja
                  untuk meninjau semua transaksi serta mencatat bias market dan evaluasi psikologi.
                </p>
              </div>

              <div className="border-t border-slate-200 dark:border-slate-800 pt-6">
                <BarChart3 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
                  02. Analitik Performa Mendalam
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Ketahui pair paling menguntungkan, sesi terbaik (Asia, London, New York), hari
                  paling konsisten, serta dampak emosi seperti FOMO atau revenge trading pada PnL.
                </p>
              </div>

              <div className="border-t border-slate-200 dark:border-slate-800 pt-6">
                <BookOpen className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
                  03. Playbook &amp; Checklist Setup
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Simpan SOP entry setiap strategi lengkap dengan aturan konfirmasi. Win rate dan
                  net PnL tiap playbook dihitung otomatis dari transaksi Anda.
                </p>
              </div>

              <div className="border-t border-slate-200 dark:border-slate-800 pt-6">
                <Calculator className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
                  04. Kalkulator Lot &amp; Risiko
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Hitung ukuran lot presisi untuk EURUSD, XAUUSD, pasangan JPY, hingga indeks
                  US30/NAS100 beserta simulasi compounding dan target RR.
                </p>
              </div>

              <div className="border-t border-slate-200 dark:border-slate-800 pt-6">
                <TrendingUp className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
                  05. Ekspor &amp; Impor CSV
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Pindahkan data transaksi dengan cepat melalui CSV dan cadangkan seluruh riwayat
                  jurnal Anda kapan saja dalam format spreadsheet yang rapi.
                </p>
              </div>

              <div className="border-t border-slate-200 dark:border-slate-800 pt-6">
                <Lock className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
                  06. Privasi 100% Milik Anda
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Tanpa mode admin atau akses pihak ketiga. Setiap akun pengguna terisolasi penuh
                  di database pribadi dan hanya dapat diakses oleh pemiliknya.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive-style Preview Section */}
        <section id="analitik" className="mx-auto max-w-6xl px-6 py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5">
              <p className="text-sm font-medium text-blue-600 dark:text-blue-400">
                Ilustrasi Tampilan Kalender PnL
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Pantau ritme profit harian dalam satu pandangan
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Tampilan kalender yang bersih membantu Anda melihat konsistensi mingguan,
                mengenali hari overtrading, dan langsung membuka catatan evaluasi setiap sesi.
              </p>
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-500">
                Contoh angka di samping hanya ilustrasi antarmuka. Data asli Anda dimulai dari
                kosong atau dapat dicoba dengan sampel satu klik di dalam dasbor.
              </p>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                      Kalender Performa Harian
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Ilustrasi dua minggu bursa aktif (Senin–Jumat)
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Net PnL Ilustrasi</p>
                    <p className="font-mono text-base font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                      +$2,475
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-5 gap-2 text-center text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span>Sen</span>
                  <span>Sel</span>
                  <span>Rab</span>
                  <span>Kam</span>
                  <span>Jum</span>
                </div>

                <div className="mt-2 grid grid-cols-5 gap-2">
                  {PREVIEW_DAYS.map((item) => (
                    <div
                      key={item.d}
                      className={`rounded-lg border p-2.5 sm:p-3 text-left ${
                        item.neutral
                          ? 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60'
                          : item.positive
                            ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/60 dark:bg-emerald-950/35'
                            : 'border-rose-200 bg-rose-50/70 dark:border-rose-900/60 dark:bg-rose-950/35'
                      }`}
                    >
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                        {item.d}
                      </span>
                      <p
                        className={`mt-1 font-mono text-xs sm:text-sm font-semibold tabular-nums ${
                          item.neutral
                            ? 'text-slate-600 dark:text-slate-300'
                            : item.positive
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {item.val}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {item.count}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Simulation Section (#simulasi) */}
        <section
          id="simulasi"
          className="border-t border-slate-200 dark:border-slate-800 bg-slate-100/60 dark:bg-[#0C1220] py-20 scroll-mt-16"
        >
          <div className="mx-auto max-w-6xl px-6">
            <div className="max-w-2xl mb-10">
              <p className="text-sm font-medium text-blue-600 dark:text-blue-400">
                Simulasi Trading Interaktif
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Uji probabilitas strategi Anda sebelum masuk ke pasar
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Geser win rate, risk-to-reward, dan risiko per trade untuk melihat 60 skenario
                Monte Carlo lengkap dengan peluang profit, risiko streak kalah beruntun, dan uji
                ketahanan batas drawdown prop firm.
              </p>
            </div>
            <SimulationView embedded />
          </div>
        </section>

        {/* Privacy / Discipline Spotlight */}
        <section
          id="keamanan"
          className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1422] py-20"
        >
          <div className="mx-auto max-w-6xl px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-5">
              <div className="h-full min-h-[260px] overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-[#0B0F19]">
                {!studyImgFailed ? (
                  <img
                    src="/src/assets/images/trader_privacy_visual_1798299491932.jpg"
                    alt="Emblem perisai titanium dan garis tren naik di atas permukaan batu gelap"
                    referrerPolicy="no-referrer"
                    onError={() => setStudyImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-slate-900 p-8">
                    <BookOpen className="h-10 w-10 text-blue-400" />
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-sm font-medium text-blue-600 dark:text-blue-400">
                Dirancang Khusus untuk Trader Mandiri
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Data transaksi Anda sepenuhnya privat dan aman
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Berbeda dari platform komunitas yang membuka data ke dashboard pengelola, JurnalFX
                Pro dibangun tanpa panel admin. Login cukup dengan akun Google Anda, dan seluruh
                akun trading, transaksi, playbook, serta catatan refleksi tersimpan terpisah hanya
                untuk Anda.
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>Autentikasi aman menggunakan Google Sign-In</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>Aturan keamanan database berbasis kepemilikan akun (zero-trust)</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>Bisa diakses dari laptop maupun ponsel kapan saja</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Clean Final Call to Action (no pricing tiers) */}
        <section className="mx-auto max-w-6xl px-6 py-20">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-6 py-12 sm:p-14 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
            <div className="max-w-xl">
              <div className="flex items-center gap-3">
                <img
                  src="/src/assets/images/trader_logo_1798299489692.jpg"
                  alt="Logo JurnalFX Pro"
                  referrerPolicy="no-referrer"
                  className="h-10 w-10 rounded-lg object-cover border border-slate-700/60"
                />
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Siap merapikan jurnal trading Anda?
                </h2>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Masuk dengan akun Google untuk mulai mencatat transaksi, memantau kalender PnL,
                dan mengevaluasi performa akun Anda secara pribadi.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void onSignIn()}
              disabled={signingIn}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {signingIn ? 'Menghubungkan...' : 'Masuk dengan Google'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 py-8">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-4 px-6 text-xs text-slate-500 dark:text-slate-400">
          <p>&copy; {new Date().getFullYear()} JurnalFX Pro. Seluruh hak cipta dilindungi.</p>
          <p>Trading forex &amp; CFD mengandung risiko tinggi. Jurnal ini alat bantu evaluasi pribadi.</p>
        </div>
      </footer>
    </div>
  );
}
