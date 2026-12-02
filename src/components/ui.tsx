import {
  useEffect,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { Info, X, type LucideIcon } from "lucide-react";

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

export function Card({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return <div className={cn("card card-hover", className)}>{children}</div>;
}

export function SectionHeader({
  title,
  desc,
  action,
  icon: Icon,
  className,
}: {
  title: string;
  desc?: string;
  action?: ReactNode;
  icon?: LucideIcon;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-3", className)}>
      <div className="flex items-start gap-3">
        {Icon && (
          <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-md border border-ink-900 bg-burgundy-700 text-bone-50 shadow-[2px_2px_0_#241f1c]">
            <Icon className="h-4.5 w-4.5" strokeWidth={1.9} />
          </span>
        )}
        <div>
          <h2 className="font-editorial text-[16px] font-bold tracking-tight text-ink-900">
            {title}
          </h2>
          {desc && <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{desc}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

type BtnVariant = "primary" | "dark" | "secondary" | "ghost" | "danger";
type BtnSize = "sm" | "md" | "icon";

const BTN_VARIANT: Record<BtnVariant, string> = {
  primary: "bg-burnt-600 text-bone-50 hover:bg-burnt-700",
  dark: "bg-ink-900 text-bone-50 hover:bg-ink-800",
  secondary: "bg-bone-50 text-ink-900 hover:bg-bone-100",
  ghost: "border-transparent bg-transparent text-slate-600 shadow-none hover:bg-bone-200",
  danger: "bg-burgundy-700 text-bone-50 hover:bg-burgundy-900",
};

const BTN_SIZE: Record<BtnSize, string> = {
  sm: "h-8 gap-1.5 px-3 text-xs",
  md: "h-10 gap-2 px-4 text-sm",
  icon: "h-9 w-9",
};

export function Btn({
  variant = "secondary",
  size = "md",
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: BtnVariant;
  size?: BtnSize;
}) {
  return (
    <button
      className={cn(
        "btn-zine inline-flex items-center justify-center font-medium outline-none",
        "focus-visible:ring-2 focus-visible:ring-navy-600/40 disabled:pointer-events-none disabled:opacity-50",
        BTN_VARIANT[variant],
        BTN_SIZE[size],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export type Tone = "emerald" | "rose" | "slate" | "amber" | "violet" | "sky" | "teal" | "indigo";

const BADGE_TONE: Record<Tone, string> = {
  emerald: "bg-olive-600 text-bone-50",
  rose: "bg-burgundy-700 text-bone-50",
  slate: "bg-bone-200 text-ink-900",
  amber: "bg-burnt-600 text-bone-50",
  violet: "bg-navy-700 text-bone-50",
  sky: "bg-navy-600 text-bone-50",
  teal: "bg-navy-500 text-ink-900",
  indigo: "bg-navy-900 text-bone-50",
};

export function Badge({
  tone = "slate",
  children,
  className,
}: {
  tone?: Tone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "badge-zine inline-flex items-center gap-1 px-2 py-0.5 text-[10px] uppercase tracking-wide",
        BADGE_TONE[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Modal({
  open,
  onClose,
  title,
  desc,
  children,
  footer,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  desc?: string;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = original;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div
        className="modal-overlay-zine absolute inset-0"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          "modal-zine relative flex max-h-[92vh] w-full flex-col overflow-hidden",
          wide ? "sm:max-w-3xl" : "sm:max-w-lg",
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b-2 border-ink-900 bg-bone-100 px-5 py-4">
          <div>
            <h3 className="font-editorial text-base font-bold tracking-tight text-ink-900">
              {title}
            </h3>
            {desc && <p className="mt-0.5 text-xs text-slate-500">{desc}</p>}
          </div>
          <button
            onClick={onClose}
            className="btn-zine grid h-8 w-8 place-items-center rounded-md bg-bone-50 text-ink-900"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="scroll-thin overflow-y-auto px-5 py-4">{children}</div>
        {footer && (
          <div className="flex justify-end gap-2 border-t-2 border-ink-900 bg-bone-100 px-5 py-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="font-zine mb-1.5 block text-[11px] font-bold uppercase tracking-[0.12em] text-slate-600">
        {label}
      </span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-slate-400">{hint}</span>}
    </label>
  );
}

export const inputClass =
  "input-zine h-10 w-full px-3 text-sm outline-none placeholder:text-slate-400";

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn(inputClass, props.className)} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={cn(inputClass, "appearance-none pr-8", props.className)}
    />
  );
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={cn(
        inputClass,
        "h-auto min-h-20 py-2.5 leading-relaxed",
        props.className,
      )}
    />
  );
}

const PROGRESS_TONE: Record<Tone, string> = {
  emerald: "bg-olive-600",
  rose: "bg-burgundy-700",
  slate: "bg-navy-700",
  amber: "bg-burnt-500",
  violet: "bg-navy-600",
  sky: "bg-navy-500",
  teal: "bg-navy-500",
  indigo: "bg-navy-900",
};

export function Progress({
  value,
  tone = "emerald",
  className,
  trackClassName,
}: {
  value: number;
  tone?: Tone;
  className?: string;
  trackClassName?: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      className={cn("progress-zine h-2.5 w-full", trackClassName)}
    >
      <div
        className={cn("h-full transition-[width] duration-500", PROGRESS_TONE[tone], className)}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

const ICON_TONE: Record<Tone, string> = {
  emerald: "bg-olive-600 text-bone-50",
  rose: "bg-burgundy-700 text-bone-50",
  slate: "bg-bone-200 text-ink-900",
  amber: "bg-burnt-600 text-bone-50",
  violet: "bg-navy-700 text-bone-50",
  sky: "bg-navy-600 text-bone-50",
  teal: "bg-navy-500 text-ink-900",
  indigo: "bg-navy-900 text-bone-50",
};

export function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  tone = "slate",
  highlight,
  progress,
  progressTone,
  footer,
}: {
  label: string;
  value: string;
  sub?: ReactNode;
  icon?: LucideIcon;
  tone?: Tone;
  highlight?: boolean;
  progress?: number;
  progressTone?: Tone;
  footer?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "card relative overflow-hidden p-4 sm:p-5",
        highlight && "border-ink-900 bg-ink-900 text-bone-50",
      )}
    >
      {highlight && (
        <div className="pointer-events-none absolute -right-10 -top-14 h-36 w-36 rounded-full bg-burnt-500/30 blur-2xl" />
      )}
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 [container-type:inline-size]">
          <p
            className={cn(
              "text-[10px] font-semibold uppercase tracking-[0.14em]",
              highlight ? "text-slate-400" : "text-slate-500",
            )}
          >
            {label}
          </p>
          <p className="num font-editorial mt-2 whitespace-nowrap text-[clamp(1rem,13cqi,1.5rem)] font-bold leading-tight">
            {value}
          </p>
          {sub && (
            <p
              className={cn(
                "mt-1 text-[11px] leading-relaxed",
                highlight ? "text-slate-400" : "text-slate-500",
              )}
            >
              {sub}
            </p>
          )}
        </div>
        {Icon && (
          <span
            className={cn(
              "grid h-9 w-9 shrink-0 place-items-center rounded-md border border-ink-900/30 shadow-[1px_1px_0_#241f1c]",
              highlight ? "border-bone-50/20 bg-bone-50/10 text-burnt-400" : ICON_TONE[tone],
            )}
          >
            <Icon className="h-4.5 w-4.5" strokeWidth={1.9} />
          </span>
        )}
      </div>
      {progress !== undefined && (
        <div className="relative mt-3">
          <Progress
            value={progress}
            tone={progressTone ?? tone}
            trackClassName={highlight ? "bg-white/10" : undefined}
          />
        </div>
      )}
      {footer && <div className="relative mt-3">{footer}</div>}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  desc,
  action,
}: {
  icon: LucideIcon;
  title: string;
  desc: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-md border border-ink-900 bg-bone-200 text-burgundy-700 shadow-[2px_2px_0_#241f1c]">
        <Icon className="h-5 w-5" />
      </span>
      <h3 className="font-editorial mt-4 text-sm font-bold text-ink-900">{title}</h3>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">{desc}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function InfoNote({
  tone = "slate",
  title,
  children,
  icon: Icon = Info,
}: {
  tone?: Tone;
  title?: string;
  children: ReactNode;
  icon?: LucideIcon;
}) {
  const bg: Record<Tone, string> = {
    emerald: "border-ink-900 bg-olive-600/15 text-ink-900",
    rose: "border-ink-900 bg-burgundy-700/12 text-ink-900",
    slate: "border-ink-900 bg-bone-100 text-ink-900",
    amber: "border-ink-900 bg-burnt-500/14 text-ink-900",
    violet: "border-ink-900 bg-navy-700/12 text-ink-900",
    sky: "border-ink-900 bg-navy-500/14 text-ink-900",
    teal: "border-ink-900 bg-navy-500/14 text-ink-900",
    indigo: "border-ink-900 bg-navy-900/12 text-ink-900",
  };
  return (
    <div className={cn("rounded-md border-2 px-3.5 py-3 text-xs leading-relaxed shadow-[2px_2px_0_#241f1c]", bg[tone])}>
      <div className="flex gap-2.5">
        <Icon className="mt-0.5 h-4 w-4 shrink-0 opacity-70" />
        <div>
          {title && <p className="mb-0.5 font-semibold">{title}</p>}
          <div className="opacity-90">{children}</div>
        </div>
      </div>
    </div>
  );
}
