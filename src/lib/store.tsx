import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { seedState } from "../data/seed";
import type {
  Alokasi,
  AppState,
  NeedWant,
  Profile,
  Target,
  Trx,
} from "../types";
import { bulanReferensi, duplicateKey, monthsOf } from "./calc";

const STORAGE_KEY = "pfd.state.v3";

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return clone(seedState);
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed || !Array.isArray(parsed.trx) || !Array.isArray(parsed.akun)) {
      return clone(seedState);
    }
    // Migrasi state lama: sumber di luar daftar resmi dianggap data pendukung.
    // Baris pendukung Desember lama dibuang karena Desember belum selesai dan
    // tidak lagi dipakai sebagai uji akurasi. Transaksi manual/impor tetap aman.
    const migratedTrx = parsed.trx
      .map((t) => {
        const sumber =
          t.sumber === "seed" || t.sumber === "import" || t.sumber === "manual"
            ? t.sumber
            : "pendukung";
        return { ...t, sumber } as Trx;
      })
      .filter((t) => !(t.sumber === "pendukung" && t.tanggal.startsWith("2026-12")));
    const profileSource = parsed.profile ?? seedState.profile;
    const base: AppState = {
      version: parsed.version ?? seedState.version,
      trx: migratedTrx,
      akun: parsed.akun.length ? parsed.akun : clone(seedState.akun),
      targets: Array.isArray(parsed.targets) ? parsed.targets : [],
      needWant: { ...seedState.needWant, ...(parsed.needWant ?? {}) },
      profile: {
        nama: profileSource.nama ?? seedState.profile.nama,
        panggilan: profileSource.panggilan ?? seedState.profile.panggilan,
        peran: profileSource.peran ?? seedState.profile.peran,
        kota: profileSource.kota ?? seedState.profile.kota,
        motto: profileSource.motto ?? seedState.profile.motto,
        foto: profileSource.foto,
        updatedAt: profileSource.updatedAt,
      },
    };
    // Lengkapi data pendukung yang belum ada, dicocokkan per bulan (bukan id)
    // supaya state lama tidak mendapat duplikat. Hanya September yang ditambahkan,
    // karena Desember belum selesai dan tidak dipakai sebagai uji akurasi.
    const supportMonths = ["2026-09"];
    const missingMonths = supportMonths.filter(
      (month) => !base.trx.some((t) => t.tanggal.startsWith(month)),
    );
    const tambahan = seedState.trx.filter(
      (t) =>
        t.sumber === "pendukung" &&
        missingMonths.some((month) => t.tanggal.startsWith(month)),
    );
    return { ...base, trx: [...base.trx, ...clone(tambahan)] };
  } catch {
    return clone(seedState);
  }
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

interface StoreContextValue {
  state: AppState;
  month: string;
  months: string[];
  setMonth: (month: string) => void;
  importTrx: (rows: Trx[]) => number;
  addTrx: (row: Omit<Trx, "id" | "createdAt" | "sumber">) => void;
  updateTrx: (id: string, row: Omit<Trx, "id" | "createdAt" | "sumber">) => void;
  removeTrx: (id: string) => void;
  setNeedWant: (kategori: string, value: NeedWant) => void;
  addTarget: (target: Omit<Target, "id" | "alokasi" | "createdAt">) => void;
  removeTarget: (id: string) => void;
  addAlokasi: (targetId: string, alokasi: Omit<Alokasi, "id" | "tanggal">) => void;
  removeAlokasi: (targetId: string, alokasiId: string) => void;
  setProfile: (profile: Profile) => void;
  resetData: () => void;
  exportJson: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(loadState);
  const [month, setMonth] = useState<string>("");

  const months = useMemo(() => monthsOf(state.trx), [state.trx]);

  useEffect(() => {
    if (!month || !months.includes(month)) {
      // Bulan asli terakhir jadi default, bukan November pendukung.
      setMonth(bulanReferensi(state.trx) || months[0] || "");
    }
  }, [month, months, state.trx]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // penyimpanan penuh / diblokir: abaikan agar UI tetap berjalan
    }
  }, [state]);

  const value: StoreContextValue = {
    state,
    month,
    months,
    setMonth,
    importTrx: (rows) => {
      const existing = new Set(state.trx.map(duplicateKey));
      const fresh: Trx[] = [];
      for (const row of rows) {
        const key = duplicateKey(row);
        if (existing.has(key)) continue;
        existing.add(key);
        fresh.push(row);
      }
      if (!fresh.length) return 0;
      setState((prev) => ({ ...prev, trx: [...prev.trx, ...fresh] }));
      return fresh.length;
    },
    addTrx: (row) => {
      setState((prev) => ({
        ...prev,
        trx: [
          ...prev.trx,
          {
            ...row,
            id: makeId("trx"),
            sumber: "manual",
            createdAt: new Date().toISOString(),
          },
        ],
      }));
    },
    updateTrx: (id, row) => {
      setState((prev) => ({
        ...prev,
        trx: prev.trx.map((t) =>
          t.id === id ? { ...t, ...row, sumber: t.sumber } : t,
        ),
      }));
    },
    removeTrx: (id) => {
      setState((prev) => ({ ...prev, trx: prev.trx.filter((t) => t.id !== id) }));
    },
    setNeedWant: (kategori, value) => {
      setState((prev) => ({
        ...prev,
        needWant: { ...prev.needWant, [kategori]: value },
      }));
    },
    addTarget: (target) => {
      setState((prev) => ({
        ...prev,
        targets: [
          ...prev.targets,
          {
            ...target,
            id: makeId("target"),
            alokasi: [],
            createdAt: new Date().toISOString(),
          },
        ],
      }));
    },
    removeTarget: (id) => {
      setState((prev) => ({
        ...prev,
        targets: prev.targets.filter((t) => t.id !== id),
      }));
    },
    addAlokasi: (targetId, alokasi) => {
      setState((prev) => ({
        ...prev,
        targets: prev.targets.map((t) =>
          t.id === targetId
            ? {
                ...t,
                alokasi: [
                  ...t.alokasi,
                  {
                    ...alokasi,
                    id: makeId("alokasi"),
                    tanggal: new Date().toISOString().slice(0, 10),
                  },
                ],
              }
            : t,
        ),
      }));
    },
    removeAlokasi: (targetId, alokasiId) => {
      setState((prev) => ({
        ...prev,
        targets: prev.targets.map((t) =>
          t.id === targetId
            ? { ...t, alokasi: t.alokasi.filter((a) => a.id !== alokasiId) }
            : t,
        ),
      }));
    },
    setProfile: (profile) => {
      setState((prev) => ({
        ...prev,
        profile: { ...profile, updatedAt: new Date().toISOString() },
      }));
    },
    resetData: () => {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        // abaikan
      }
      // Profil dan foto bukan data keuangan, jadi ikut dipertahankan.
      setState((prev) => ({
        ...clone(seedState),
        profile: prev.profile,
      }));
    },
    exportJson: () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sashi-side-b-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    },
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore harus dipakai di dalam StoreProvider");
  return ctx;
}
