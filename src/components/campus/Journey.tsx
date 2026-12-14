import { Link } from "@tanstack/react-router";
import { ArrowRight, Brain, Lightbulb, Package, Unlock } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  { to: "/messmate" as const, label: "MessMate", sub: "WHEN", icon: Brain },
  { to: "/cravesignal" as const, label: "CraveSignal", sub: "WHAT", icon: Lightbulb },
  { to: "/unlock" as const, label: "Campus Unlock", sub: "CONFIRMED DEMAND", icon: Unlock },
  { to: "/campusdrop" as const, label: "CampusDrop", sub: "COLLECTION", icon: Package },
];

export function Journey({ active, className }: { active?: string; className?: string }) {
  return (
    <ol className={cn("grid grid-cols-2 gap-2 md:grid-cols-4", className)} aria-label="Campus Unlock journey">
      {STEPS.map((s, i) => (
        <li key={s.to} className="relative">
          <Link to={s.to} className={cn("card-surface flex min-h-16 items-center gap-3 p-3 hover:border-primary", active === s.to && "border-primary bg-primary-soft")}>
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground"><s.icon className="size-4.5" aria-hidden /></span>
            <span className="min-w-0">
              <span className="block text-[10px] font-black tracking-wider text-primary">{i + 1}. {s.sub}</span>
              <span className="block truncate text-sm font-bold">{s.label}</span>
            </span>
          </Link>
          {i < STEPS.length - 1 && <ArrowRight className="absolute -right-2.5 top-1/2 z-10 hidden size-4 -translate-y-1/2 text-primary md:block" aria-hidden />}
        </li>
      ))}
    </ol>
  );
}
