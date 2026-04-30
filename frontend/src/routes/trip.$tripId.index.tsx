import { createFileRoute, useParams, Link, useNavigate } from "@tanstack/react-router";
import { useStore, computeBalances, settleUp, formatINR } from "@/lib/store";
import { useState } from "react";
import { Avatar } from "@/components/Avatar";
import { ArrowRight, Receipt, MapPin, Route as RouteIcon, Edit2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/trip/$tripId/")({
  component: Overview,
});

function Overview() {
  const { tripId } = useParams({ from: "/trip/$tripId/" });
  const { db, updateTrip, deleteTrip } = useStore();
  const nav = useNavigate();
  const trip = db.trips.find((t) => t.id === tripId)!;
  const isCaptain = trip.members.find(m => m.userId === db.user?.id)?.role === "captain";
  const exp = db.expenses.filter((e) => e.tripId === tripId).sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  const balances = computeBalances(exp);
  const settlements = settleUp(balances);
  const nameOf = (uid: string) => trip.members.find((m) => m.userId === uid)?.name || "Someone";
  const colorOf = (uid: string) => trip.members.find((m) => m.userId === uid)?.avatarColor || "oklch(0.7 0.1 200)";

  const [editOpen, setEditOpen] = useState(false);
  const [routeText, setRouteText] = useState("");

  const handleEdit = () => {
    setRouteText(trip.route?.map(r => `${r.place} | ${r.date || ""}`).join("\n") || "");
    setEditOpen(true);
  };

  const saveRoute = () => {
    const parsed = routeText.split("\n").filter(Boolean).map((line, id) => {
      const [place, date] = line.split("|").map(s => s.trim());
      return { id: String(id), place, date };
    });
    updateTrip(tripId, { route: parsed });
    setEditOpen(false);
  };

  const handleDeleteTrip = async () => {
    if (!confirm("Are you sure you want to delete this trip? This action cannot be undone.")) return;
    await deleteTrip(tripId);
    nav({ to: "/dashboard" });
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {/* Route / itinerary */}
      {trip.route && trip.route.length > 0 && (
        <section className="rounded-2xl border border-border/60 bg-card p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <RouteIcon className="h-4 w-4 text-primary" />
              <h2 className="font-display text-lg font-bold">Route</h2>
              <span className="text-xs text-muted-foreground">· {trip.route.length} stops</span>
            </div>
            {isCaptain && (
              <Button size="sm" variant="ghost" onClick={handleEdit} className="h-8 gap-1 text-xs">
                <Edit2 className="h-3.5 w-3.5" /> Edit
              </Button>
            )}
          </div>
          <ol className="relative mt-4 space-y-3 border-l border-dashed border-border pl-5">
            {trip.route.map((s, i) => (
              <li key={s.id} className="relative">
                <span className="absolute -left-[26px] flex h-5 w-5 items-center justify-center rounded-full bg-sunset text-[10px] font-bold text-primary-foreground shadow-glow">
                  {i + 1}
                </span>
                <div className="flex items-baseline justify-between gap-3">
                  <div className="font-medium">{s.place}</div>
                  {s.date && <div className="text-xs text-muted-foreground">{s.date}</div>}
                </div>
                {s.notes && <div className="text-xs text-muted-foreground">{s.notes}</div>}
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Settlements */}
      <section className="rounded-2xl border border-border/60 bg-card p-5">
        <h2 className="font-display text-lg font-bold">Who pays whom</h2>
        <p className="text-xs text-muted-foreground">Simplified settlements — fewest transactions.</p>
        {settlements.length === 0 ? (
          <div className="mt-6 rounded-xl bg-success/10 p-4 text-center text-sm font-medium text-success">
            All settled up ✨
          </div>
        ) : (
          <ul className="mt-4 space-y-2">
            {settlements.map((s, i) => (
              <li key={i} className="flex items-center justify-between rounded-xl bg-secondary/50 px-3 py-2.5">
                <div className="flex items-center gap-2">
                  <Avatar name={nameOf(s.from)} color={colorOf(s.from)} size="sm" />
                  <span className="text-sm font-medium">{nameOf(s.from)}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                  <Avatar name={nameOf(s.to)} color={colorOf(s.to)} size="sm" />
                  <span className="text-sm font-medium">{nameOf(s.to)}</span>
                </div>
                <span className="font-display font-bold text-primary">{formatINR(s.amount)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Recent activity */}
      <section className="rounded-2xl border border-border/60 bg-card p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">Recent activity</h2>
          <Link to="/trip/$tripId/expenses" params={{ tripId }} className="text-xs font-semibold text-primary hover:underline">View all</Link>
        </div>
        {exp.length === 0 ? (
          <div className="mt-6 flex flex-col items-center gap-2 py-8 text-center">
            <Receipt className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">No expenses yet</p>
          </div>
        ) : (
          <ul className="mt-4 space-y-2">
            {exp.slice(0, 5).map((e) => (
              <li key={e.id} className="flex items-center justify-between rounded-xl px-3 py-2.5 hover:bg-secondary/50">
                <div className="flex items-center gap-3">
                  <Avatar name={nameOf(e.paidBy)} color={colorOf(e.paidBy)} size="sm" />
                  <div>
                    <div className="text-sm font-semibold">{e.description}</div>
                    <div className="text-xs text-muted-foreground">{nameOf(e.paidBy)} paid · {e.splitBetween.length} ways</div>
                  </div>
                </div>
                <span className="font-display font-bold">{formatINR(e.amount)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Route & Dates</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-xs text-muted-foreground">Enter one stop per line. Format: <code>Place | Date</code></p>
            <textarea 
              value={routeText} 
              onChange={e => setRouteText(e.target.value)} 
              className="w-full h-32 p-3 bg-background border rounded-md font-mono text-sm"
              placeholder="Mumbai | 2026-05-01&#10;Pune | 2026-05-02"
            />
            <Button onClick={saveRoute} className="w-full">Save Route</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Danger Zone */}
      {isCaptain && (
        <section className="rounded-2xl border border-destructive/60 bg-destructive/10 p-5 lg:col-span-2">
          <h2 className="font-display text-lg font-bold text-destructive">Danger Zone</h2>
          <p className="text-xs text-muted-foreground mt-1 mb-4">Deleting this trip will remove all expenses, checklists, and members. This action cannot be undone.</p>
          <Button variant="destructive" onClick={handleDeleteTrip}>Delete Trip</Button>
        </section>
      )}
    </div>
  );
}
