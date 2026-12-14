import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { DemoTag, PageHeader, rupee } from "@/components/campus/bits";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/campus/head";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/instamart")({
  head: () => pageHead("Instamart", "Swiggy Instamart shown as an existing ecosystem service; campus availability is not claimed."),
  component: Instamart,
});

const ITEMS = [
  { n: "Instant noodles (4-pack)", c: "Snacks", p: 60 }, { n: "Notebook A4 (200 pg)", c: "Stationery", p: 120 }, { n: "Fresh milk 1L", c: "Dairy", p: 68 },
  { n: "Bananas (6)", c: "Fruits", p: 50 }, { n: "Toothpaste", c: "Essentials", p: 95 }, { n: "Chips family pack", c: "Snacks", p: 50 },
  { n: "Highlighters (5)", c: "Stationery", p: 150 }, { n: "Curd 400g", c: "Dairy", p: 45 },
];

function Instamart() {
  const [cat, setCat] = useState("All");
  const [list, setList] = useState<string[]>([]);
  const cats = ["All", ...new Set(ITEMS.map((i) => i.c))];
  return (
    <div>
      <PageHeader eyebrow="Existing Swiggy service" title="Instamart" actions={<DemoTag>Illustrative catalogue</DemoTag>}>Instamart is an existing Swiggy service. Its availability at XLRI Delhi-NCR is <b>not verified</b>; this screen is an ecosystem preview. A future Campus Unlock window could include essentials.</PageHeader>
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">{cats.map((c) => <button key={c} aria-pressed={cat === c} onClick={() => setCat(c)} className={cn("min-h-10 shrink-0 rounded-full border px-4 text-sm font-semibold", cat === c ? "border-primary bg-primary text-primary-foreground" : "bg-card")}>{c}</button>)}</div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {ITEMS.filter((i) => cat === "All" || i.c === cat).map((i) => {
          const on = list.includes(i.n);
          return (
            <div key={i.n} className="card-surface flex flex-col p-3">
              <div className="mb-2 grid aspect-square place-items-center rounded-xl bg-primary-soft text-3xl font-black text-primary">{i.n[0]}</div>
              <b className="text-sm">{i.n}</b><span className="text-xs text-muted-foreground">{i.c} · {rupee(i.p)} illustrative</span>
              <Button size="sm" variant={on ? "secondary" : "outline"} className="mt-2 min-h-10" onClick={() => { setList(on ? list.filter((x) => x !== i.n) : [...list, i.n]); toast.message(on ? "Removed from wishlist" : "Added to campus wishlist (demo, not an order)"); }}>{on ? "On wishlist ✓" : "Add to wishlist"}</Button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
