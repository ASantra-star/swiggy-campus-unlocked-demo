import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { z } from "zod";
import { BatchTracker } from "@/components/campus/BatchTracker";
import { DemoTag, PageHeader, rupee } from "@/components/campus/bits";
import { MenuBrowser, RestaurantHeader } from "@/components/campus/Menu";
import { DecisionPanel } from "@/components/campus/panels";
import { DeliveryMap } from "@/components/campus/DeliveryMap";
import { QuickOrder } from "@/components/campus/QuickOrder";
import { ImpactCard, WindowHighlights, WindowTimeline } from "@/components/campus/WindowExtras";
import { Button } from "@/components/ui/button";
import { batchView } from "@/lib/campus/engine";
import { pageHead } from "@/lib/campus/head";
import { cartTotals } from "@/lib/campus/ops";
import { DEFAULT_WINDOWS, RESTAURANTS } from "@/lib/campus/seed";
import { useCampus } from "@/lib/campus/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/unlock/$windowId")({
  validateSearch: z.object({ r: z.string().optional() }),
  loader: ({ params }) => {
    const w = DEFAULT_WINDOWS.find((x) => x.id === params.windowId);
    if (!w) throw notFound();
    return { name: w.name };
  },
  head: ({ loaderData }) => pageHead(loaderData ? `${loaderData.name} window` : "Delivery window", "Explore the curated menu for this Campus Unlock window and join the batch."),
  component: WindowPage,
  notFoundComponent: () => <div className="card-surface p-8 text-center">That window doesn't exist. <Link to="/unlock" className="font-bold text-primary">See all windows</Link></div>,
  errorComponent: () => <div className="card-surface p-8 text-center">This window didn't load. <Link to="/unlock" className="font-bold text-primary">Back to windows</Link></div>,
});

function WindowPage() {
  const { windowId } = Route.useParams();
  const { r } = Route.useSearch();
  const navigate = useNavigate({ from: "/unlock/$windowId" });
  const { state, run } = useCampus();
  const v = batchView(state, windowId);
  useEffect(() => {
    if (state.selectedWindowId !== windowId || state.cartWindowId !== windowId)
      run((s) => ({ state: { ...s, selectedWindowId: windowId, cartWindowId: windowId }, ok: true }));
  }, [windowId, state.selectedWindowId, state.cartWindowId, run]);
  if (!v) return null;
  const rests = v.window.restaurantIds.flatMap((id) => RESTAURANTS.find((x) => x.id === id) ?? []);
  const current = rests.find((x) => x.id === r) ?? rests[0];
  const totals = cartTotals(state);
  return (
    <div className="space-y-6">
      <PageHeader eyebrow={<Link to="/unlock">← All windows</Link>} title={`${v.window.name} window`}>
        {v.window.dayLabel} · {v.window.timeLabel} · order by {v.window.cutoffLabel}. Collect at CampusDrop (proposed).
      </PageHeader>
      <div className="grid gap-4 lg:grid-cols-2">
        <BatchTracker windowId={windowId} />
        <DecisionPanel windowId={windowId} />
      </div>
      <QuickOrder windowId={windowId} />
      <WindowTimeline windowId={windowId} />
      {v.window.fulfilmentStage >= 5 && <DeliveryMap windowId={windowId} />}
      <WindowHighlights windowId={windowId} />
      <ImpactCard windowId={windowId} />
      <section id="menu" className="scroll-mt-20">
        <div className="mb-3 flex flex-wrap items-center gap-2"><h2 className="text-xl font-extrabold">Curated menu for this window</h2><DemoTag>Fictional merchants</DemoTag></div>
        <div className="mb-4 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Restaurants">
          {rests.map((x) => (
            <button key={x.id} role="tab" aria-selected={current?.id === x.id} onClick={() => void navigate({ to: ".", search: { r: x.id }, replace: true })}
              className={cn("min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold", current?.id === x.id ? "border-primary bg-primary text-primary-foreground" : "bg-card")}>{x.name.replace(" (demo)", "")}</button>
          ))}
        </div>
        {current && <div className="space-y-4"><RestaurantHeader r={current} /><MenuBrowser r={current} /></div>}
      </section>
      {totals.count > 0 && (
        <div className="sticky bottom-[8.5rem] z-30 lg:bottom-4">
          <Button asChild className="min-h-14 w-full justify-between rounded-2xl px-5 text-base shadow-lg">
            <Link to="/cart"><span>{totals.count} item{totals.count > 1 ? "s" : ""} · {rupee(totals.subtotal)}</span><span>View cart →</span></Link>
          </Button>
        </div>
      )}
    </div>
  );
}
