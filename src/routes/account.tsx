import { createFileRoute, Link } from "@tanstack/react-router";
import { Bell, CreditCard, Crown, Receipt, SlidersHorizontal } from "lucide-react";
import { DemoTag, PageHeader, Pill } from "@/components/campus/bits";
import { pageHead } from "@/lib/campus/head";
import { useCampus } from "@/lib/campus/store";

export const Route = createFileRoute("/account")({
  head: () => pageHead("Account", "Demo student account for the Campus Unlock prototype."),
  component: Account,
});

function Account() {
  const { state } = useCampus();
  const mine = state.orders.filter((o) => !o.simulated);
  return (
    <div className="space-y-4">
      <PageHeader title="Account" actions={<DemoTag>Demo profile</DemoTag>}>Demo student · XLRI Delhi-NCR. No real sign-in or personal data.</PageHeader>
      <div className="grid gap-3 sm:grid-cols-2">
        <Link to="/orders" className="card-surface flex items-center gap-3 p-4 hover:border-primary"><Receipt className="size-5 text-primary" /><span><b className="block">Order history</b><span className="text-xs text-muted-foreground">{mine.length} demo orders</span></span></Link>
        <div className="card-surface flex items-center gap-3 p-4"><Crown className="size-5 text-primary" /><span><b className="block">Swiggy One</b><span className="text-xs text-muted-foreground">Existing membership programme — shown for context</span></span></div>
        <div className="card-surface flex items-center gap-3 p-4"><CreditCard className="size-5 text-primary" /><span><b className="block">Payments</b><span className="text-xs text-muted-foreground">Simulated only. No payment methods are stored.</span></span></div>
        <div className="card-surface flex items-center gap-3 p-4"><Bell className="size-5 text-primary" /><span><b className="block">Window notifications</b><span className="flex flex-wrap gap-1 text-xs text-muted-foreground">{state.notifyRequests.length ? state.notifyRequests.map((id) => <Pill key={id}>{state.windows.find((w) => w.id === id)?.name}</Pill>) : "None set"}</span></span></div>
        <Link to="/demo" className="card-surface flex items-center gap-3 p-4 hover:border-primary sm:col-span-2"><SlidersHorizontal className="size-5 text-primary" /><span><b className="block">Demo Controls & Reset Demo</b><span className="text-xs text-muted-foreground">Presentation simulator</span></span></Link>
      </div>
      <p className="text-xs text-muted-foreground">Distinction: Swiggy Food, Instamart, Dineout, Swiggy One and group ordering are existing ecosystem features. Campus Unlock, MessMate, CraveSignal and CampusDrop are proposed. Everything in this app is simulated competition-demo functionality; operations, permissions and costs need validation.</p>
    </div>
  );
}
