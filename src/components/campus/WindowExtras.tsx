import { Clock, Flame, Leaf, PackageCheck, ShoppingBag, Store, Truck, Wallet } from "lucide-react";
import { batchView } from "@/lib/campus/engine";
import { RESTAURANTS } from "@/lib/campus/seed";
import { useCampus } from "@/lib/campus/store";
import { FoodImg } from "./bits";

/** Cutoff → batch confirmed → pickup → arrival → collection, using the window's own times. */
export function WindowTimeline({ windowId }: { windowId: string }) {
  const { state } = useCampus();
  const v = batchView(state, windowId);
  if (!v) return null;
  const w = v.window;
  const steps = [
    { icon: ShoppingBag, t: `Order by ${w.cutoffLabel}`, d: "Your order joins the batch" },
    { icon: PackageCheck, t: "Batch confirmed", d: `${v.target ?? "—"} orders unlock the run` },
    { icon: Store, t: "Merchant pickups", d: `${w.restaurantIds.length} kitchens, one partner` },
    { icon: Truck, t: `Arrives ${w.timeLabel.split("–")[0]?.trim()}`, d: "Delivered to CampusDrop" },
    { icon: Clock, t: w.collectionLabel, d: "Collect with your OTP" },
  ];
  return (
    <section className="card-surface p-4 sm:p-5" aria-label="How this window works">
      <h2 className="mb-3 text-lg font-extrabold">How this window runs</h2>
      <ol className="grid gap-3 sm:grid-cols-5">
        {steps.map((s, i) => (
          <li key={s.t} className="relative flex gap-3 sm:block sm:text-center">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-primary sm:mx-auto"><s.icon className="size-5" aria-hidden /></span>
            <span className="block min-w-0 sm:mt-2"><b className="block text-sm">{s.t}</b><span className="block text-xs text-muted-foreground">{s.d}</span></span>
            {i < steps.length - 1 && <span className="absolute left-[3.3rem] top-5 hidden h-px w-[calc(100%-2.6rem)] bg-border sm:block" aria-hidden />}
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Kitchens in this run, and what students in this batch are ordering most. */
export function WindowHighlights({ windowId }: { windowId: string }) {
  const { state } = useCampus();
  const v = batchView(state, windowId);
  if (!v) return null;
  const rests = v.window.restaurantIds.flatMap((id) => RESTAURANTS.find((r) => r.id === id) ?? []);
  const counts = new Map<string, number>();
  for (const o of state.orders) {
    if (o.windowId !== windowId || o.status !== "confirmed") continue;
    for (const i of o.items) counts.set(i.name, (counts.get(i.name) ?? 0) + i.qty);
  }
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
  const max = top[0]?.[1] ?? 1;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="card-surface p-4 sm:p-5" aria-label="Kitchens in this run">
        <h2 className="mb-3 text-lg font-extrabold">Kitchens in this run</h2>
        <ul className="grid grid-cols-2 gap-3">
          {rests.map((r) => (
            <li key={r.id} className="overflow-hidden rounded-xl border bg-card">
              <FoodImg src={r.image} alt="" className="aspect-[16/9] w-full object-cover" />
              <div className="p-2.5 text-sm"><b className="block truncate">{r.name}</b><span className="text-xs text-muted-foreground">{r.cuisine} · ★ {r.rating}</span></div>
            </li>
          ))}
        </ul>
      </section>
      <section className="card-surface p-4 sm:p-5" aria-label="Popular in this batch">
        <h2 className="mb-3 flex items-center gap-2 text-lg font-extrabold"><Flame className="size-5 text-primary" aria-hidden />Popular in this batch</h2>
        {top.length === 0 ? <p className="text-sm text-muted-foreground">No orders yet. Be the first to order for this window.</p> : (
          <ul className="space-y-3">
            {top.map(([name, n]) => (
              <li key={name} className="text-sm">
                <div className="mb-1 flex justify-between"><b className="truncate">{name}</b><span className="tabular-nums text-muted-foreground">{n} ordered</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-gradient-to-r from-primary/60 to-primary" style={{ width: `${Math.round((n / max) * 100)}%` }} /></div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

const STANDARD_FEE = 45; // typical single-order delivery fee, for comparison
const TRIP_KM = 6; // round trip from the nearest town to campus
const KG_CO2_PER_KM = 0.04; // two-wheeler estimate

/** What one shared run saves compared with every student ordering separately. */
export function ImpactCard({ windowId }: { windowId: string }) {
  const { state } = useCampus();
  const v = batchView(state, windowId);
  if (!v) return null;
  const orders = Math.max(v.count, 1);
  const tripsSaved = Math.max(orders - 1, 0);
  const co2 = tripsSaved * TRIP_KM * KG_CO2_PER_KM;
  const feeSaved = Math.max(STANDARD_FEE - 25, 0) * orders;
  const items = [
    { icon: Truck, big: `${tripsSaved}`, small: `trip${tripsSaved === 1 ? "" : "s"} saved`, note: `1 shared run instead of ${orders}` },
    { icon: Leaf, big: `${co2.toFixed(1)} kg`, small: "CO₂ avoided", note: `${TRIP_KM} km round trip each` },
    { icon: Wallet, big: `₹${feeSaved}`, small: "saved by students", note: "vs a ₹45 standard delivery fee" },
  ];
  return (
    <section className="card-surface p-4 sm:p-5" aria-label="Batch impact">
      <h2 className="mb-1 text-lg font-extrabold">Why batching helps</h2>
      <p className="mb-3 text-sm text-muted-foreground">One partner collects from every kitchen and makes a single trip to campus.</p>
      <ul className="grid gap-3 sm:grid-cols-3">
        {items.map((i) => (
          <li key={i.small} className="rounded-xl bg-muted p-3">
            <i.icon className="mb-1 size-5 text-primary" aria-hidden />
            <div className="text-2xl font-black tabular-nums">{i.big}</div>
            <div className="text-sm font-bold">{i.small}</div>
            <div className="text-xs text-muted-foreground">{i.note}</div>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[11px] text-muted-foreground">Estimates based on the current batch size and the assumptions shown.</p>
    </section>
  );
}
