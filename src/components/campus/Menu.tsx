import { Minus, Plus, Search, Star } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import * as ops from "@/lib/campus/ops";
import { useCampus } from "@/lib/campus/store";
import type { Restaurant } from "@/lib/campus/types";
import { cn } from "@/lib/utils";
import { DemoTag, FoodImg, VegMark, rupee, useLabels } from "./bits";

export function QtyControl({ itemId }: { itemId: string }) {
  const { state, run } = useCampus();
  const qty = state.cart.find((l) => l.itemId === itemId)?.qty ?? 0;
  if (qty === 0)
    return (
      <Button size="sm" variant="outline" className="min-h-10 min-w-20 border-primary font-bold text-primary" onClick={() => {
        const other = state.cart.some((l) => l.restaurantId !== itemId && !l.itemId.startsWith(itemId.slice(0, 2)));
        run((s) => ops.addToCart(s, itemId), other ? "Cart replaced: one restaurant per order." : undefined);
      }} aria-label="Add to cart">ADD</Button>
    );
  return (
    <div className="flex min-h-10 items-center rounded-md border border-primary text-primary">
      <button className="grid size-10 place-items-center" aria-label="Decrease quantity" onClick={() => run((s) => ops.setQty(s, itemId, qty - 1))}><Minus className="size-4" /></button>
      <span className="w-6 text-center font-bold tabular-nums" aria-live="polite">{qty}</span>
      <button className="grid size-10 place-items-center" aria-label="Increase quantity" onClick={() => run((s) => ops.setQty(s, itemId, qty + 1))}><Plus className="size-4" /></button>
    </div>
  );
}

export function RestaurantHeader({ r }: { r: Restaurant }) {
  const labels = useLabels();
  return (
    <div className="card-surface overflow-hidden sm:flex">
      <FoodImg src={r.image} alt={`${r.name} dishes`} className="aspect-[16/9] w-full object-cover sm:aspect-auto sm:w-56" width={448} height={336} />
      <div className="min-w-0 p-4">
        <h2 className="text-xl font-extrabold">{r.name}</h2>
        <p className="text-sm text-muted-foreground">{r.cuisine}</p>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
          <span className="inline-flex items-center gap-1 rounded-md bg-success px-1.5 py-0.5 text-xs font-bold text-primary-foreground"><Star className="size-3 fill-current" />{r.rating}</span>
          <DemoTag>Demo rating · fictional merchant</DemoTag>
        </div>
        {labels && <p className="mt-2 text-xs text-muted-foreground">No merchant has agreed to participate. Prices are illustrative.</p>}
      </div>
    </div>
  );
}

export function MenuBrowser({ r }: { r: Restaurant }) {
  const labels = useLabels();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const [vegOnly, setVegOnly] = useState(false);
  const cats = useMemo(() => ["All", ...new Set(r.menu.map((m) => m.category))], [r]);
  const items = r.menu.filter((m) => (cat === "All" || m.category === cat) && (!vegOnly || m.veg) && m.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${r.name.replace(" (demo)", "")} menu`} className="min-h-11 pl-9" aria-label="Search menu" />
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Menu categories">
        {cats.map((c) => (
          <button key={c} role="tab" aria-selected={cat === c} onClick={() => setCat(c)} className={cn("min-h-10 shrink-0 rounded-full border px-4 text-sm font-semibold", cat === c ? "border-primary bg-primary text-primary-foreground" : "bg-card")}>{c}</button>
        ))}
        <button aria-pressed={vegOnly} onClick={() => setVegOnly(!vegOnly)} className={cn("flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold", vegOnly ? "border-veg bg-success-soft text-success" : "bg-card")}><VegMark veg />Veg only</button>
      </div>
      <ul className="divide-y rounded-2xl border bg-card">
        {items.length === 0 && <li className="p-6 text-center text-sm text-muted-foreground">No items match. Clear the search or filters.</li>}
        {items.map((m) => (
          <li key={m.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2"><VegMark veg={m.veg} /><span className="font-bold">{m.name}</span></div>
              <div className="mt-0.5 text-sm font-semibold">{rupee(m.price)} {labels && <span className="text-xs font-normal text-muted-foreground">illustrative</span>}</div>
              <p className="mt-0.5 text-xs text-muted-foreground">{m.description}</p>
            </div>
            <QtyControl itemId={m.id} />
          </li>
        ))}
      </ul>
    </div>
  );
}
