import { createFileRoute, Link } from "@tanstack/react-router";
import { MapPin, PackageCheck, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { BatchTracker } from "@/components/campus/BatchTracker";
import { DeliveryMap } from "@/components/campus/DeliveryMap";
import { DemoTag, Explainer, PageHeader, Pill } from "@/components/campus/bits";
import { Journey } from "@/components/campus/Journey";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { batchView, eligibleOrders, orderStage, TIMELINE } from "@/lib/campus/engine";
import { pageHead } from "@/lib/campus/head";
import * as ops from "@/lib/campus/ops";
import { RESTAURANTS } from "@/lib/campus/seed";
import { useCampus } from "@/lib/campus/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/campusdrop")({
  validateSearch: z.object({ w: z.string().optional() }),
  head: () => pageHead("CampusDrop", "Staffed collection point with an OTP handover."),
  component: Drop,
});

function Drop() {
  const { w } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { state, run } = useCampus();
  const windowId = state.windows.some((x) => x.id === w) ? (w as string) : state.selectedWindowId;
  const v = batchView(state, windowId);
  const [otp, setOtp] = useState<Record<string, string>>({});
  if (!v) return null;
  const manifest = [...eligibleOrders(state.orders, windowId, v.threshold.capacity)].sort((a, b) => Number(!b.simulated) - Number(!a.simulated));
  const mine = manifest.filter((o) => !o.simulated);
  const collected = manifest.filter((o) => o.collected).length;
  const stageLabel = TIMELINE[Math.max(3, Math.min(7, v.window.fulfilmentStage))];
  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Step 4 · COLLECTION" title="CampusDrop" actions={<DemoTag>Proposed · demo OTPs</DemoTag>}>A staffed collection point where batched orders are handed over safely.</PageHeader>
      <Journey active="/campusdrop" />
      {mine.map((o) => (
        <section key={o.id} className={cn("flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4", o.collected ? "border-success/40 bg-success-soft" : orderStage(state, o) === 7 ? "border-primary/40 bg-primary-soft" : "bg-card")} aria-label={`Your order ${o.id}`}>
          <div className="min-w-0">
            <div className="text-[11px] font-black uppercase tracking-wider text-primary">Your order</div>
            <div className="text-lg font-extrabold">{o.collected ? `${o.id} collected — enjoy your meal` : orderStage(state, o) === 7 ? `${o.id} is ready for collection` : `${o.id} is on its way to CampusDrop`}</div>
            <p className="text-sm text-muted-foreground">{o.collected ? (o.rating ? "Thanks for rating your order." : "How was it? Your feedback helps decide which windows run next.") : orderStage(state, o) === 7 ? <>Give staff your OTP <b className="tracking-widest text-foreground">{o.otp}</b> and enter it below to collect.</> : "You can collect once the delivery partner arrives and staff mark it ready."}</p>
          </div>
          <Button asChild variant={o.collected ? "default" : "outline"} className="min-h-11"><Link to="/orders/$orderId" params={{ orderId: o.id }}>{o.collected && !o.rating ? "Rate your order" : "View order"}</Link></Button>
        </section>
      ))}
      <div className="flex flex-wrap gap-2">
        {state.windows.map((x) => <button key={x.id} aria-pressed={x.id === windowId} onClick={() => void navigate({ to: ".", search: { w: x.id }, replace: true })} className={cn("min-h-10 rounded-full border px-4 text-sm font-semibold", x.id === windowId ? "border-primary bg-primary text-primary-foreground" : "bg-card")}>{x.name}</button>)}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="card-surface p-4 lg:col-span-1">
          <h2 className="mb-2 flex items-center gap-2 font-bold"><MapPin className="size-4 text-primary" />Proposed collection point</h2>
          <p className="text-sm">Near the main gate / hostel block entrance (indicative).</p>
          <p className="mt-1 text-sm text-muted-foreground">Window: {v.window.timeLabel} · collection {v.window.collectionLabel}</p>
          <div className="mt-3 rounded-xl bg-warning-soft p-3 text-xs text-accent-foreground">The physical location is a proposal and requires written campus permission. It has not been approved.</div>
          <h3 className="mb-1 mt-4 text-sm font-bold">Food-safety handling</h3>
          <ul className="space-y-1 text-xs text-muted-foreground">
            <li>• Sealed, tamper-evident packaging</li><li>• Order ID label on every bag</li><li>• Insulated transport crates</li><li>• Temperature control where required</li><li>• Veg / non-veg / Jain kept separate</li><li>• Time-stamped handover</li>
          </ul>
        </section>
        <div className="space-y-4 lg:col-span-2">
          <BatchTracker windowId={windowId} />
          <DeliveryMap windowId={windowId} />
          <section className="card-surface p-4">
            <h2 className="mb-2 font-bold">Fulfilment flow</h2>
            <ol className="mb-3 grid gap-1 text-sm sm:grid-cols-2">
              {["Student order confirmed", "Batch operationally approved", "Prepared & packed", "Ready for collection", "Student shows OTP", "Marked collected"].map((s, i) => <li key={s} className="rounded-lg bg-muted px-3 py-2"><b>{i + 1}.</b> {s}</li>)}
            </ol>
            <div className="flex flex-wrap items-center gap-2">
              <Pill tone={v.dispatchApproved ? "success" : "warn"}>{v.dispatchApproved ? `Current: ${stageLabel}` : v.thresholdMet ? "Awaiting operational checks" : "Awaiting threshold"}</Pill>
              <Button className="min-h-11" disabled={!v.dispatchApproved || v.window.fulfilmentStage >= 7} onClick={() => run((s) => ops.advanceFulfilment(s, windowId))}>Advance to next stage</Button>
            </div>
          </section>
        </div>
      </div>
      <section className="card-surface p-4" aria-label="Order manifest">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-2 font-bold"><PackageCheck className="size-4 text-primary" />Staff order manifest · {v.window.name}</h2><span className="text-sm"><b>{collected}</b> collected · <b>{manifest.length - collected}</b> awaiting</span></div>
        {manifest.length === 0 ? <p className="text-sm text-muted-foreground">No confirmed eligible orders in this window.</p> : (
          <ul className="grid gap-2 md:grid-cols-2">
            {manifest.map((o) => {
              const st = orderStage(state, o);
              const ready = st === 7;
              return (
                <li key={o.id} className={cn("rounded-xl border p-3", !o.simulated && !o.collected && "border-primary ring-2 ring-primary/30", o.collected && "bg-success-soft")} data-testid={`manifest-${o.id}`}>
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                    <div className="min-w-0"><b className="text-sm">{o.id}</b> {!o.simulated && <span className="ml-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">You</span>}<div className="truncate text-xs text-muted-foreground">{RESTAURANTS.find((r) => r.id === o.restaurantId)?.name} · {o.items.reduce((t, i) => t + i.qty, 0)} items</div></div>
                    <Pill tone={o.collected ? "success" : ready ? "info" : "muted"}>{o.collected ? "Collected" : ready ? "Ready" : (TIMELINE[st] ?? "")}</Pill>
                  </div>
                  {!o.collected && ready && (
                    <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (o.simulated) return; const r = run((s) => ops.collectOrder(s, o.id, otp[o.id] ?? "", Date.now()), `${o.id} collected.`); if (r.ok) setOtp({ ...otp, [o.id]: "" }); }}>
                      <Input inputMode="numeric" maxLength={4} placeholder="OTP" aria-label={`OTP for ${o.id}`} value={o.otpFilled ? o.otp : otp[o.id] ?? ""} readOnly={Boolean(o.otpFilled)} onChange={(e) => setOtp({ ...otp, [o.id]: e.target.value.replace(/\D/g, "") })} className={cn("min-h-10 tracking-widest", o.otpFilled && "bg-muted font-bold")} />
                      <Button type="submit" className="min-h-10" disabled={Boolean(o.otpFilled)}><ShieldCheck />{o.otpFilled ? "Verifying…" : "Verify"}</Button>
                    </form>
                  )}
                  {o.collected && o.collectedAt && <p className="mt-1 text-[11px] text-success">Handed over {new Date(o.collectedAt).toLocaleTimeString()}</p>}
                </li>
              );
            })}
          </ul>
        )}
        <div className="mt-3"><Explainer>Students find their OTP on their order tracking page. Staff verify it before handing over the order.</Explainer></div>
      </section>
    </div>
  );
}
