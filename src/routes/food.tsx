import { createFileRoute, Link } from "@tanstack/react-router";
import { Search, Star } from "lucide-react";
import { z } from "zod";
import { DemoTag, FoodImg, PageHeader, REMOTE_PHOTOS, VegMark, rupee } from "@/components/campus/bits";
import { Input } from "@/components/ui/input";
import { pageHead } from "@/lib/campus/head";
import { CATEGORIES, RESTAURANTS } from "@/lib/campus/seed";
import { useCampus } from "@/lib/campus/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/food")({
  validateSearch: z.object({ q: z.string().optional(), cat: z.string().optional() }),
  head: () => pageHead("Food", "Browse curated menus available through Campus Unlock delivery windows."),
  component: Food,
});

function Food() {
  const { q, cat } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { state } = useCampus();
  const term = (q ?? "").toLowerCase();
  const list = RESTAURANTS.filter((r) => (!cat || r.primaryCategory === cat || r.menu.some((m) => m.tags.includes(cat as never))) && (!term || r.name.toLowerCase().includes(term) || r.cuisine.toLowerCase().includes(term) || r.menu.some((m) => m.name.toLowerCase().includes(term))));
  const dishHits = term ? RESTAURANTS.flatMap((r) => r.menu.filter((m) => m.name.toLowerCase().includes(term)).map((m) => ({ r, m }))) : [];
  const windowFor = (rid: string) => state.windows.find((w) => w.opened && w.restaurantIds.includes(rid)) ?? state.windows.find((w) => w.restaurantIds.includes(rid));
  return (
    <div>
      <PageHeader eyebrow="Food" title="Curated campus menus">At XLRI, food delivery arrives through scheduled Campus Unlock windows. Menus are curated for each delivery window.</PageHeader>
      <div className="relative mb-3">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input value={q ?? ""} onChange={(e) => void navigate({ to: ".", search: (p) => ({ ...p, q: e.target.value || undefined }), replace: true })} placeholder="Search restaurants or dishes" className="min-h-11 pl-9" aria-label="Search restaurants or dishes" />
      </div>
      <div className="mb-5 flex gap-2 overflow-x-auto pb-1">
        {["All", ...CATEGORIES].map((c) => {
          const active = (c === "All" && !cat) || c === cat;
          return <button key={c} aria-pressed={active} onClick={() => void navigate({ to: ".", search: (p) => ({ ...p, cat: c === "All" ? undefined : c }) })} className={cn("min-h-10 shrink-0 rounded-full border px-4 text-sm font-semibold", active ? "border-primary bg-primary text-primary-foreground" : "bg-card")}>{c}</button>;
        })}
      </div>
      {dishHits.length > 0 && (
        <div className="mb-5 card-surface p-4">
          <h2 className="mb-2 font-bold">Matching dishes</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {dishHits.slice(0, 8).map(({ r, m }) => {
              const w = windowFor(r.id);
              return (
                <li key={m.id}>
                  <Link to="/unlock/$windowId" params={{ windowId: w?.id ?? "evening" }} search={{ r: r.id }} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-xl bg-muted p-3 text-sm">
                    <VegMark veg={m.veg} /><span className="truncate">{m.name} · <span className="text-muted-foreground">{r.name.replace(" (demo)", "")}</span></span><b>{rupee(m.price)}</b>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {list.length === 0 ? <p className="card-surface p-8 text-center text-muted-foreground">Nothing matches. Try another search or category.</p> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((r) => {
            const w = windowFor(r.id);
            return (
              <Link key={r.id} to="/unlock/$windowId" params={{ windowId: w?.id ?? "evening" }} search={{ r: r.id }} className="card-surface overflow-hidden hover:border-primary">
                <FoodImg src={r.image} alt={`${r.name} food`} className="aspect-[4/3] w-full object-cover" width={600} height={450} />
                <div className="p-4">
                  <div className="font-extrabold">{r.name}</div>
                  <div className="text-sm text-muted-foreground">{r.cuisine}</div>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs"><span className="inline-flex items-center gap-1 rounded bg-success px-1.5 py-0.5 font-bold text-primary-foreground"><Star className="size-3 fill-current" />{r.rating}</span><DemoTag>Demo</DemoTag><span className="text-muted-foreground">Windows: {state.windows.filter((x) => x.restaurantIds.includes(r.id)).map((x) => x.name).join(", ")}</span></div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
      <p className="text-[11px] text-muted-foreground">Food photos from Wikimedia Commons under Creative Commons licences:{" "}
        {Object.values(REMOTE_PHOTOS).map((p, k) => <span key={p.page}>{k > 0 && ", "}<a href={p.page} target="_blank" rel="noreferrer" className="underline">{p.label}</a></span>)}.</p>
    </div>
  );
}
