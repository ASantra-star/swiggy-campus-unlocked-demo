import { Link } from "@tanstack/react-router";
import { Bell, Calculator, Share2, ShoppingCart, UtensilsCrossed } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { batchView, computeThreshold } from "@/lib/campus/engine";
import * as ops from "@/lib/campus/ops";
import { RESTAURANTS } from "@/lib/campus/seed";
import { useCampus } from "@/lib/campus/store";
import type { Assumptions } from "@/lib/campus/types";
import { cn } from "@/lib/utils";
import { DemoTag, Explainer, StatusBadge, rupee } from "./bits";

export function WindowCard({ windowId, selected }: { windowId: string; selected?: boolean }) {
  const { state } = useCampus();
  const v = batchView(state, windowId);
  if (!v) return null;
  const names = v.window.restaurantIds.map((id) => RESTAURANTS.find((r) => r.id === id)?.name.replace(" (demo)", "")).filter(Boolean);
  return (
    <div className={cn("card-surface flex min-w-0 flex-col p-4", selected && "ring-2 ring-primary")} data-testid={`window-${windowId}`}>
      <div className="mb-2 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-base font-extrabold">{v.window.name}</h3>
          <p className="text-xs text-muted-foreground">{v.window.dayLabel} · {v.window.timeLabel}</p>
        </div>
        <StatusBadge status={v.status} />
      </div>
      <dl className="mb-3 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
        <dt className="text-muted-foreground">Order cutoff</dt><dd className="text-right font-semibold">{v.window.cutoffLabel}</dd>
        <dt className="text-muted-foreground">Confirmed eligible</dt><dd className="text-right font-semibold tabular-nums">{v.count}</dd>
        <dt className="text-muted-foreground">Minimum required</dt><dd className="text-right font-semibold">{v.target ?? "—"}</dd>
        <dt className="text-muted-foreground">Remaining</dt><dd className="text-right font-semibold">{v.remaining ?? "—"}</dd>
        <dt className="text-muted-foreground">Ordering</dt><dd className={cn("text-right font-semibold", v.canOrder ? "text-success" : "text-destructive")}>{v.canOrder ? "Open" : "Closed"}</dd>
      </dl>
      <div className="mb-3 h-2 overflow-hidden rounded-full bg-muted"><div className={cn("h-full", v.thresholdMet ? "bg-success" : "bg-primary")} style={{ width: `${v.progress}%` }} /></div>
      <p className="mb-3 line-clamp-2 text-xs text-muted-foreground">Curated: {names.join(", ")}</p>
      <Button asChild className="mt-auto min-h-11 w-full"><Link to="/unlock/$windowId" params={{ windowId }}>{v.canOrder ? "View menu" : "View window"}</Link></Button>
    </div>
  );
}

export function DecisionPanel({ windowId }: { windowId: string }) {
  const { state, run } = useCampus();
  const v = batchView(state, windowId);
  if (!v) return null;
  const later = state.windows.filter((w) => w.id !== windowId && batchView(state, w.id)?.canOrder);
  const notified = state.notifyRequests.includes(windowId);
  const share = async () => {
    const url = typeof window !== "undefined" ? `${window.location.origin}/unlock/${windowId}` : "";
    const text = `Join the ${v.window.name} Campus Unlock batch: ${v.count}/${v.target ?? "?"} orders so far.`;
    try {
      if (navigator.share) await navigator.share({ title: "Campus Unlock", text, url });
      else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        toast.success("Link copied. Sharing does not count as an order.");
      }
    } catch {
      toast.message("Share cancelled. Sharing never counts as an order.");
    }
  };
  return (
    <section className="card-surface p-4 sm:p-5" aria-label="Should I order now?">
      <h3 className="mb-3 text-lg font-extrabold">Should I order now?</h3>
      <ul className="mb-3 grid gap-2 text-sm sm:grid-cols-2">
        <li className="rounded-xl bg-muted p-3"><b>Progress:</b> {v.count}/{v.target ?? "—"} ({v.progress}%)</li>
        <li className="rounded-xl bg-muted p-3"><b>Orders remaining:</b> {v.remaining ?? "—"}</li>
        <li className="rounded-xl bg-muted p-3"><b>Time left:</b> {v.window.cutoffPassed ? "Cutoff passed" : `until ${v.window.cutoffLabel} cutoff`}</li>
        <li className="rounded-xl bg-muted p-3"><b>Status:</b> <StatusBadge status={v.status} className="ml-1" /></li>
        <li className="rounded-xl bg-muted p-3 sm:col-span-2"><b>If not unlocked:</b> orders are cancelled and refunded in full; nothing is dispatched. You can then join a later window.</li>
        <li className="rounded-xl bg-muted p-3"><b>Can I still order?</b> {v.canOrder ? "Yes" : "No — this window is closed"}</li>
        <li className="rounded-xl bg-muted p-3"><b>Later windows:</b> {later.length ? later.map((w) => w.name).join(", ") : "None open"}</li>
      </ul>
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <Button asChild variant="secondary" className="min-h-11"><a href="#menu"><UtensilsCrossed />View menu</a></Button>
        {ops.cartTotals(state).count > 0
          ? <Button asChild className="min-h-11" disabled={!v.canOrder}><Link to="/cart"><ShoppingCart />Checkout ({ops.cartTotals(state).count})</Link></Button>
          : <Button asChild className="min-h-11" disabled={!v.canOrder}><a href="#quick-order"><ShoppingCart />Order now</a></Button>}
        <Button variant="outline" className="min-h-11" onClick={share}><Share2 />Share window</Button>
        <Button variant="outline" className="min-h-11" disabled={notified} onClick={() => run((s) => ops.notifyMe(s, windowId), "We'll notify you about the next window. This is not an order.")}>
          <Bell />{notified ? "Notification set" : "Notify me"}
        </Button>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">Sharing and notifications never count towards the batch.</p>
    </section>
  );
}

const FIELDS: { key: keyof Assumptions; label: string; unit: string }[] = [
  { key: "fixedRouteCost", label: "Fixed route cost", unit: "₹" },
  { key: "pickupCost", label: "Pickup / collection cost", unit: "₹" },
  { key: "netRevenuePerOrder", label: "Net platform revenue / order", unit: "₹" },
  { key: "variableCostPerOrder", label: "Variable cost / order", unit: "₹" },
  { key: "merchantMinimum", label: "Merchant minimum", unit: "orders" },
  { key: "routeCapacity", label: "Max route capacity", unit: "orders" },
  { key: "campusDropCapacity", label: "Max CampusDrop capacity", unit: "orders" },
  { key: "operationalBuffer", label: "Operational buffer", unit: "orders" },
];

export function ThresholdPanel({ editable = true }: { editable?: boolean }) {
  const { state, run } = useCampus();
  const a = state.assumptions;
  const t = computeThreshold(a);
  return (
    <section className="card-surface p-4 sm:p-5" aria-label="Dynamic threshold engine">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Calculator className="size-5 text-primary" aria-hidden />
        <h3 className="text-lg font-extrabold">Dynamic threshold engine</h3>
        <DemoTag>Illustrative assumptions</DemoTag>
      </div>
      {editable && (
        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          {FIELDS.map((f) => (
            <div key={f.key} className="grid gap-1">
              <Label htmlFor={`a-${f.key}`} className="text-xs">{f.label} <span className="text-muted-foreground">({f.unit})</span></Label>
              <Input id={`a-${f.key}`} type="number" inputMode="numeric" min={0} value={a[f.key]} className="min-h-11"
                onChange={(e) => {
                  const n = Number(e.target.value);
                  if (e.target.value === "" || !Number.isFinite(n) || n < 0) return;
                  run((s) => ops.setAssumptions(s, { [f.key]: n }));
                }} />
            </div>
          ))}
        </div>
      )}
      <div className="space-y-2 rounded-xl bg-muted p-3 text-sm">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2"><span>Fixed costs (route + pickup)</span><b>{rupee(t.fixedCosts)}</b></div>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2"><span>Contribution / order ({rupee(a.netRevenuePerOrder)} − {rupee(a.variableCostPerOrder)})</span><b className={t.contribution <= 0 ? "text-destructive" : ""}>{rupee(t.contribution)}</b></div>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2"><span>Economic minimum = ⌈{t.fixedCosts} ÷ {t.contribution}⌉</span><b>{t.economicMinimum ?? "n/a"}</b></div>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2"><span>Merchant minimum</span><b>{t.merchantMinimum}</b></div>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2"><span>Highest + buffer ({a.operationalBuffer})</span><b>{t.withBuffer ?? "n/a"}</b></div>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2"><span>Capacity (min of route, CampusDrop)</span><b>{t.capacity}</b></div>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-t pt-2 text-base"><span className="font-bold">Dispatch threshold</span>
          <b className={cn("text-xl", !t.feasible && "text-destructive")} data-testid="threshold-value">{t.threshold ?? "—"}</b></div>
      </div>
      <div className="mt-3"><Explainer>{t.reason} Cutoff time, food-safety and staffing are checked separately as operational readiness — reaching the threshold alone never approves dispatch.</Explainer></div>
      {editable && <Button variant="ghost" className="mt-2" onClick={() => run(ops.resetAssumptions, "Assumptions restored (threshold 20).")}>Restore default assumptions</Button>}
    </section>
  );
}
