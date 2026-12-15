import type { ReactNode } from "react";
import { FlaskConical } from "lucide-react";
import { STATUS_META } from "@/lib/campus/engine";
import { useCampus } from "@/lib/campus/store";
import type { BatchStatus } from "@/lib/campus/types";
import { cn } from "@/lib/utils";

/** True when presenter labels are switched on in Operations console. */
export function useLabels() {
  return false;
}

export function DemoTag(_props: { children?: ReactNode; className?: string }) {
  return null;
}

const TONES: Record<string, string> = {
  muted: "bg-muted text-muted-foreground",
  info: "bg-info-soft text-info",
  warn: "bg-warning-soft text-accent-foreground",
  success: "bg-success-soft text-success",
  danger: "bg-danger-soft text-destructive",
};

export function StatusBadge({ status, className }: { status: BatchStatus; className?: string }) {
  const m = STATUS_META[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold", TONES[m.tone], className)}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {m.label}
    </span>
  );
}

export function Pill({ tone = "muted", children }: { tone?: keyof typeof TONES | string; children: ReactNode }) {
  return <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold", TONES[tone] ?? TONES["muted"])}>{children}</span>;
}

export function VegMark({ veg }: { veg: boolean }) {
  return (
    <span
      role="img"
      aria-label={veg ? "Vegetarian" : "Non-vegetarian"}
      className={cn("inline-flex size-4 shrink-0 items-center justify-center rounded-[3px] border-2", veg ? "border-veg" : "border-nonveg")}
    >
      <span className={cn("size-1.5 rounded-full", veg ? "bg-veg" : "bg-nonveg")} />
    </span>
  );
}

export function PageHeader({ eyebrow, title, children, actions }: { eyebrow?: ReactNode; title: string; children?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 grid gap-3 sm:flex sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1 text-xs font-bold uppercase tracking-wider text-primary">{eyebrow}</div>}
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
        {children && <div className="mt-1.5 max-w-2xl text-sm text-muted-foreground sm:text-base">{children}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Explainer({ children }: { children: ReactNode }) {
  return <p className="rounded-xl bg-muted px-3 py-2 text-xs leading-relaxed text-muted-foreground">{children}</p>;
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="card-surface min-w-0 p-4">
      <div className="text-xs font-medium text-muted-foreground">{label}</div>
      <div className="mt-1 truncate text-2xl font-extrabold">{value}</div>
      {hint && <div className="mt-0.5 text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}

export const rupee = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** Food photo from /img/*.jpg, falling back to the bundled illustration if the photo is missing. */
export function FoodImg({ src, alt, className, ...rest }: React.ImgHTMLAttributes<HTMLImageElement> & { src: string }) {
  const fallback = src.replace(/\.jpe?g$/i, ".svg");
  const swap = (el: HTMLImageElement) => {
    if (fallback !== src && !el.src.endsWith(fallback)) el.src = fallback;
  };
  return (
    <img
      ref={(el) => {
        // The photo may already have failed before hydration attached onError.
        if (el && el.complete && el.naturalWidth === 0) swap(el);
      }}
      src={src}
      alt={alt ?? ""}
      className={className}
      loading="lazy"
      onError={(e) => swap(e.currentTarget)}
      {...rest}
    />
  );
}
