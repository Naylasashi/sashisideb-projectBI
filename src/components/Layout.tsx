import { useEffect, useState } from "react";
import {
  ArrowLeftRight,
  CalendarDays,
  House,
  LayoutDashboard,
  Menu,
  PiggyBank,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
  UserRound,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { useStore } from "../lib/store";
import { monthLabel } from "../lib/format";
import { Avatar } from "./Profile";
import { cn } from "./ui";

interface NavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  desc: string;
}

export const NAV: NavItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    desc: "Ringkasan arus kas, saldo, dan kategori",
  },
  {
    id: "transaksi",
    label: "Transaksi",
    icon: ArrowLeftRight,
    desc: "Cari, filter, dan impor transaksi bulanan",
  },
  {
    id: "tabungan",
    label: "Target Tabungan",
    icon: PiggyBank,
    desc: "Kelola target dan alokasi tabungan",
  },
  {
    id: "prediksi",
    label: "Prediksi",
    icon: TrendingUp,
    desc: "Moving average vs regresi linear",
  },
  {
    id: "optimasi",
    label: "Optimasi",
    icon: SlidersHorizontal,
    desc: "Susun anggaran dan alokasi pengeluaran",
  },
  {
    id: "adaptability",
    label: "Adaptability",
    icon: RefreshCw,
    desc: "Simulasi pengeluaran tak terduga (preview)",
  },
  {
    id: "audit",
    label: "Audit & Rekonsiliasi",
    icon: ShieldCheck,
    desc: "Kualitas data dan kecocokan saldo",
  },
  {
    id: "profil",
    label: "Profil",
    icon: UserRound,
    desc: "Data diri dan foto profil",
  },
];

export type PageId = (typeof NAV)[number]["id"];

function Logo() {
  return (
    <span className="relative grid h-9 w-9 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-burnt-500 to-burgundy-700 shadow-sm">
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
        <circle cx="12" cy="12" r="8.4" stroke="rgba(253,250,243,.5)" strokeWidth="1" />
        <circle cx="12" cy="12" r="4.4" stroke="rgba(253,250,243,.8)" strokeWidth="1" />
        <circle cx="12" cy="12" r="1.8" fill="#fdfaf3" />
      </svg>
    </span>
  );
}

function SidebarContent({
  page,
  onNavigate,
  onWelcome,
  onClose,
}: {
  page: PageId;
  onNavigate: (page: PageId) => void;
  onWelcome: () => void;
  onClose?: () => void;
}) {
  const { state, months } = useStore();

  return (
    <>
      <div className="flex items-center gap-2.5 border-b border-bone-100/10 px-4 py-5">
        <Logo />
        <div className="min-w-0 flex-1">
          <button
            onClick={() => {
              onWelcome();
              onClose?.();
            }}
            className="font-poster block max-w-full truncate text-left text-[17px] font-bold leading-none text-bone-50 hover:text-mustard-300"
          >
            SASHI SIDE B
          </button>
          <p className="font-zine mt-1 text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">
            Personal Finance Archieve
          </p>
        </div>
        <span className="stamp hidden text-mustard-300 sm:inline-flex">Side B · 05</span>
        {onClose && (
          <button
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded border border-bone-100/25 text-slate-300 hover:bg-bone-100/10 hover:text-bone-50"
            aria-label="Tutup menu"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
        <button
          onClick={() => {
            onWelcome();
            onClose?.();
          }}
          className="nav-zine group flex w-full items-center gap-3 px-3 py-2.5 text-slate-300 transition-colors hover:bg-bone-100/[0.08] hover:text-bone-50"
        >
          <House className="h-4.5 w-4.5 shrink-0 text-burnt-400" strokeWidth={1.9} />
          <span className="flex-1 text-left">Halaman Awal</span>
        </button>
        <p className="font-zine px-3 pb-1 pt-4 text-[9px] font-bold uppercase tracking-[0.2em] text-slate-500">
          Menu
        </p>
        {NAV.map((item) => {
          const active = page === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => {
                onNavigate(item.id as PageId);
                onClose?.();
              }}
              className={cn(
                "nav-zine group flex w-full items-center gap-3 px-3 py-2.5 transition-colors",
                active
                  ? "nav-zine-active"
                  : "text-slate-400 hover:bg-bone-100/[0.08] hover:text-bone-50",
              )}
            >
              <Icon
                className={cn(
                  "h-4.5 w-4.5 shrink-0",
                  active ? "text-mustard-300" : "text-slate-500 group-hover:text-bone-100",
                )}
                strokeWidth={1.9}
              />
              <span className="flex-1 text-left">{item.label}</span>
              {active && <span className="live-dot h-1.5 w-1.5 rounded-full bg-mustard-300" />}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-bone-100/10 p-3">
        <div className="scrap !border-bone-100/12 !bg-bone-100/[0.05] p-3 !shadow-none">
          <div className="flex items-center gap-2">
            <span className="live-dot h-1.5 w-1.5 rounded-full bg-mustard-300" />
            <p className="font-zine text-[10px] font-bold uppercase tracking-[0.1em] text-bone-100">
              Tersimpan di perangkat
            </p>
          </div>
          <p className="mt-1 font-zine text-[10px] leading-relaxed text-slate-400">
            {state.trx.length} baris · {months.length} bulan · tanpa server
          </p>
        </div>
      </div>
    </>
  );
}

export function Layout({
  page,
  onNavigate,
  onWelcome,
  children,
}: {
  page: PageId;
  onNavigate: (page: PageId) => void;
  onWelcome: () => void;
  children: React.ReactNode;
}) {
  const { state, month, months, setMonth } = useStore();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [isDesktop, setIsDesktop] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(min-width: 1024px)").matches,
  );
  const current = NAV.find((n) => n.id === page) ?? NAV[0];

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const handleChange = () => {
      setIsDesktop(media.matches);
      if (media.matches) setOpen(false);
    };
    handleChange();
    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, []);

  return (
    <div className="min-h-screen">
      <aside
        className={cn(
          "sidebar-zine fixed inset-y-0 left-0 z-40 w-64 flex-col",
          collapsed ? "hidden" : "hidden lg:flex",
        )}
      >
        <SidebarContent page={page} onNavigate={onNavigate} onWelcome={onWelcome} />
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="modal-overlay-zine absolute inset-0"
            onClick={() => setOpen(false)}
          />
          <div className="sidebar-zine relative flex h-full w-72 max-w-[86vw] flex-col">
            <SidebarContent
              page={page}
              onNavigate={onNavigate}
              onWelcome={onWelcome}
              onClose={() => setOpen(false)}
            />
          </div>
        </div>
      )}

      <div className={cn("transition-[padding] duration-300", collapsed ? "lg:pl-0" : "lg:pl-64")}>
        <header className="header-zine sticky top-0 z-30 backdrop-blur-sm">
          <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              onClick={() => {
                if (isDesktop) setCollapsed((value) => !value);
                else setOpen(true);
              }}
              className="btn-zine grid h-9 w-9 shrink-0 place-items-center bg-bone-50 text-ink-900"
              aria-label={
                isDesktop
                  ? collapsed
                    ? "Buka menu"
                    : "Tutup menu"
                  : "Buka menu"
              }
              aria-expanded={isDesktop ? !collapsed : open}
              title={
                isDesktop
                  ? collapsed
                    ? "Buka menu"
                    : "Tutup menu"
                  : "Buka menu"
              }
            >
              {isDesktop && !collapsed ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>

            <div className="min-w-0 flex-1">
              <h1 className="font-editorial truncate text-[17px] font-bold tracking-tight text-ink-900">
                {current.label}
              </h1>
              <p className="font-zine hidden truncate text-[10px] uppercase tracking-[0.08em] text-slate-500 sm:block">
                {current.desc}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <div className="relative">
                <CalendarDays className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <select
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
                  className="input-zine h-9 w-[150px] appearance-none pl-8 pr-2 text-[11px] sm:w-[180px]"
                  aria-label="Pilih bulan"
                >
                  {months.length === 0 && <option value="">Tidak ada data</option>}
                  {months.map((m) => (
                    <option key={m} value={m}>
                      {monthLabel(m)}
                    </option>
                  ))}
                </select>
              </div>

              <span className="sticker hidden sm:inline-flex">
                <Wallet className="h-3.5 w-3.5" />
                Data lokal
              </span>

              <button
                onClick={() => onNavigate("profil")}
                className={cn(
                  "grid h-9 w-9 place-items-center rounded-full border border-ink-900/15 transition hover:ring-2 hover:ring-burnt-500/50",
                  page === "profil" && "ring-2 ring-burnt-500",
                )}
                aria-label="Buka halaman profil"
                title="Data diri & foto profil"
              >
                <Avatar className="h-8 w-8" />
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>

        <footer className="mx-auto w-full max-w-[1440px] px-4 pb-8 pt-2 sm:px-6 lg:px-8">
          <div className="zine-rule mb-3" />
          <div className="font-zine flex flex-col gap-1 text-[9px] uppercase tracking-[0.1em] text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <p>
              SASHI SIDE B · PERSONAL FINANCE ARCHIEVE · Kecerdasan Bisnis Semester 5
            </p>
            <p>Data disimpan lokal di peramban, tidak dikirim ke mana pun.</p>
          </div>
        </footer>
      </div>
    </div>
  );
}
