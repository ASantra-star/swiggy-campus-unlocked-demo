import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import { useState } from "react";
import { BatchTracker } from "@/components/campus/BatchTracker";
import { DemoTag, Explainer, PageHeader, StatusBadge, VegMark, rupee } from "@/components/campus/bits";
import { McpCartActivity } from "@/components/campus/McpActivity";
import { QtyControl } from "@/components/campus/Menu";
import { Button } from "@/components/ui/button";
import { batchView, FEE_DELIVERY, FEE_PLATFORM } from "@/lib/campus/engine";
import { pageHead } from "@/lib/campus/head";
import * as ops from "@/lib/campus/ops";
import { useCampus } from "@/lib/campus/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/cart")({
  head: () => pageHead("Cart & checkout", "Checkout for a Campus Unlock window."),
  component: Cart,
});

function Cart() {
  const { state, run } = useCampus();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const t = ops.cartTotals(state);
  const v = batchView(state, state.cartWindowId);
  const restaurant = t.lines[0]?.restaurant;
  const place = () => {
    setBusy(true);
    const r = run((s) => ops.placeOrder(s, Date.now()));
    setBusy(false);
    if (r.ok && r.value) void navigate({ to: "/orders/$orderId", params: { orderId: r.value.id }, search: { placed: true } });
  };
  if (t.lines.length === 0)
    return (
      <div>
        <PageHeader title="Your cart" />
        <div className="card-surface p-10 text-center">
          <p className="mb-4 text-muted-foreground">Your cart is empty. Items only count towards a batch once you place the order.</p>
          <Button asChild className="min-h-11"><Link to="/unlock/$windowId" params={{ windowId: state.cartWindowId }}>Order for {state.windows.find((w) => w.id === state.cartWindowId)?.name ?? "a window"}</Link></Button>
        </div>
      </div>
    );
  return (
    <div className="grid gap-5 pb-24 lg:grid-cols-[minmax(0,1fr)_380px] lg:pb-0">
      <div className="space-y-4">
        <PageHeader title="Cart & checkout">From {restaurant?.name}. One restaurant per order.</PageHeader>
        <ul className="divide-y rounded-2xl border bg-card">
          {t.lines.map((l) => (
            <li key={l.itemId} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4">
              <div className="min-w-0"><div className="flex items-center gap-2"><VegMark veg={l.item.veg} /><b className="truncate">{l.item.name}</b></div><div className="text-sm text-muted-foreground">{rupee(l.item.price)} × {l.qty} = {rupee(l.item.price * l.qty)}</div></div>
              <QtyControl itemId={l.itemId} />
            </li>
          ))}
        </ul>
        <section className="card-surface p-4">
          <h2 className="mb-2 font-bold">Delivery window</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {state.windows.map((w) => {
              const wv = batchView(state, w.id);
              const hasR = restaurant ? w.restaurantIds.includes(restaurant.id) : true;
              const disabled = !wv?.canOrder || !hasR;
              return (
                <button key={w.id} disabled={disabled} aria-pressed={state.cartWindowId === w.id} onClick={() => run((s) => ({ state: { ...s, cartWindowId: w.id }, ok: true }))}
                  className={cn("min-h-14 rounded-xl border p-3 text-left text-sm disabled:opacity-50", state.cartWindowId === w.id && "border-primary bg-primary-soft")}>
                  <b className="block">{w.name} · {w.timeLabel}</b>
                  <span className="text-xs text-muted-foreground">{!hasR ? "Restaurant not on this menu" : wv ? `${wv.count}/${wv.target ?? "—"} · ${wv.canOrder ? "open" : "closed"}` : ""}</span>
                </button>
              );
            })}
          </div>
        </section>
        <BatchTracker windowId={state.cartWindowId} />
        <McpCartActivity />
      </div>
      <aside className="space-y-3 lg:sticky lg:top-20 lg:self-start">
        <section className="card-surface p-4">
          <div className="mb-2 flex items-center justify-between"><h2 className="font-bold">Bill</h2><DemoTag>Illustrative</DemoTag></div>
          <dl className="space-y-1.5 text-sm">
            <div className="flex justify-between"><dt>Item subtotal</dt><dd>{rupee(t.subtotal)}</dd></div>
            <div className="flex justify-between"><dt>Campus delivery fee</dt><dd>{rupee(FEE_DELIVERY)}</dd></div>
            <div className="flex justify-between"><dt>Platform fee</dt><dd>{rupee(FEE_PLATFORM)}</dd></div>
            <div className="flex justify-between border-t pt-2 text-base font-extrabold"><dt>Total payable</dt><dd data-testid="cart-total">{rupee(t.total)}</dd></div>
          </dl>
          {v && <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">Batch: <StatusBadge status={v.status} /></div>}
          <div className="mt-3"><Explainer>Your order counts towards the batch once it is confirmed. If the batch doesn't unlock by cutoff, the order is cancelled with a full refund.</Explainer></div>
        </section>
        <div className="fixed inset-x-0 bottom-16 z-40 border-t bg-card p-3 lg:static lg:border-0 lg:bg-transparent lg:p-0">
          <Button onClick={place} disabled={busy || !v?.canOrder} className="min-h-14 w-full rounded-2xl text-base font-bold">
            <ShieldCheck /> Place order · {rupee(t.total)}
          </Button>
          <p className="mt-1 text-center text-[11px] text-muted-foreground">Pay on collection · Cash or UPI at CampusDrop.</p>
        </div>
      </aside>
    </div>
  );
}
