import {
  ArrowRight,
  BarChart3,
  ShieldCheck,
  Target,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Avatar } from "../components/Profile";
import { useStore } from "../lib/store";

const FITUR = [
  {
    icon: Wallet,
    title: "Arus kas",
    desc: "Pemasukan, pengeluaran, saldo, dan kategori dalam satu ringkasan.",
  },
  {
    icon: Target,
    title: "Target tabungan",
    desc: "Tetapkan target, catat alokasi, dan lihat sisa waktu yang dibutuhkan.",
  },
  {
    icon: TrendingUp,
    title: "Prediksi, optimasi, adaptasi",
    desc: "Tiga model berantai: estimasi, susun anggaran, lalu uji biaya tak terduga.",
  },
];

export function Welcome({ onEnter }: { onEnter: () => void }) {
  const { state } = useStore();
  const profile = state.profile;
  const nama = profile.panggilan || profile.nama || "Sashi";

  return (
    <div className="welcome-shell relative min-h-screen overflow-hidden text-bone-50">
      <div className="pointer-events-none absolute -left-40 -top-40 h-[32rem] w-[32rem] rounded-full bg-burnt-600/25 blur-[110px]" />
      <div className="pointer-events-none absolute -bottom-52 right-[-10rem] h-[34rem] w-[34rem] rounded-full bg-navy-900/70 blur-[120px]" />
      <div className="welcome-lines pointer-events-none absolute inset-0 opacity-[0.24]" />
      <div className="pointer-events-none absolute -right-16 top-1/3 h-64 w-64 rounded-full text-bone-50">
        <div className="halftone h-full w-full" />
      </div>

      <div className="relative mx-auto flex min-h-screen max-w-6xl flex-col px-5 py-7 sm:px-8 lg:py-10">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-burnt-500 to-burgundy-700 shadow-sm">
            <BarChart3 className="h-4 w-4 text-bone-50" />
          </span>
          <div>
            <p className="font-zine text-[11px] font-bold uppercase tracking-[0.2em] text-mustard-300">
              Sashi Side B
            </p>
            <p className="font-zine text-[9px] uppercase tracking-[0.14em] text-slate-400">
              Personal Finance Archieve
            </p>
          </div>
        </div>

        <div className="grid flex-1 items-center gap-10 py-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:py-14">
          <section className="max-w-xl">
            <div className="flex items-center gap-3">
              <Avatar className="h-14 w-14 text-base ring-mustard-300" />
              <div>
                <p className="font-zine text-[10px] font-bold uppercase tracking-[0.18em] text-mustard-300">
                  Selamat datang, {nama}
                </p>
                <p className="font-editorial mt-0.5 text-xs italic text-slate-300">
                  {profile.peran || "Arsip keuangan pribadi"}
                  {profile.kota ? ` · ${profile.kota}` : ""}
                </p>
              </div>
            </div>

            <div className="relative mt-8">
              <div className="absolute -right-4 -top-6 -z-10 font-poster text-7xl tracking-tighter text-bone-50/[0.04]">
                ARCHIVE
              </div>
              <div className="mb-3 flex items-center gap-2.5 text-burnt-400">
                <span className="equalizer" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                  <span />
                </span>
                <p className="font-zine text-[10px] font-bold uppercase tracking-[0.28em]">
                  Catat · pahami · rencanakan
                </p>
              </div>
              <h1 className="font-poster mt-1 text-[clamp(2.8rem,7.4vw,5.1rem)] font-bold leading-[0.86] text-bone-50">
                SASHI
                <br />
                <span className="text-burnt-400">SIDE B</span>
              </h1>
              <div className="zine-rule mt-5 w-2/3 bg-bone-100/30" />
              <p className="font-zine mt-4 text-[11px] font-bold uppercase tracking-[0.3em] text-slate-300 sm:text-sm">
                Personal Finance Archieve
              </p>
            </div>

            <p className="font-editorial mt-7 max-w-lg text-sm leading-relaxed text-slate-300">
              Arsip keuangan pribadi untuk mencatat pengeluaran, memantau saldo,
              mengelola target tabungan, lalu menjalankan tiga model berantai:
              prediksi, optimasi, dan adaptability. Semua data tersimpan di
              perangkatmu sendiri.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                onClick={onEnter}
                className="btn-zine inline-flex h-12 items-center gap-2 bg-burnt-600 px-6 text-sm font-semibold text-bone-50 hover:bg-burnt-500"
              >
                Masuk ke Dashboard
                <ArrowRight className="h-4 w-4" />
              </button>
              <span className="font-zine inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.08em] text-slate-400">
                <ShieldCheck className="h-3.5 w-3.5" /> Tanpa server, tanpa akun
              </span>
            </div>

            <div className="mt-9 grid gap-2.5 sm:grid-cols-3">
              {FITUR.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded border border-bone-100/15 bg-bone-100/[0.04] p-3"
                  >
                    <Icon className="h-4 w-4 text-mustard-300" strokeWidth={1.9} />
                    <p className="font-zine mt-2 text-[10px] font-bold uppercase tracking-[0.1em] text-bone-100">
                      {item.title}
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                      {item.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="welcome-poster tape bg-ink-900/75 p-5 backdrop-blur-sm sm:p-7">
            <div className="pointer-events-none absolute right-2 top-2 font-poster text-[64px] leading-none text-bone-50/[0.04]">
              B
            </div>
            <p className="font-zine text-[10px] font-bold uppercase tracking-[0.18em] text-burnt-400">
              Mulai dari sini
            </p>
            <h2 className="font-editorial mt-2 text-2xl font-bold leading-tight tracking-tight text-bone-50">
              Satu tempat untuk angka dan rencana.
            </h2>
            <p className="font-editorial mt-2 text-sm italic leading-relaxed text-slate-400">
              Halaman ini adalah pintu masuk. Setelah menekan tombol di samping,
              kamu akan masuk ke dashboard dan bisa mengelola seluruh data dari menu.
            </p>

            <div className="my-5 h-px bg-bone-100/15" />

            <ol className="space-y-3">
              {[
                "Masuk ke dashboard untuk melihat ringkasan bulan berjalan.",
                "Tambahkan atau impor transaksi di menu Transaksi.",
                "Atur target tabungan, lalu cek Prediksi, Optimasi, dan Adaptability.",
                "Ubah data diri dan foto kapan saja di menu Profil.",
              ].map((langkah, index) => (
                <li key={langkah} className="flex gap-3">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-mustard-300/60 font-zine text-[10px] font-bold text-mustard-300">
                    {index + 1}
                  </span>
                  <span className="text-[12.5px] leading-relaxed text-slate-300">
                    {langkah}
                  </span>
                </li>
              ))}
            </ol>

            <button
              onClick={onEnter}
              className="btn-zine mt-6 flex w-full items-center justify-center gap-2 bg-bone-50 py-3 text-xs font-semibold text-ink-900 hover:bg-mustard-300"
            >
              Buka Dashboard
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <p className="font-zine mt-3 text-center text-[9px] uppercase tracking-[0.1em] text-slate-500">
              Data disimpan lokal di peramban ini
            </p>
          </section>
        </div>

        <div className="font-zine flex flex-col gap-1 border-t-2 border-bone-100/15 pt-4 text-[9px] uppercase tracking-[0.12em] text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>SASHI SIDE B · PERSONAL FINANCE ARCHIEVE</p>
          <p>Proyek Kecerdasan Bisnis · Semester 5</p>
        </div>
      </div>
    </div>
  );
}
