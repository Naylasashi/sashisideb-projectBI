const numberFmt = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 0,
});

export function rupiah(value: number): string {
  const sign = value < 0 ? "-" : "";
  return `${sign}Rp${numberFmt.format(Math.abs(Math.round(value)))}`;
}

export function rupiahSigned(value: number): string {
  if (value === 0) return rupiah(0);
  return `${value > 0 ? "+" : "-"}${rupiah(Math.abs(value))}`;
}

export function compact(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1_000_000_000)
    return `${sign}${(abs / 1_000_000_000).toFixed(1).replace(".", ",")} M`;
  if (abs >= 1_000_000)
    return `${sign}${(abs / 1_000_000).toFixed(1).replace(".", ",")} jt`;
  if (abs >= 1_000) return `${sign}${Math.round(abs / 1_000)} rb`;
  return `${sign}${abs}`;
}

export function axisRupiah(value: number): string {
  if (value === 0) return "0";
  return compact(value);
}

export function percent(value: number, digits = 1): string {
  return `${value.toLocaleString("id-ID", {
    maximumFractionDigits: digits,
    minimumFractionDigits: 0,
  })}%`;
}

const MONTHS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const DAYS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

export function monthLabel(month: string): string {
  const [year, m] = month.split("-").map(Number);
  return `${MONTHS[(m ?? 1) - 1]} ${year}`;
}

export function monthShort(month: string): string {
  const [year, m] = month.split("-").map(Number);
  return `${MONTHS[(m ?? 1) - 1].slice(0, 3)} ${year}`;
}

export function parseDate(iso: string): Date {
  return new Date(`${iso}T00:00:00`);
}

export function dateLabel(iso: string): string {
  const d = parseDate(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`;
}

export function dateShort(iso: string): string {
  const d = parseDate(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
}

export function dayName(iso: string): string {
  return DAYS[parseDate(iso).getDay()];
}

export function todayISO(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}
