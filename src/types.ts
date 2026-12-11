export type Tipe = "Masuk" | "Keluar";

export type Arus =
  | "Pemasukan"
  | "Pengeluaran"
  | "Transfer Internal"
  | "Dana Titipan"
  | "Penyesuaian Rekonsiliasi";

export type Metode =
  | "Cash Mandiri"
  | "TF Bank Mandiri"
  | "GoPay"
  | "Qriss Gopay"
  | "SeaBank"
  | "TF Bank Seabank";

export type AkunId = "mandiri" | "gopay" | "seabank";

export type NeedWant = "Kebutuhan" | "Keinginan";

export interface Trx {
  id: string;
  tanggal: string; // YYYY-MM-DD
  tipe: Tipe;
  kategori: string;
  metode: Metode;
  keterangan: string;
  nominal: number;
  arus: Arus;
  /** Sumber data internal: seed/import/manual/pendukung (data pendukung model). */
  sumber: "seed" | "import" | "manual" | "pendukung";
  createdAt?: string;
}

export interface Akun {
  id: AkunId;
  nama: string;
  saldoAwal: number;
  /** Saldo acuan yang dikonfirmasi dari rekening/aplikasi (opsional). */
  saldoAcuan?: number;
  urutan: number;
  catatan?: string;
}

export interface Alokasi {
  id: string;
  nominal: number;
  tanggal: string;
  catatan?: string;
}

export interface Target {
  id: string;
  nama: string;
  target: number;
  deadline: string;
  alokasi: Alokasi[];
  createdAt: string;
}

export interface Profile {
  nama: string;
  panggilan: string;
  peran: string;
  kota: string;
  motto: string;
  /** Foto disimpan sebagai data URL hasil kompresi lokal, tidak diunggah. */
  foto?: string;
  updatedAt?: string;
}

/**
 * Konfigurasi model optimasi yang terakhir dipakai. Disimpan agar halaman
 * Adaptability memakai basis yang sama dengan Optimasi (read-only) dan tidak
 * pernah mengubah pengaturan aslinya.
 */
export interface OptimizeConfig {
  targetPct: number;
  wantCapPct: number;
  incomeDeltaPct: number;
}

export const DEFAULT_OPTIMIZE_CONFIG: OptimizeConfig = {
  targetPct: 20,
  wantCapPct: 50,
  incomeDeltaPct: 0,
};

export interface AppState {
  version: number;
  trx: Trx[];
  akun: Akun[];
  targets: Target[];
  needWant: Record<string, NeedWant>;
  profile: Profile;
  optimize?: OptimizeConfig;
}

export const METODE_LIST: Metode[] = [
  "Cash Mandiri",
  "TF Bank Mandiri",
  "GoPay",
  "Qriss Gopay",
  "SeaBank",
  "TF Bank Seabank",
];

export const METODE_AKUN: Record<Metode, AkunId> = {
  "Cash Mandiri": "mandiri",
  "TF Bank Mandiri": "mandiri",
  GoPay: "gopay",
  "Qriss Gopay": "gopay",
  SeaBank: "seabank",
  "TF Bank Seabank": "seabank",
};

export const AKUN_LABEL: Record<AkunId, string> = {
  mandiri: "Bank Mandiri",
  gopay: "GoPay",
  seabank: "SeaBank",
};

export const ARUS_LIST: Arus[] = [
  "Pemasukan",
  "Pengeluaran",
  "Transfer Internal",
  "Dana Titipan",
  "Penyesuaian Rekonsiliasi",
];

export const NEED_WANT: NeedWant[] = ["Kebutuhan", "Keinginan"];
