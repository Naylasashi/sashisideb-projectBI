import type { Arus, Metode, Tipe, Trx } from "../types";
import { METODE_LIST } from "../types";
import { duplicateKey } from "./calc";

export interface ParseResult {
  rows: Trx[];
  errors: string[];
  duplicates: number;
  total: number;
}

const HEADER_ALIASES: Record<string, string[]> = {
  tanggal: ["tanggal", "date", "tgl"],
  tipe: ["tipe transaksi", "tipe", "type", "jenis"],
  kategori: ["kategori", "category"],
  metode: ["metode pembayaran", "metode", "method", "payment method"],
  keterangan: ["keterangan", "description", "deskripsi", "note", "catatan"],
  nominal: ["nominal", "amount", "jumlah", "nilai"],
};

const BULAN: Record<string, number> = {
  jan: 1,
  januari: 1,
  feb: 2,
  februari: 2,
  mar: 3,
  maret: 3,
  apr: 4,
  april: 4,
  mei: 5,
  may: 5,
  jun: 6,
  juni: 6,
  jul: 7,
  juli: 7,
  agu: 8,
  agt: 8,
  agustus: 8,
  aug: 8,
  sep: 9,
  september: 9,
  okt: 10,
  oktober: 10,
  oct: 10,
  nov: 11,
  november: 11,
  des: 12,
  desember: 12,
  dec: 12,
};

function normalizeHeader(value: string): string {
  return value
    .toLowerCase()
    .replace(/[\u00A0]/g, " ")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function detectDelimiter(text: string): string {
  const firstLine = text.split(/\r?\n/)[0] ?? "";
  const comma = (firstLine.match(/,/g) ?? []).length;
  const semi = (firstLine.match(/;/g) ?? []).length;
  const tab = (firstLine.match(/\t/g) ?? []).length;
  if (tab > comma && tab > semi) return "\t";
  if (semi > comma) return ";";
  return ",";
}

export function parseCsv(text: string, delimiter = ","): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        cell += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === delimiter) {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (char === "\r") {
      // abaikan
    } else {
      cell += char;
    }
  }
  if (cell.length || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

export function parseNominal(raw: string): number | null {
  if (!raw) return null;
  let s = raw.trim().replace(/[^\d,.\-]/g, "");
  if (!s) return null;
  const hasComma = s.includes(",");
  const hasDot = s.includes(".");
  if (hasComma && hasDot) {
    s = s.replace(/\./g, "").replace(",", ".");
  } else if (hasComma) {
    s = s.replace(",", ".");
  } else if (hasDot) {
    const parts = s.split(".");
    const last = parts[parts.length - 1];
    if (parts.length > 2 || last.length === 3) s = s.replace(/\./g, "");
  }
  const value = Number(s);
  if (!Number.isFinite(value)) return null;
  return Math.round(Math.abs(value));
}

export function parseDateInput(raw: string): string | null {
  const s = raw.trim();
  if (!s) return null;

  let match = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (match) {
    const [, y, m, d] = match;
    return validateDate(Number(y), Number(m), Number(d));
  }

  match = s.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/);
  if (match) {
    const [, d, m, y] = match;
    return validateDate(Number(y), Number(m), Number(d));
  }

  match = s.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
  if (match) {
    const [, d, name, y] = match;
    const month = BULAN[name.toLowerCase()];
    if (month) return validateDate(Number(y), month, Number(d));
  }

  return null;
}

function validateDate(year: number, month: number, day: number): string | null {
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function normalizeTipe(raw: string): Tipe | null {
  const s = raw.trim().toLowerCase();
  if (["masuk", "in", "pemasukan", "income", "kredit", "credit"].includes(s))
    return "Masuk";
  if (["keluar", "out", "pengeluaran", "expense", "debit"].includes(s))
    return "Keluar";
  return null;
}

function normalizeMetode(raw: string): Metode | null {
  const s = raw.toLowerCase().replace(/[^a-z0-9]/g, "");
  const map: Record<string, Metode> = {
    cashmandiri: "Cash Mandiri",
    tunaimandiri: "Cash Mandiri",
    tfbankmandiri: "TF Bank Mandiri",
    transferbankmandiri: "TF Bank Mandiri",
    mandiri: "TF Bank Mandiri",
    gopay: "GoPay",
    qrissgopay: "Qriss Gopay",
    qrisgopay: "Qriss Gopay",
    qris: "Qriss Gopay",
    seabank: "SeaBank",
    tfbankseabank: "TF Bank Seabank",
    transferbankseabank: "TF Bank Seabank",
  };
  if (map[s]) return map[s];
  const exact = METODE_LIST.find(
    (m) => m.toLowerCase().replace(/[^a-z0-9]/g, "") === s,
  );
  return exact ?? null;
}

function inferArus(kategori: string, tipe: Tipe): Arus {
  const k = kategori.trim().toLowerCase();
  if (k === "transfer internal") return "Transfer Internal";
  if (k === "dana titipan") return "Dana Titipan";
  if (k === "penyesuaian rekonsiliasi") return "Penyesuaian Rekonsiliasi";
  return tipe === "Masuk" ? "Pemasukan" : "Pengeluaran";
}

export function parseTransactions(text: string, existing: Trx[]): ParseResult {
  const errors: string[] = [];
  const rowsOut: Trx[] = [];
  const delimiter = detectDelimiter(text);
  const grid = parseCsv(text, delimiter);

  if (grid.length < 2) {
    return {
      rows: [],
      errors: ["File kosong atau tidak memiliki baris data."],
      duplicates: 0,
      total: 0,
    };
  }

  const header = grid[0].map(normalizeHeader);
  const index: Record<string, number> = {};
  for (const [field, aliases] of Object.entries(HEADER_ALIASES)) {
    const found = header.findIndex((h) => aliases.includes(h));
    if (found >= 0) index[field] = found;
  }

  const required = ["tanggal", "tipe", "kategori", "metode", "keterangan", "nominal"];
  const missing = required.filter((f) => index[f] === undefined);
  if (missing.length) {
    return {
      rows: [],
      errors: [
        `Kolom wajib tidak ditemukan: ${missing.join(", ")}. ` +
          `Gunakan header: Tanggal, Tipe Transaksi, Kategori, Metode Pembayaran, Keterangan, Nominal.`,
      ],
      duplicates: 0,
      total: 0,
    };
  }

  const seen = new Set(existing.map(duplicateKey));
  const dataRows = grid.slice(1);
  let duplicates = 0;

  dataRows.forEach((cells, i) => {
    const line = i + 2;
    const pick = (field: string) => (cells[index[field]] ?? "").trim();
    const tanggal = parseDateInput(pick("tanggal"));
    if (!tanggal) {
      errors.push(`Baris ${line}: tanggal "${pick("tanggal")}" tidak dikenali.`);
      return;
    }
    const tipe = normalizeTipe(pick("tipe"));
    if (!tipe) {
      errors.push(`Baris ${line}: tipe "${pick("tipe")}" harus Masuk/Keluar.`);
      return;
    }
    const kategori = pick("kategori");
    if (!kategori) {
      errors.push(`Baris ${line}: kategori kosong.`);
      return;
    }
    const metode = normalizeMetode(pick("metode"));
    if (!metode) {
      errors.push(
        `Baris ${line}: metode "${pick("metode")}" tidak dikenali. ` +
          `Pilihan: ${METODE_LIST.join(", ")}.`,
      );
      return;
    }
    const nominal = parseNominal(pick("nominal"));
    if (!nominal || nominal <= 0) {
      errors.push(`Baris ${line}: nominal "${pick("nominal")}" tidak valid.`);
      return;
    }
    const row: Trx = {
      id: `import-${Date.now().toString(36)}-${i}`,
      tanggal,
      tipe,
      kategori,
      metode,
      keterangan: pick("keterangan"),
      nominal,
      arus: inferArus(kategori, tipe),
      sumber: "import",
      createdAt: new Date().toISOString(),
    };
    const key = duplicateKey(row);
    if (seen.has(key)) {
      duplicates += 1;
      return;
    }
    seen.add(key);
    rowsOut.push(row);
  });

  return {
    rows: rowsOut,
    errors,
    duplicates,
    total: dataRows.length,
  };
}

function csvCell(value: string | number): string {
  const s = String(value);
  if (/[",\n;]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function toCsv(rows: Trx[]): string {
  const header = [
    "Tanggal",
    "Tipe Transaksi",
    "Kategori",
    "Metode Pembayaran",
    "Keterangan",
    "Nominal",
    "Arus",
  ];
  const lines = [header.join(",")];
  for (const t of rows) {
    lines.push(
      [
        t.tanggal,
        t.tipe,
        t.kategori,
        t.metode,
        t.keterangan,
        t.nominal,
        t.arus,
      ]
        .map(csvCell)
        .join(","),
    );
  }
  return lines.join("\n");
}

export function downloadText(
  filename: string,
  text: string,
  mime = "text/csv;charset=utf-8",
) {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const CSV_TEMPLATE = `Tanggal,Tipe Transaksi,Kategori,Metode Pembayaran,Keterangan,Nominal
2026-11-02,Keluar,Konsumsi,Qriss Gopay,Makan siang,18000
2026-11-05,Masuk,Uang Jajan,Cash Mandiri,Setor tunai,200000
2026-11-07,Keluar,Transfer Internal,TF Bank Mandiri,Transfer ke GoPay pribadi,50000
2026-11-07,Masuk,Transfer Internal,GoPay,Transfer masuk dari Mandiri,50000
`;
