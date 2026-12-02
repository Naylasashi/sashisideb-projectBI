import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { rupiah, compact, percent } from "../lib/format";

export const PALETTE = [
  "#c15a2b", // burnt orange
  "#1f3548", // navy
  "#c9a227", // kuning kusam
  "#7b2434", // burgundy
  "#5b7f96", // faded blue
  "#6f7b3a", // olive
  "#843717", // burnt gelap
  "#a34050", // maroon
  "#355a75", // navy menengah
  "#58652b", // olive gelap
  "#d9a441", // mustard terang
  "#4a423c", // charcoal
];

interface TooltipPayloadItem {
  name?: string;
  value?: number | string;
  color?: string;
  dataKey?: string;
}

export function ChartTooltip({
  active,
  payload,
  label,
  labelPrefix,
  total,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string | number;
  labelPrefix?: string;
  total?: boolean;
}) {
  if (!active || !payload || !payload.length) return null;
  const sum = payload.reduce(
    (a, p) => a + (typeof p.value === "number" ? p.value : 0),
    0,
  );
  return (
    <div className="scrap px-3 py-2">
      {label !== undefined && (
        <p className="mb-1 text-[11px] font-semibold text-slate-500">
          {labelPrefix ? `${labelPrefix} ${label}` : label}
        </p>
      )}
      <div className="space-y-0.5">
        {payload.map((p, i) => (
          <div key={i} className="flex items-center justify-between gap-4 text-xs">
            <span className="flex items-center gap-1.5 text-slate-600">
              <span
                className="h-2 w-2 rounded-full"
                style={{ background: p.color ?? "#94a3b8" }}
              />
              {p.name}
            </span>
            <span className="num font-semibold text-slate-900">
              {rupiah(typeof p.value === "number" ? p.value : Number(p.value ?? 0))}
            </span>
          </div>
        ))}
      </div>
      {total && payload.length > 1 && (
        <div className="mt-1 flex items-center justify-between gap-4 border-t border-slate-100 pt-1 text-xs">
          <span className="text-slate-500">Total</span>
          <span className="num font-semibold text-slate-900">{rupiah(sum)}</span>
        </div>
      )}
    </div>
  );
}

export function DonutChart({
  data,
  total,
  height = 210,
}: {
  data: { name: string; value: number }[];
  total: number;
  height?: number;
}) {
  if (!data.length) {
    return (
      <div
        className="flex flex-col items-center justify-center text-center"
        style={{ height }}
      >
        <p className="text-xs text-slate-400">Belum ada data</p>
      </div>
    );
  }
  return (
    <div className="relative" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={58}
            outerRadius={88}
            paddingAngle={2}
            stroke="none"
            isAnimationActive={false}
          >
            {data.map((entry, i) => (
              <Cell key={entry.name} fill={PALETTE[i % PALETTE.length]} />
            ))}
          </Pie>
          <Tooltip content={<ChartTooltip total />} />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-zine text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500">
          Total
        </span>
        <span className="num font-editorial mt-0.5 text-base font-bold text-ink-900">
          {compact(total)}
        </span>
      </div>
    </div>
  );
}

export function CategoryLegend({
  items,
  limit = 8,
}: {
  items: { name: string; value: number; share: number }[];
  limit?: number;
}) {
  const shown = items.slice(0, limit);
  const rest = items.slice(limit);
  const restValue = rest.reduce((a, b) => a + b.value, 0);
  const restShare = rest.reduce((a, b) => a + b.share, 0);

  return (
    <div className="space-y-2">
      {shown.map((item, i) => (
        <div key={item.name} className="flex items-center gap-2.5">
          <span
            className="h-2.5 w-2.5 shrink-0 rounded-full"
            style={{ background: PALETTE[i % PALETTE.length] }}
          />
          <span className="min-w-0 flex-1 truncate text-xs text-slate-600">
            {item.name}
          </span>
          <span className="num text-xs font-medium text-slate-900">
            {rupiah(item.value)}
          </span>
          <span className="num w-11 text-right text-[11px] text-slate-400">
            {percent(item.share)}
          </span>
        </div>
      ))}
      {rest.length > 0 && (
        <div className="flex items-center gap-2.5">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-slate-300" />
          <span className="min-w-0 flex-1 truncate text-xs text-slate-500">
            {rest.length} kategori lain
          </span>
          <span className="num text-xs font-medium text-slate-700">
            {rupiah(restValue)}
          </span>
          <span className="num w-11 text-right text-[11px] text-slate-400">
            {percent(restShare)}
          </span>
        </div>
      )}
    </div>
  );
}
