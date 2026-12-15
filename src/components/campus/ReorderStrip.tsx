import { useNavigate } from "@tanstack/react-router";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { batchView } from "@/lib/campus/engine";
import * as ops from "@/lib/campus/ops";
import { RESTAURANTS } from "@/lib/campus/seed";
import { useCampus } from "@/lib/campus/store";
import { FoodImg, rupee } from "./bits";

/** Your most recent dishes, one tap to order again for the selected window. */
export function ReorderStrip() {
  const { state, run } = useCampus();
  const navigate = useNavigate();
  const v = batchView(state, state.selectedWindowId);
  const seen = new Set<string>();
  const recent = [...state.orders]
    .filter((o) => !o.simulated && o.status === "confirmed")
    .sort((a, b) => b.createdAt - a.createdAt)
    .flatMap((o) => o.items.map((i) => ({ i, o })))
    .filter(({ i }) => (seen.has(i.itemId) ? false : (seen.add(i.itemId), true)))
    .slice(0, 3);
  if (recent.length === 0 || !v) return null;
  return (
    <section aria-label="Order again">
      <h2 className="mb-2 flex items-center gap-2 text-lg font-extrabold"><RotateCcw className="size-5 text-primary" aria-hidden />Order again</h2>
      <ul className="grid gap-3 sm:grid-cols-3">
        {recent.map(({ i, o }) => {
          const r = RESTAURANTS.find((x) => x.id === o.restaurantId);
          const available = v.window.restaurantIds.includes(o.restaurantId);
          return (
            <li key={i.itemId} className="card-surface flex items-center gap-3 p-3">
              {r && <FoodImg src={r.image} alt="" className="size-12 shrink-0 rounded-lg object-cover" />}
              <div className="min-w-0 flex-1 text-sm"><b className="block truncate">{i.name}</b><span className="block truncate text-xs text-muted-foreground">{r?.name} · {rupee(i.price)}</span></div>
              <Button size="sm" variant="outline" className="min-h-10" disabled={!v.canOrder || !available} title={available ? undefined : `Not served in the ${v.window.name} window`} onClick={() => {
                const res = run((s) => ops.quickOrder(s, state.selectedWindowId, i.itemId, 1, Date.now()));
                if (res.ok && res.value) void navigate({ to: "/orders/$orderId", params: { orderId: res.value.id }, search: { placed: true } });
              }}>Again</Button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
