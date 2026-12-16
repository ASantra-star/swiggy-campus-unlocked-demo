import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Brain, Lightbulb, MapPin, Package, Search, ShieldCheck, Sparkles, Users } from "lucide-react";
import { useState } from "react";
import { BatchTracker } from "@/components/campus/BatchTracker";
import { DemoTag, Explainer, FoodImg, Pill, StatusBadge, rupee } from "@/components/campus/bits";
import { QuickOrder } from "@/components/campus/QuickOrder";
import { ReorderStrip } from "@/components/campus/ReorderStrip";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { batchView, countBy, filterHistory, recommend } from "@/lib/campus/engine";
import { pageHead } from "@/lib/campus/head";
import { DP_LABEL, RESTAURANTS, SEED_HISTORY } from "@/lib/campus/seed";
import { useCampus } from "@/lib/campus/store";

export const Route = createFileRoute("/")({
  head: () => pageHead("Home", "Swiggy Campus Unlock for XLRI Delhi-NCR: scheduled windows that unlock when enough confirmed orders arrive."),
  component: Home,
});

function Home() {
  const { state } = useCampus();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const rows = [...SEED_HISTORY, ...state.historyAdded];
  const rec = recommend(filterHistory(rows, { weekday: "all", daypart: "all", weeks: 4, category: "all" }), DP_LABEL)[0];
  const topCats = [...countBy(rows, (r) => r.category)].sort((a, b) => b[1] - a[1]).slice(0, 6);
  const recent = [...state.orders].filter((o) => !o.simulated).reverse().slice(0, 3);
  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-2 text-[11px] font-black uppercase tracking-[0.18em] text-primary">Good food takes a little teamwork</div>
          <h1 className="text-4xl font-black leading-none tracking-tight sm:text-5xl">Campus Unlock<span className="text-primary">.</span></h1>
          <p className="mt-2 text-base text-muted-foreground">Restaurant food, unlocked for <b className="text-foreground">XLRI</b>.</p>
        </div>
        <Link to="/unlock" className="flex min-h-11 items-center gap-2 rounded-xl border bg-card px-4 text-sm font-semibold hover:border-primary"><MapPin className="size-4 text-primary" aria-hidden />XLRI Delhi-NCR Campus<ArrowRight className="size-4 text-primary" aria-hidden /></Link>
      </header>

      <section className="relative overflow-hidden rounded-[28px] bg-[#f8eee2]" aria-label="Campus Unlock">
        <div className="grid min-h-[22rem] gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
          <div className="relative z-10 flex flex-col justify-center p-6 sm:p-10">
            <span className="mb-4 inline-flex w-fit items-center gap-2 rounded-lg bg-card px-3 py-1.5 text-[11px] font-black uppercase tracking-wider text-primary shadow-sm"><span className="size-1.5 rounded-full bg-primary" />Your campus, on the menu</span>
            <h2 className="text-4xl font-black leading-[1.05] tracking-tight sm:text-5xl">Your favourites.<br />One campus.<br /><span className="text-primary">Better together.</span></h2>
            <p className="mt-4 max-w-md text-base text-foreground/80">Order for a shared delivery window.<br />When enough students order, we unlock the run.</p>
            <Link to="/intelligence" className="mt-5 inline-flex w-fit items-center gap-1.5 text-sm font-bold text-primary">How Campus Unlock works <ArrowRight className="size-4" aria-hidden /></Link>
          </div>
          <div className="relative min-h-[16rem] lg:min-h-0">
            <div className="absolute inset-0 grid grid-cols-5 grid-rows-2 gap-3 p-3 lg:p-0 lg:pl-0">
              <FoodImg src="/img/biryani.jpg" alt="Biryani" className="col-span-3 row-span-2 size-full rounded-3xl object-cover lg:rounded-l-[48px] lg:rounded-r-none" />
              <FoodImg src="/img/pizza.jpg" alt="Pizza" className="col-span-2 size-full rounded-3xl object-cover lg:rounded-r-none lg:rounded-bl-none" />
              <FoodImg src="/img/snacks.jpg" alt="Samosa" className="col-span-2 size-full rounded-3xl object-cover lg:rounded-r-none lg:rounded-tl-none" />
            </div>
            <div className="absolute bottom-4 right-4 flex items-center gap-2 rounded-xl bg-card px-3.5 py-2 text-sm font-bold shadow-lg"><Users className="size-4 text-primary" aria-hidden />Shared window. Individual orders.</div>
          </div>
        </div>
      </section>

      <ul className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2 border-b pb-6 text-sm text-muted-foreground">
        <li className="flex items-center gap-2"><MapPin className="size-4 text-primary" aria-hidden />Scheduled campus delivery</li>
        <li className="flex items-center gap-2"><Package className="size-4 text-primary" aria-hidden />Staffed CampusDrop collection</li>
        <li className="flex items-center gap-2"><ShieldCheck className="size-4 text-primary" aria-hidden />Pay on collection</li>
      </ul>

      <form className="relative mx-auto max-w-2xl" onSubmit={(e) => { e.preventDefault(); void navigate({ to: "/food", search: { q: q.trim() || undefined } }); }}>
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search biryani, momos, pizza…" aria-label="Search food" className="min-h-12 rounded-2xl bg-card pl-11" />
      </form>

      <section aria-label="Recommended window" className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:items-start">
        <div>
          <div className="mb-2 flex items-center gap-2 text-[11px] font-black uppercase tracking-wider text-primary"><Sparkles className="size-4" aria-hidden />Recommended window</div>
          <BatchTracker />
        </div>
        <QuickOrder windowId={state.selectedWindowId} />
      </section>
      <ReorderStrip />

      <section aria-label="Delivery windows">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-extrabold">Today's delivery windows</h2><DemoTag>Demo windows</DemoTag>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {state.windows.map((w) => {
            const v = batchView(state, w.id);
            if (!v) return null;
            return (
              <Link key={w.id} to="/unlock/$windowId" params={{ windowId: w.id }} className="card-surface p-4 hover:border-primary">
                <div className="mb-1 font-bold">{w.name}</div>
                <div className="mb-2 text-xs text-muted-foreground">{w.timeLabel}</div>
                <div className="mb-2 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary" style={{ width: `${v.progress}%` }} /></div>
                <div className="flex flex-wrap items-center justify-between gap-1 text-xs"><b className="tabular-nums">{v.count}/{v.target ?? "—"}</b><StatusBadge status={v.status} /></div>
              </Link>
            );
          })}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card-surface p-5">
          <div className="mb-2 flex flex-wrap items-center gap-2"><Brain className="size-5 text-primary" aria-hidden /><h2 className="text-lg font-extrabold">MessMate insight</h2><DemoTag /></div>
          {rec && <><p className="font-bold">{rec.title}</p><p className="mt-1 text-sm text-muted-foreground">{rec.evidence}</p></>}
          <Explainer>Descriptive pattern from past campus orders — not a forecast and not an order.</Explainer>
          <Button asChild variant="link" className="px-0"><Link to="/messmate">Explore MessMate →</Link></Button>
        </section>
        <section className="card-surface p-5">
          <div className="mb-2 flex flex-wrap items-center gap-2"><Lightbulb className="size-5 text-primary" aria-hidden /><h2 className="text-lg font-extrabold">What are you craving?</h2></div>
          <p className="text-sm text-muted-foreground">Tell us what you'd like delivered. It shapes menus and merchant outreach. It's voluntary, aggregate-only, and never counts as an order.</p>
          <Button asChild className="mt-3 min-h-11"><Link to="/cravesignal">Share a CraveSignal</Link></Button>
        </section>
      </div>

      <section aria-label="Suggested categories">
        <h2 className="mb-3 text-xl font-extrabold">Popular on campus <span className="text-sm font-medium text-muted-foreground">(recent orders)</span></h2>
        <div className="flex flex-wrap gap-2">
          {topCats.map(([c, n]) => (
            <Link key={c} to="/food" search={{ cat: c }} className="min-h-11 rounded-full border bg-card px-4 py-2.5 text-sm font-semibold hover:border-primary">{c} <span className="text-muted-foreground">· {n}</span></Link>
          ))}
                  </div>
      </section>

      <section aria-label="Offers and ecosystem" className="grid gap-3 md:grid-cols-3">
        <div className="card-surface p-4"><Pill tone="warn">Swiggy One · existing</Pill><p className="mt-2 text-sm">Members could get the delivery fee waived on Campus Unlock orders (proposal).</p></div>
        <div className="card-surface p-4"><Pill tone="info">Group ordering · existing</Pill><p className="mt-2 text-sm">Share a window with your hostel wing. Shares never count as orders.</p></div>
        <div className="card-surface p-4"><Pill tone="success">Offer</Pill><p className="mt-2 text-sm">First Campus Unlock order: ₹25 off.</p></div>
      </section>

      <section aria-label="Recent orders">
        <div className="mb-3 flex items-center justify-between"><h2 className="text-xl font-extrabold">Your recent orders</h2><Link to="/orders" className="text-sm font-bold text-primary">All orders →</Link></div>
        {recent.length === 0 ? (
          <div className="card-surface p-6 text-center text-sm text-muted-foreground">No orders yet. <Link to="/unlock" className="font-bold text-primary">Pick a window</Link> to place one.</div>
        ) : (
          <div className="grid gap-3 md:grid-cols-3">
            {recent.map((o) => (
              <Link key={o.id} to="/orders/$orderId" params={{ orderId: o.id }} className="card-surface p-4 hover:border-primary">
                <div className="text-xs text-muted-foreground">{o.id}</div>
                <div className="font-bold">{RESTAURANTS.find((r) => r.id === o.restaurantId)?.name}</div>
                <div className="text-sm">{rupee(o.total)} · <span className="capitalize">{o.collected ? "collected" : o.status}</span></div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
