import { Link } from "@tanstack/react-router";
import { ArrowRight, Check } from "lucide-react";
import { useState } from "react";
import { orderStage } from "@/lib/campus/engine";
import { useCampus } from "@/lib/campus/store";
import { cn } from "@/lib/utils";

const STEPS = ["Ordered", "Batch fills", "Unlocked", "Preparing", "On the way", "Collect", "Collected"];

/** Maps an engine order stage (0-8) onto the seven journey steps. */
const stepFor = (st: number) => (st <= 0 ? 0 : st === 1 ? 1 : st <= 3 ? 2 : st === 4 ? 3 : st === 5 ? 4 : st <= 7 ? 5 : 6);

/** Keeps the student's order journey visible on every screen until the order is collected and rated. */
export function JourneyBar() {
  const { state } = useCampus();
  const [hidden, setHidden] = useState<string | null>(null);
  const o = [...state.orders].filter((x) => !x.simulated && x.status === "confirmed").sort((a, b) => b.createdAt - a.createdAt)[0];
  if (!o || hidden === o.id || (o.collected && o.rating)) return null;
  const st = orderStage(state, o);
  const step = stepFor(st);
  const w = state.windows.find((x) => x.id === o.windowId);
  const cta = o.collected
    ? { label: "Rate your order", to: "order" as const }
    : st >= 6
      ? { label: st === 7 ? "Collect at CampusDrop" : "Rider has arrived", to: "drop" as const }
      : { label: "Track order", to: "order" as const };
  const headline = o.collected ? "Collected — enjoy your meal" : st >= 7 ? "Ready for collection" : st === 6 ? "Arrived at CampusDrop" : st === 5 ? "On the way to campus" : st === 4 ? "Kitchens are preparing" : st >= 2 ? "Batch unlocked" : st === 1 ? "Waiting for the batch to fill" : "Order confirmed";
  return (
    <div className="sticky top-[4.25rem] z-30 mb-4 rounded-2xl border border-primary/30 bg-card/95 p-3 shadow-sm backdrop-blur" role="status" aria-label="Your order journey">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="min-w-[10rem] flex-1">
          <div className="text-[11px] font-black uppercase tracking-wider text-primary">Your order · {o.id}{w ? ` · ${w.name}` : ""}</div>
          <div className="text-sm font-extrabold">{headline}</div>
        </div>
        <ol className="hidden shrink-0 items-center gap-1 xl:flex" aria-label="Progress">
          {STEPS.map((label, i) => (
            <li key={label} className="flex items-center gap-1" aria-current={i === step ? "step" : undefined}>
              <span className={cn("grid size-5 place-items-center rounded-full text-[10px] font-bold", i < step || (o.collected && i === 6) ? "bg-success text-primary-foreground" : i === step ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>{i < step || (o.collected && i === 6) ? <Check className="size-3" aria-hidden /> : i + 1}</span>
              <span className={cn("text-[11px]", i === step ? "font-bold" : "text-muted-foreground")}>{label}</span>
              {i < STEPS.length - 1 && <span className="mx-0.5 h-px w-3 bg-border" aria-hidden />}
            </li>
          ))}
        </ol>
        {cta.to === "drop"
          ? <Link to="/campusdrop" search={{ w: o.windowId }} className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground">{cta.label}<ArrowRight className="size-4" aria-hidden /></Link>
          : <Link to="/orders/$orderId" params={{ orderId: o.id }} className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground">{cta.label}<ArrowRight className="size-4" aria-hidden /></Link>}
        {o.collected && <button type="button" onClick={() => setHidden(o.id)} className="text-xs text-muted-foreground underline">Dismiss</button>}
      </div>
    </div>
  );
}
