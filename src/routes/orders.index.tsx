import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { DemoTag, PageHeader, Pill, StatusBadge, rupee } from "@/components/campus/bits";
import { Button } from "@/components/ui/button";
import { batchView, canCancel, orderStage, TIMELINE } from "@/lib/campus/engine";
import { pageHead } from "@/lib/campus/head";
import * as ops from "@/lib/campus/ops";
import { RESTAURANTS } from "@/lib/campus/seed";
import { useCampus } from "@/lib/campus/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/orders/")({
  head: () => pageHead("Orders", "Demo order history, batch status and CampusDrop collection status."),
  component: Orders,
});

function Orders() {
  const { state, run } = useCampus();
  const [showSim, setShowSim] = useState(false);
  const list = [...state.orders].filter((o) => showSim || !o.simulated).sort((a, b) => b.createdAt - a.createdAt);
  return (
    <div>
      <PageHeader title="Orders" eyebrow="Order history" actions={<Button variant="outline" className="min-h-11" aria-pressed={showSim} onClick={() => setShowSim(!showSim)}>{showSim ? "Hide" : "Show"} simulated batch orders</Button>}>
        Your demo orders. Simulated batch orders come from Demo Controls and are labelled.
      </PageHeader>
      {list.length === 0 ? (
        <div className="card-surface p-10 text-center text-muted-foreground">No demo orders yet. <Link to="/unlock" className="font-bold text-primary">Place one</Link>.</div>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {list.map((o) => {
            const v = batchView(state, o.windowId);
            const st = orderStage(state, o);
            return (
              <li key={o.id} className="card-surface p-4" data-testid={`order-${o.id}`}>
                <div className="mb-2 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                  <div className="min-w-0"><div className="text-xs text-muted-foreground">{o.id} {o.simulated && <DemoTag>Simulated</DemoTag>}</div><div className="truncate font-bold">{RESTAURANTS.find((r) => r.id === o.restaurantId)?.name}</div></div>
                  <b>{rupee(o.total)}</b>
                </div>
                <p className="mb-2 line-clamp-1 text-sm text-muted-foreground">{o.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}</p>
                <div className="mb-3 flex flex-wrap gap-1.5 text-xs">
                  <Pill tone="muted">{v?.window.name} window</Pill>
                  {v && <StatusBadge status={v.status} />}
                  <Pill tone={o.status === "cancelled" ? "danger" : "success"}>{o.status === "cancelled" ? "Cancelled" : st >= 0 ? (TIMELINE[st] ?? "") : o.status}</Pill>
                  <Pill tone={o.collected ? "success" : "muted"}>{o.collected ? "Collected" : "Awaiting collection"}</Pill>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button asChild size="sm" className="min-h-10"><Link to="/orders/$orderId" params={{ orderId: o.id }}>Track order</Link></Button>
                  <Button size="sm" variant="outline" className={cn("min-h-10")} disabled={!canCancel(state, o)} onClick={() => run((s) => ops.cancelOrder(s, o.id), `${o.id} cancelled. Batch count updated.`)}>Cancel</Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
