import { createFileRoute, Link } from "@tanstack/react-router";
import { ChefHat, Clock, Lock, PackageCheck } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { FoodImg, PageHeader, rupee } from "@/components/campus/bits";
import { Button } from "@/components/ui/button";
import { batchView } from "@/lib/campus/engine";
import { pageHead } from "@/lib/campus/head";
import { RESTAURANTS } from "@/lib/campus/seed";
import { useCampus } from "@/lib/campus/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/kitchen")({
  validateSearch: z.object({ w: z.string().optional() }),
  head: () => pageHead("Kitchen board", "The merchant view of a Campus Unlock batch: what to prepare and when it is collected."),
  component: KitchenPage,
});

type Step = "new" | "preparing" | "ready";
const NEXT: Record<Step, { label: string; to: Step } | null> = { new: { label: "Start preparing", to: "preparing" }, preparing: { label: "Mark ready for pickup", to: "ready" }, ready: null };

function KitchenPage() {
  const { state } = useCampus();
  const { w } = Route.useSearch();
  const windowId = w ?? state.selectedWindowId;
  const v = batchView(state, windowId);
  const [steps, setSteps] = useState<Record<string, Step>>({});
  if (!v) return <div className="card-surface p-8 text-center">Window not found.</div>;
  const confirmed = state.orders.filter((o) => o.windowId === windowId && o.status === "confirmed");
  const unlocked = v.thresholdMet && v.dispatchApproved;
  const rests = v.window.restaurantIds.flatMap((id) => RESTAURANTS.find((r) => r.id === id) ?? []);
  const pickup = v.window.timeLabel.split("–")[0]?.trim();
  const totalItems = confirmed.reduce((t, o) => t + o.items.reduce((n, i) => n + i.qty, 0), 0);

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Merchant view" title="Kitchen board">One consolidated order per kitchen, released once the batch is confirmed. One partner collects from every kitchen.</PageHeader>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Delivery window">
        {state.windows.map((x) => (
          <Link key={x.id} to="/kitchen" search={{ w: x.id }} role="tab" aria-selected={x.id === windowId} className={cn("min-h-10 rounded-full border px-4 py-2 text-sm font-semibold", x.id === windowId ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary")}>{x.name}</Link>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-4">
        {[
          { icon: PackageCheck, big: String(confirmed.length), small: "orders in batch" },
          { icon: ChefHat, big: String(rests.length), small: "kitchens" },
          { icon: ChefHat, big: String(totalItems), small: "items to prepare" },
          { icon: Clock, big: pickup ?? "—", small: "partner pickup by" },
        ].map((s) => (
          <div key={s.small} className="card-surface p-4"><s.icon className="mb-1 size-5 text-primary" aria-hidden /><div className="text-2xl font-black tabular-nums">{s.big}</div><div className="text-xs text-muted-foreground">{s.small}</div></div>
        ))}
      </div>
      {!unlocked && (
        <div className="flex items-start gap-3 rounded-2xl bg-primary-soft p-4 text-sm" role="status">
          <Lock className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
          <span><b>Kitchens are not asked to prepare yet.</b> {v.thresholdMet ? "The batch is full; waiting on operational checks." : `${v.remaining} more order${v.remaining === 1 ? "" : "s"} are needed to confirm this batch.`} Counts below are what is booked so far; nothing is committed until the run is approved.</span>
        </div>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        {rests.map((r) => {
          const orders = confirmed.filter((o) => o.restaurantId === r.id);
          const lines = new Map<string, { name: string; qty: number; amount: number }>();
          for (const o of orders) for (const i of o.items) {
            const cur = lines.get(i.itemId) ?? { name: i.name, qty: 0, amount: 0 };
            lines.set(i.itemId, { name: i.name, qty: cur.qty + i.qty, amount: cur.amount + i.price * i.qty });
          }
          const rows = [...lines.values()].sort((a, b) => b.qty - a.qty);
          const key = `${windowId}:${r.id}`;
          const step = steps[key] ?? "new";
          const next = NEXT[step];
          return (
            <section key={r.id} className="card-surface flex flex-col overflow-hidden" aria-label={r.name}>
              <div className="flex items-center gap-3 p-4">
                <FoodImg src={r.image} alt="" className="size-14 rounded-xl object-cover" />
                <div className="min-w-0 flex-1"><h2 className="truncate font-extrabold">{r.name}</h2><p className="text-xs text-muted-foreground">{orders.length} order{orders.length === 1 ? "" : "s"} · {rows.reduce((n, l) => n + l.qty, 0)} items</p></div>
                <span className={cn("rounded-full px-3 py-1 text-xs font-bold", step === "ready" ? "bg-success-soft text-success" : step === "preparing" ? "bg-primary-soft text-primary" : "bg-muted text-muted-foreground")}>{step === "ready" ? "Ready for pickup" : step === "preparing" ? "Preparing" : unlocked ? "New batch" : "Not released"}</span>
              </div>
              {rows.length === 0 ? <p className="px-4 pb-4 text-sm text-muted-foreground">No orders for this kitchen yet.</p> : (
                <ul className="divide-y border-t text-sm">
                  {rows.map((l) => (
                    <li key={l.name} className="flex items-center justify-between gap-3 px-4 py-2.5"><span className="min-w-0 truncate"><b className="tabular-nums">{l.qty}×</b> {l.name}</span><span className="tabular-nums text-muted-foreground">{rupee(l.amount)}</span></li>
                  ))}
                </ul>
              )}
              <div className="mt-auto flex items-center justify-between gap-2 border-t bg-muted/50 p-3">
                <span className="text-xs text-muted-foreground">Payout this run: <b className="text-foreground">{rupee(rows.reduce((t, l) => t + l.amount, 0))}</b></span>
                {next && <Button size="sm" className="min-h-10" disabled={!unlocked} onClick={() => setSteps((s) => ({ ...s, [key]: next.to }))}>{next.label}</Button>}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
