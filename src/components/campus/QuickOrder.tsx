import { useNavigate } from "@tanstack/react-router";
import { Zap } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { batchView, FEE_DELIVERY, FEE_PLATFORM } from "@/lib/campus/engine";
import * as ops from "@/lib/campus/ops";
import { RESTAURANTS } from "@/lib/campus/seed";
import { useCampus } from "@/lib/campus/store";
import { cn } from "@/lib/utils";
import { DemoTag, VegMark, rupee } from "./bits";

/** One-tap ordering for the demo: pick a dish, order, watch the batch count rise by one. */
export function QuickOrder({ windowId, className }: { windowId: string; className?: string }) {
  const { state, run } = useCampus();
  const navigate = useNavigate();
  const v = batchView(state, windowId);
  const dishes = (v?.window.restaurantIds ?? []).flatMap((id) => {
    const r = RESTAURANTS.find((x) => x.id === id);
    return r ? r.menu.slice(0, 2).map((m) => ({ r, m })) : [];
  }).slice(0, 6);
  const [pick, setPick] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  if (!v) return null;
  const chosen = dishes.find((d) => d.m.id === pick) ?? dishes[0];
  const subtotal = chosen ? chosen.m.price * qty : 0;
  const total = subtotal + FEE_DELIVERY + FEE_PLATFORM;
  const place = () => {
    if (!chosen) return;
    const r = run((s) => ops.quickOrder(s, windowId, chosen.m.id, qty, Date.now()));
    if (r.ok && r.value) void navigate({ to: "/orders/$orderId", params: { orderId: r.value.id }, search: { placed: true } });
  };
  return (
    <section className={cn("card-surface p-4 sm:p-5", className)} aria-label="Quick order">
      <div className="mb-1 flex flex-wrap items-center gap-2"><Zap className="size-5 text-primary" aria-hidden /><h2 className="text-lg font-extrabold">Order for {v.window.name}</h2><DemoTag>One tap · no payment</DemoTag></div>
      <p className="mb-3 text-sm text-muted-foreground">Order for the <b>{v.window.name}</b> window. Your order joins the batch — {v.count} of {v.target ?? "—"} students have ordered so far.</p>
      {!v.canOrder ? (
        <p className="rounded-xl bg-muted p-3 text-sm">This window isn't taking orders right now. {v.explanation}</p>
      ) : (
        <>
          <div className="mb-3 grid gap-2 sm:grid-cols-2">
            {dishes.map(({ r, m }) => (
              <button key={m.id} type="button" aria-pressed={chosen?.m.id === m.id} onClick={() => setPick(m.id)}
                className={cn("grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-xl border p-3 text-left text-sm", chosen?.m.id === m.id ? "border-primary bg-primary-soft" : "bg-card hover:border-primary/50")}>
                <VegMark veg={m.veg} />
                <span className="min-w-0"><b className="block truncate">{m.name}</b><span className="block truncate text-xs text-muted-foreground">{r.name.replace(" (demo)", "")}</span></span>
                <b className="tabular-nums">{rupee(m.price)}</b>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-md border border-primary text-primary" role="group" aria-label="Quantity">
              <button type="button" className="grid size-11 place-items-center text-lg font-bold" aria-label="Decrease quantity" onClick={() => setQty(Math.max(1, qty - 1))}>−</button>
              <span className="w-7 text-center font-bold tabular-nums">{qty}</span>
              <button type="button" className="grid size-11 place-items-center text-lg font-bold" aria-label="Increase quantity" onClick={() => setQty(Math.min(10, qty + 1))}>+</button>
            </div>
            <Button onClick={place} className="min-h-12 flex-1 rounded-2xl text-base font-bold sm:flex-none sm:px-8"><Zap />Order now · {rupee(total)}</Button>
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">Includes {rupee(FEE_DELIVERY)} campus delivery + {rupee(FEE_PLATFORM)} platform fee. Prefer a different restaurant? Browse the full menu below or in Food.</p>
        </>
      )}
    </section>
  );
}
