import { Check } from "lucide-react";
import { TIMELINE } from "@/lib/campus/engine";
import { cn } from "@/lib/utils";

export function OrderTimeline({ stage }: { stage: number }) {
  return (
    <ol className="space-y-0" aria-label="Order tracking">
      {TIMELINE.map((label, i) => {
        const done = i <= stage;
        const current = i === stage + 1;
        return (
          <li key={label} className="relative flex gap-3 pb-4 last:pb-0">
            {i < TIMELINE.length - 1 && <span className={cn("absolute left-[11px] top-6 h-[calc(100%-1rem)] w-0.5", i < stage ? "bg-success" : "bg-border")} aria-hidden />}
            <span className={cn("z-10 grid size-6 shrink-0 place-items-center rounded-full border-2 text-[10px] font-bold", done ? "border-success bg-success text-primary-foreground" : current ? "border-primary bg-primary-soft text-primary" : "border-border bg-card text-muted-foreground")}>
              {done ? <Check className="size-3.5" /> : i + 1}
            </span>
            <span className={cn("pt-0.5 text-sm", done ? "font-semibold" : "text-muted-foreground", current && "font-semibold text-primary")}>{label}{current && " · next"}</span>
          </li>
        );
      })}
    </ol>
  );
}
