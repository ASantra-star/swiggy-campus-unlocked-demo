import { Link, useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";
import {
  Brain, ChefHat, Home, MessageCircle, Lightbulb, LayoutGrid, MapPin, Package, Receipt, ShoppingBag, ShoppingCart, SlidersHorizontal, Sparkles, User, UtensilsCrossed, Unlock, Wine,
} from "lucide-react";
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cartTotals } from "@/lib/campus/ops";
import { useCampus } from "@/lib/campus/store";
import { JourneyBar } from "./JourneyBar";
import { cn } from "@/lib/utils";
import { BatchTracker } from "./BatchTracker";

type To = "/" | "/kitchen" | "/assistant" | "/food" | "/instamart" | "/dineout" | "/unlock" | "/messmate" | "/cravesignal" | "/intelligence" | "/campusdrop" | "/orders" | "/account" | "/ops" | "/cart";
export const NAV: { to: To; label: string; icon: typeof Home; group: "swiggy" | "campus" | "me" }[] = [
  { to: "/", label: "Home", icon: Home, group: "swiggy" },
  { to: "/food", label: "Food", icon: UtensilsCrossed, group: "swiggy" },
  { to: "/instamart", label: "Instamart", icon: ShoppingBag, group: "swiggy" },
  { to: "/dineout", label: "Dineout", icon: Wine, group: "swiggy" },
  { to: "/assistant", label: "Ask Swiggy", icon: MessageCircle, group: "swiggy" },
  { to: "/unlock", label: "Campus Unlock", icon: Unlock, group: "campus" },
  { to: "/messmate", label: "MessMate", icon: Brain, group: "campus" },
  { to: "/cravesignal", label: "CraveSignal", icon: Lightbulb, group: "campus" },
  { to: "/intelligence", label: "Campus Intelligence", icon: Sparkles, group: "campus" },
  { to: "/kitchen", label: "Kitchen board", icon: ChefHat, group: "campus" },
  { to: "/campusdrop", label: "CampusDrop", icon: Package, group: "campus" },
  { to: "/orders", label: "Orders", icon: Receipt, group: "me" },
  { to: "/account", label: "Account", icon: User, group: "me" },
];

function Logo() {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2" aria-label="Swiggy Campus Unlock home">
      <img src="/swiggy-icon.png" alt="Swiggy" className="size-9 rounded-lg mix-blend-multiply sm:hidden" />
      <img src="/swiggy-logo.png" alt="Swiggy" className="hidden h-9 w-auto mix-blend-multiply sm:block" />
      <span className="hidden h-6 w-px bg-border sm:block" aria-hidden />
      <span className="hidden text-xs font-bold leading-tight sm:block">Campus<br />Unlock</span>
    </Link>
  );
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const groups = [["swiggy", "Swiggy ecosystem"], ["campus", "Campus Unlock (proposed)"], ["me", "You"]] as const;
  return (
    <nav aria-label="Main" className="space-y-5">
      {groups.map(([g, title]) => (
        <div key={g}>
          <div className="mb-1 px-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{title}</div>
          {NAV.filter((n) => n.group === g).map((n) => (
            <Link key={n.to} to={n.to} onClick={onNavigate} activeOptions={{ exact: n.to === "/" }}
              className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-foreground/80 hover:bg-accent [&.active]:bg-accent [&.active]:text-accent-foreground">
              <n.icon className="size-4.5 shrink-0" aria-hidden />{n.label}
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { state } = useCampus();
  const cart = cartTotals(state);
  const count = cart.count;
  const path = useRouterState({ select: (s) => s.location.pathname });
  const showFloatTracker = !path.startsWith("/unlock") && !path.startsWith("/ops") && path !== "/";
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-2 px-3 sm:gap-3 sm:px-5">
          <Logo />
          <div className="flex min-w-0 items-center gap-1 rounded-full bg-muted px-3 py-1.5 text-xs font-semibold" title="Campus">
            <MapPin className="size-3.5 shrink-0 text-primary" aria-hidden />
            <span className="truncate">XLRI Delhi-NCR</span>
          </div>
          {state.showLabels && <span className="hidden rounded-full bg-foreground px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-background md:inline">Demo mode</span>}
          <div className="ml-auto flex items-center gap-1.5">
            <Link to="/ops" className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-primary/40 px-3 text-xs font-bold text-accent-foreground hover:bg-accent">
              <SlidersHorizontal className="size-4" aria-hidden /><span className="hidden lg:inline">Operations</span><span className="sr-only lg:hidden">Operations</span>
            </Link>
            <Link to="/cart" className="relative grid size-10 place-items-center rounded-full bg-primary text-primary-foreground" aria-label={`Cart, ${count} items`}>
              <ShoppingCart className="size-5" aria-hidden />
              {count > 0 && <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-foreground px-1 text-[11px] font-bold text-background">{count}</span>}
            </Link>
          </div>
        </div>
      </header>
      <div className="mx-auto flex max-w-[1440px]">
        <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-60 shrink-0 overflow-y-auto border-r px-3 py-5 lg:block">
          <NavList />
          <div className="mt-6"><BatchTracker compact /></div>
        </aside>
        <main className="min-w-0 flex-1 px-3 pb-36 pt-5 sm:px-6 lg:pb-12">
          <div className="mx-auto max-w-6xl"><JourneyBar />{children}</div>
        </main>
      </div>
      {showFloatTracker && (
        <div className="fixed inset-x-3 bottom-[4.75rem] z-30 sm:left-auto sm:w-80 lg:hidden"><BatchTracker compact className="shadow-lg" /></div>
      )}
      {count > 0 && path !== "/cart" && (
        <Link to="/cart" className="fixed inset-x-3 bottom-20 z-40 mx-auto flex max-w-xl items-center justify-between rounded-xl bg-[#1b6b3a] px-5 py-3.5 text-white shadow-xl lg:bottom-6" aria-label={`View cart, ${count} items, ${cart.total} rupees`}>
          <span className="flex items-center gap-3 text-sm font-bold"><ShoppingCart className="size-5" aria-hidden />{count} item{count === 1 ? "" : "s"}<span className="h-4 w-px bg-white/40" aria-hidden />₹{cart.total}</span>
          <span className="flex items-center gap-1.5 text-sm font-extrabold">View cart →</span>
        </Link>
      )}
      <MobileNav />
    </div>
  );
}

function MobileNav() {
  const items = NAV.filter((n) => ["/", "/food", "/unlock", "/orders"].includes(n.to));
  return (
    <nav aria-label="Bottom" className="fixed inset-x-0 bottom-0 z-40 border-t bg-card pb-[env(safe-area-inset-bottom)] lg:hidden">
      <div className="mx-auto grid max-w-lg grid-cols-5">
        {items.map((n) => (
          <Link key={n.to} to={n.to} activeOptions={{ exact: n.to === "/" }} className="flex min-h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-muted-foreground [&.active]:text-primary">
            <n.icon className="size-5" aria-hidden />
            <span className="max-w-full truncate px-1">{n.label === "Campus Unlock" ? "Unlock" : n.label}</span>
          </Link>
        ))}
        <MoreSheet />
      </div>
    </nav>
  );
}

function MoreSheet() {
  return (
    <Sheet>
      <SheetTrigger className={cn("flex min-h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-muted-foreground")}>
        <LayoutGrid className="size-5" aria-hidden />More
      </SheetTrigger>
      <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto rounded-t-3xl">
        <SheetHeader><SheetTitle>All sections</SheetTitle></SheetHeader>
        <MoreList />
      </SheetContent>
    </Sheet>
  );
}

function MoreList() {
  return (
    <div className="px-4 pb-6">
      <NavListClosable />
    </div>
  );
}

function NavListClosable() {
  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
      {[...NAV, { to: "/ops" as const, label: "Operations console", icon: SlidersHorizontal, group: "me" as const }].map((n) => (
        <SheetClose asChild key={n.to}>
          <Link to={n.to} className="flex min-h-20 flex-col items-center justify-center gap-1 rounded-2xl bg-muted p-2 text-center text-xs font-semibold">
            <n.icon className="size-5 text-primary" aria-hidden />{n.label}
          </Link>
        </SheetClose>
      ))}
    </div>
  );
}
export { NavList };
