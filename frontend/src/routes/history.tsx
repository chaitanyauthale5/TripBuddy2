import { createFileRoute, Link } from "@tanstack/react-router";
import { useStore, formatINR } from "@/lib/store";
import { RequireAuth } from "@/components/RequireAuth";
import { AppHeader } from "@/components/AppHeader";
import { AvatarStack } from "@/components/Avatar";
import { Button } from "@/components/ui/button";
import { Archive, ArrowRight, MapPin } from "lucide-react";

export const Route = createFileRoute("/history")({
  head: () => ({ meta: [{ title: "Trip history · Tripkash" }, { name: "description", content: "Past trips and totals." }] }),
  component: () => (<RequireAuth><History /></RequireAuth>),
});

function History() {
  const { db, archiveTrip } = useStore();
  const trips = db.trips;
  const totalSpent = db.expenses.reduce((a, b) => a + b.amount, 0);

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main className="mx-auto max-w-4xl px-4 py-8">
        <h1 className="font-display text-3xl font-bold sm:text-4xl">Trip history</h1>
        <p className="mt-1 text-muted-foreground">Everything your crew has done together.</p>

        <div className="mt-6 rounded-2xl bg-sunset p-6 text-primary-foreground shadow-glow">
          <div className="text-xs uppercase tracking-wider opacity-80">Lifetime spent</div>
          <div className="mt-1 font-display text-4xl font-bold">{formatINR(totalSpent)}</div>
          <div className="text-sm opacity-85">across {trips.length} trip{trips.length !== 1 && "s"}</div>
        </div>

        <div className="mt-8 space-y-3">
          {trips.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card/50 p-10 text-center text-sm text-muted-foreground">
              No trips yet.
            </div>
          ) : trips.map((t) => {
            const total = db.expenses.filter((e) => e.tripId === t.id).reduce((a, b) => a + b.amount, 0);
            return (
              <div key={t.id} className="flex items-center gap-4 rounded-2xl border border-border/60 bg-card p-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-mesh">
                  <MapPin className="h-5 w-5 text-foreground" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-lg font-bold">{t.name}</span>
                  </div>
                  <div className="text-xs text-muted-foreground">{t.destination} · {t.members.length} people · {formatINR(total)}</div>
                </div>
                <AvatarStack members={t.members} max={3} />
                <Link to="/trip/$tripId" params={{ tripId: t.id }}>
                  <Button size="sm" variant="ghost" className="gap-1">Open <ArrowRight className="h-3.5 w-3.5" /></Button>
                </Link>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
