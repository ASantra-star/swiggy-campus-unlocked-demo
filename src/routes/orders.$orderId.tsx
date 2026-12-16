import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, PartyPopper, Users } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { BatchTracker } from "@/components/campus/BatchTracker";
import { DemoTag, PageHeader, rupee } from "@/components/campus/bits";
import { ImpactCard } from "@/components/campus/WindowExtras";
import { DeliveryMap } from "@/components/campus/DeliveryMap";
import { McpActivity } from "@/components/campus/McpActivity";
import { OrderTimeline } from "@/components/campus/OrderTimeline";
import { Button } from "@/components/ui/button";
import { batchView, canCancel, orderStage } from "@/lib/campus/engine";
import { pageHead } from "@/lib/campus/head";
import * as ops from "@/lib/campus/ops";
import { RESTAURANTS } from "@/lib/campus/seed";
import { useCampus } from "@/lib/campus/store";

export const Route = createFileRoute("/orders/$orderId")({
  validateSearch: z.object({ placed: z.boolean().optional() }),
  head: () => pageHead("Order tracking", "Tracking for a Campus Unlock order."),
  component: OrderPage,
});

function NextStep({ orderId }: { orderId: string }) {
  const { state, run } = useCampus();
  const o = state.orders.find((x) => x.id === orderId);
  if (!o || o.status !== "confirmed") return null;
  const v = batchView(state, o.windowId);
  if (!v) return null;
  const stage = orderStage(state, o);
  const now = () => Date.now();
  const live = state.autoplay;
  let title: string;
  let body: string;
  let actions: React.ReactNode = null;
  if (o.collected) {
    title = "Collected — enjoy your order";
    body = "Your order was handed over at CampusDrop with the OTP.";
    actions = <Button asChild className="min-h-11"><Link to="/">Back to home</Link></Button>;
  } else if (!v.thresholdMet) {
    title = `${v.remaining} more order${v.remaining === 1 ? "" : "s"} to unlock your run`;
    body = live
      ? `${v.count} of ${v.target} students have ordered for ${v.window.name}. This updates live — your food is dispatched once the batch is full.`
      : "Your order is counted. Add classmates to reach the threshold.";
    if (!live) actions = (
      <>
        <Button variant="secondary" className="min-h-11" onClick={() => run((s) => ops.simAdd(s, o.windowId, 1, now()))}>+1 classmate</Button>
        <Button variant="secondary" className="min-h-11" onClick={() => run((s) => ops.simAdd(s, o.windowId, 5, now()))}>+5 classmates</Button>
        <Button className="min-h-11" onClick={() => run((s) => ops.simAdd(s, o.windowId, v.remaining ?? 0, now()), "Batch unlocked.")}><Users />Fill to unlock</Button>
      </>
    );
  } else if (!v.dispatchApproved) {
    title = "Batch is full — waiting on operational checks";
    body = "Reaching the threshold is not enough on its own. Dispatch starts once the campus checks pass.";
    actions = <Button asChild variant="secondary" className="min-h-11"><Link to="/ops">Open Operations console</Link></Button>;
  } else if (stage < 7) {
    title = "Unlocked — your run is on its way";
    body = live ? "Preparation, dispatch and arrival at CampusDrop are updating live." : "Move the order through preparation, dispatch and arrival.";
    if (!live) actions = <Button className="min-h-11" onClick={() => run((s) => ops.advanceFulfilment(s, o.windowId))}>Advance to next stage <ArrowRight /></Button>;
  } else {
    title = "Ready for collection";
    body = `Show code ${o.otp} at CampusDrop. Staff verify it and hand over your sealed order.`;
    actions = <Button asChild className="min-h-11"><Link to="/campusdrop" search={{ w: o.windowId }}>Go to CampusDrop <ArrowRight /></Link></Button>;
  }
  return (
    <section className="card-surface border-primary/40 bg-primary-soft p-4 sm:p-5" aria-label="Next step">
      <div className="mb-1 flex items-center gap-2 text-[11px] font-black uppercase tracking-wider text-primary">{live && !o.collected && <span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" /><span className="relative inline-flex size-2 rounded-full bg-primary" /></span>}{live && !o.collected ? "Live" : "Status"}</div>
      <h2 className="text-lg font-extrabold">{title}</h2>
      <p className="mb-3 mt-1 text-sm text-muted-foreground">{body}</p>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </section>
  );
}

function RateOrder({ orderId }: { orderId: string }) {
  const { state, run } = useCampus();
  const o = state.orders.find((x) => x.id === orderId);
  const [stars, setStars] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const TAGS = ["On time", "Hot & fresh", "Easy pickup", "Good value"];
  if (!o) return null;
  if (o.rating) return (
    <section className="card-surface p-4 text-sm sm:p-5" aria-label="Your rating">
      <div className="mb-1 text-lg text-primary" aria-label={`${o.rating} out of 5 stars`}>{"★".repeat(o.rating)}<span className="text-muted-foreground/30">{"★".repeat(5 - o.rating)}</span></div>
      <b>Thanks for rating your order.</b> Feedback helps decide which windows and kitchens run next.
      <div className="mt-3 flex flex-wrap gap-2"><Button asChild className="min-h-11"><Link to="/">Order again</Link></Button><Button asChild variant="outline" className="min-h-11"><Link to="/orders">All orders</Link></Button></div>
    </section>
  );
  return (
    <section className="card-surface p-4 sm:p-5" aria-label="Rate your order">
      <h2 className="mb-1 text-lg font-extrabold">How was your order?</h2>
      <div className="mb-3 flex gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={stars === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => setStars(n)} className={`grid size-11 place-items-center rounded-lg text-2xl ${n <= stars ? "text-primary" : "text-muted-foreground/40"}`}>★</button>)}
      </div>
      <div className="mb-3 flex flex-wrap gap-2">
        {TAGS.map((t) => <button key={t} type="button" aria-pressed={tags.includes(t)} onClick={() => setTags((x) => (x.includes(t) ? x.filter((y) => y !== t) : [...x, t]))} className={`min-h-9 rounded-full border px-3 text-xs font-semibold ${tags.includes(t) ? "border-primary bg-primary-soft text-primary" : "bg-card"}`}>{t}</button>)}
      </div>
      <Button disabled={stars === 0} className="min-h-11" onClick={() => run((st) => ops.rateOrder(st, orderId, stars), "Thanks for your feedback.")}>Submit</Button>
    </section>
  );
}

function OrderPage() {
  const { orderId } = Route.useParams();
  const { placed } = Route.useSearch();
  const { state, run, hydrated } = useCampus();
  const o = state.orders.find((x) => x.id === orderId);
  if (!o) return <div className="card-surface p-8 text-center">{hydrated ? <>Order not found. <Link to="/orders" className="font-bold text-primary">All orders</Link></> : "Loading…"}</div>;
  const stage = orderStage(state, o);
  const w = state.windows.find((x) => x.id === o.windowId);
  const position = ops.batchPosition(state, o);
  const v = batchView(state, o.windowId);
  return (
    <div className="space-y-5">
      {placed && o.status === "confirmed" && (
        <div className="flex items-start gap-3 rounded-2xl bg-success-soft p-4 text-success" role="status">
          <PartyPopper className="size-6 shrink-0" aria-hidden />
          <div>
            <b className="block">Order confirmed — {o.id}</b>
            <span className="text-sm">{position && v ? `You are order ${position} of ${v.target ?? "—"} in the ${w?.name} batch. ` : ""}Pay on collection.</span>
          </div>
        </div>
      )}
      <PageHeader eyebrow={<Link to="/orders">← Orders</Link>} title={o.id}>{RESTAURANTS.find((r) => r.id === o.restaurantId)?.name} · {w?.name} window · {w?.timeLabel}</PageHeader>
      <NextStep orderId={o.id} />
      {o.status === "confirmed" && <DeliveryMap windowId={o.windowId} />}
      {o.collected && <RateOrder orderId={o.id} />}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <section className="card-surface p-5">
            <div className="mb-3 flex items-center justify-between"><h2 className="font-bold">Tracking</h2><DemoTag>Simulated</DemoTag></div>
            {o.status === "cancelled" ? <p className="font-semibold text-destructive">This order was cancelled and no longer counts towards the batch.</p> : <OrderTimeline stage={stage} />}
          </section>
          <McpActivity order={o} />
        </div>
        <div className="space-y-4">
          <section className="card-surface p-5">
            <h2 className="mb-2 font-bold">Collection code</h2>
            <div className="mb-2 text-4xl font-black tracking-[0.3em] text-primary" data-testid="order-otp">{o.otp}</div>
            <p className="text-xs text-muted-foreground">Show this code at CampusDrop to collect your order.</p>
            <ul className="mt-3 space-y-1 text-sm">{o.items.map((i) => <li key={i.itemId} className="flex justify-between"><span>{i.qty}× {i.name}</span><span>{rupee(i.price * i.qty)}</span></li>)}</ul>
            <div className="mt-2 flex justify-between border-t pt-2 font-bold"><span>Total</span><span>{rupee(o.total)}</span></div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="outline" className="min-h-11" disabled={!canCancel(state, o)} onClick={() => run((s) => ops.cancelOrder(s, o.id), "Order cancelled. Batch count reduced.")}>Cancel order</Button>
              <Button asChild variant="secondary" className="min-h-11"><Link to="/campusdrop" search={{ w: o.windowId }}>Go to CampusDrop</Link></Button>
            </div>
          </section>
          <BatchTracker windowId={o.windowId} />
          <ImpactCard windowId={o.windowId} />
        </div>
      </div>
    </div>
  );
}
