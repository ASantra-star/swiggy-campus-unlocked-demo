import { createFileRoute, Link } from "@tanstack/react-router";
import { PartyPopper } from "lucide-react";
import { z } from "zod";
import { BatchTracker } from "@/components/campus/BatchTracker";
import { DemoTag, PageHeader, rupee } from "@/components/campus/bits";
import { OrderTimeline } from "@/components/campus/OrderTimeline";
import { Button } from "@/components/ui/button";
import { canCancel, orderStage } from "@/lib/campus/engine";
import { pageHead } from "@/lib/campus/head";
import * as ops from "@/lib/campus/ops";
import { RESTAURANTS } from "@/lib/campus/seed";
import { useCampus } from "@/lib/campus/store";

export const Route = createFileRoute("/orders/$orderId")({
  validateSearch: z.object({ placed: z.boolean().optional() }),
  head: () => pageHead("Order tracking", "Simulated tracking for a Campus Unlock demo order."),
  component: OrderPage,
});

function OrderPage() {
  const { orderId } = Route.useParams();
  const { placed } = Route.useSearch();
  const { state, run, hydrated } = useCampus();
  const o = state.orders.find((x) => x.id === orderId);
  if (!o) return <div className="card-surface p-8 text-center">{hydrated ? <>Order not found. <Link to="/orders" className="font-bold text-primary">All orders</Link></> : "Loading…"}</div>;
  const stage = orderStage(state, o);
  const w = state.windows.find((x) => x.id === o.windowId);
  return (
    <div className="space-y-5">
      {placed && o.status === "confirmed" && (
        <div className="flex items-start gap-3 rounded-2xl bg-success-soft p-4 text-success" role="status">
          <PartyPopper className="size-6 shrink-0" aria-hidden />
          <div><b className="block">Demo order confirmed — {o.id}</b><span className="text-sm">It now counts towards the {w?.name} batch. No payment was taken.</span></div>
        </div>
      )}
      <PageHeader eyebrow={<Link to="/orders">← Orders</Link>} title={o.id}>{RESTAURANTS.find((r) => r.id === o.restaurantId)?.name} · {w?.name} window · {w?.timeLabel}</PageHeader>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className="card-surface p-5">
          <div className="mb-3 flex items-center justify-between"><h2 className="font-bold">Tracking</h2><DemoTag>Simulated</DemoTag></div>
          {o.status === "cancelled" ? <p className="text-destructive font-semibold">This order was cancelled and no longer counts towards the batch.</p> : <OrderTimeline stage={stage} />}
        </section>
        <div className="space-y-4">
          <section className="card-surface p-5">
            <h2 className="mb-2 font-bold">Collection code</h2>
            <div className="mb-2 text-4xl font-black tracking-[0.3em] text-primary" data-testid="order-otp">{o.otp}</div>
            <p className="text-xs text-muted-foreground">Demo OTP to show at CampusDrop. Not a real verification code.</p>
            <ul className="mt-3 space-y-1 text-sm">{o.items.map((i) => <li key={i.itemId} className="flex justify-between"><span>{i.qty}× {i.name}</span><span>{rupee(i.price * i.qty)}</span></li>)}</ul>
            <div className="mt-2 flex justify-between border-t pt-2 font-bold"><span>Total (demo)</span><span>{rupee(o.total)}</span></div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="outline" className="min-h-11" disabled={!canCancel(state, o)} onClick={() => run((s) => ops.cancelOrder(s, o.id), "Order cancelled. Batch count reduced.")}>Cancel order</Button>
              <Button asChild variant="secondary" className="min-h-11"><Link to="/campusdrop">Go to CampusDrop</Link></Button>
            </div>
          </section>
          <BatchTracker windowId={o.windowId} />
        </div>
      </div>
    </div>
  );
}
