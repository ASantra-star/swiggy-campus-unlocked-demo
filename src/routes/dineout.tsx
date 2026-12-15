import { createFileRoute } from "@tanstack/react-router";
import { DemoTag, PageHeader } from "@/components/campus/bits";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { pageHead } from "@/lib/campus/head";

export const Route = createFileRoute("/dineout")({
  head: () => pageHead("Dineout", "Swiggy Dineout, an existing Swiggy service, at nearby venues."),
  component: Dineout,
});

const VENUES = [
  { n: "Highway Dhaba", c: "North Indian · Family dining", d: "Weekend outings with friends" },
  { n: "Café Terrace", c: "Café · Desserts", d: "Study breaks and birthdays" },
  { n: "Spice Route Grill", c: "Barbecue · Mughlai", d: "Fest celebrations" },
];

function Dineout() {
  return (
    <div>
      <PageHeader eyebrow="Existing Swiggy service" title="Dineout" actions={<DemoTag>Fictional venues</DemoTag>}>Dineout is part of the Swiggy ecosystem. Availability near XLRI Delhi-NCR may vary.</PageHeader>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {VENUES.map((v) => (
          <div key={v.n} className="card-surface p-4">
            <b>{v.n}</b><p className="text-sm text-muted-foreground">{v.c}</p><p className="mt-1 text-xs">Good for: {v.d}</p>
            <Dialog>
              <DialogTrigger asChild><Button variant="outline" className="mt-3 min-h-11 w-full">View details</Button></DialogTrigger>
              <DialogContent className="max-h-[85vh] overflow-y-auto">
                <DialogHeader><DialogTitle>{v.n}</DialogTitle><DialogDescription>{v.c}</DialogDescription></DialogHeader>
                <p className="text-sm">Table booking is available separately in the Swiggy app. Campus Unlock focuses on delivery to campus.</p>
              </DialogContent>
            </Dialog>
          </div>
        ))}
      </div>
    </div>
  );
}
