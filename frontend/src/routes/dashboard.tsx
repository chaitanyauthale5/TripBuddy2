import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useStore, computeBalances, formatINR, tripStatus } from "@/lib/store";
import { RequireAuth } from "@/components/RequireAuth";
import { AppHeader } from "@/components/AppHeader";
import { AvatarStack } from "@/components/Avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Plus, MapPin, Calendar, ArrowRight, UserPlus, TrendingUp, TrendingDown, Route as RouteIcon, X, GripVertical } from "lucide-react";
import { toast } from "sonner";
import type { RouteStop, TripStatus } from "@/lib/types";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard · Tripkash" },
      { name: "description", content: "Your trips, balances, and quick actions." },
    ],
  }),
  component: () => (
    <RequireAuth>
      <Dashboard />
    </RequireAuth>
  ),
});

const STATUS_TABS: { key: TripStatus; label: string; hint: string }[] = [
  { key: "current", label: "Current", hint: "Happening now" },
  { key: "upcoming", label: "Upcoming", hint: "On the horizon" },
  { key: "completed", label: "Completed", hint: "Wrapped & settled" },
];

function Dashboard() {
  const { db, createTrip, joinTrip } = useStore();
  const nav = useNavigate();
  const [openCreate, setOpenCreate] = useState(false);
  const [openJoin, setOpenJoin] = useState(false);
  const [tab, setTab] = useState<TripStatus>("current");

  const trips = db.trips.filter((t) => !t.archived);
  const me = db.user!;

  const grouped = useMemo(() => {
    const g: Record<TripStatus, typeof trips> = { current: [], upcoming: [], completed: [] };
    for (const t of trips) g[tripStatus(t)].push(t);
    return g;
  }, [trips]);

  // Aggregate balances across only active (non-completed) trips
  const { totalToTake, totalToGive } = useMemo(() => {
    let take = 0, give = 0;
    for (const t of trips) {
      if (tripStatus(t) === "completed") continue;
      const tripExp = db.expenses.filter((e) => e.tripId === t.id);
      const bal = computeBalances(tripExp);
      const mine = bal[me.id] || 0;
      if (mine > 0) take += mine;
      else give += -mine;
    }
    return { totalToTake: take, totalToGive: give };
  }, [trips, db.expenses, me.id]);

  const visible = grouped[tab];

  return (
    <div className="min-h-screen bg-background pb-20">
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Hey {me.name.split(" ")[0]} 👋</p>
            <h1 className="font-display text-3xl font-bold sm:text-4xl">Your trips</h1>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setOpenJoin(true)} className="gap-2">
              <UserPlus className="h-4 w-4" /> Join trip
            </Button>
            <Button onClick={() => setOpenCreate(true)} className="gap-2 bg-sunset shadow-glow hover:opacity-95">
              <Plus className="h-4 w-4" /> Create trip
            </Button>
          </div>
        </div>

        {/* Balance summary */}
        <div className="mb-8 grid gap-4 sm:grid-cols-2">
          <SummaryCard
            label="To take"
            amount={totalToTake}
            tone="success"
            icon={<TrendingUp className="h-4 w-4" />}
          />
          <SummaryCard
            label="To give"
            amount={totalToGive}
            tone="destructive"
            icon={<TrendingDown className="h-4 w-4" />}
          />
        </div>

        {/* Status tabs */}
        <div className="mb-5 flex flex-wrap gap-2">
          {STATUS_TABS.map((t) => {
            const count = grouped[t.key].length;
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`group inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-all ${
                  active
                    ? "border-transparent bg-foreground text-background shadow-soft"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                <span>{t.label}</span>
                <span className={`rounded-full px-1.5 text-[10px] font-bold ${active ? "bg-background/20" : "bg-muted"}`}>{count}</span>
              </button>
            );
          })}
        </div>

        {/* Trips */}
        {visible.length === 0 ? (
          <EmptyState tab={tab} onCreate={() => setOpenCreate(true)} />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((t) => {
              const tripExp = db.expenses.filter((e) => e.tripId === t.id);
              const total = tripExp.reduce((a, b) => a + b.amount, 0);
              const bal = computeBalances(tripExp);
              const mine = bal[me.id] || 0;
              const status = tripStatus(t);
              return (
                <Link
                  key={t.id}
                  to="/trip/$tripId"
                  params={{ tripId: t.id }}
                  className="group relative overflow-hidden rounded-2xl border border-border/60 bg-card p-5 transition-all hover:-translate-y-0.5 hover:shadow-soft"
                >
                  <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-mesh opacity-60" />
                  <div className="relative">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="mb-1 flex items-center gap-2">
                          <StatusPill status={status} />
                        </div>
                        <h3 className="font-display text-xl font-bold">{t.name}</h3>
                        <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                          <MapPin className="h-3 w-3" /> {t.destination}
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-1" />
                    </div>
                    <div className="mt-5 flex items-center justify-between">
                      <AvatarStack members={t.members} />
                      <div className="text-right">
                        <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Total</div>
                        <div className="font-display font-bold">{formatINR(total)}</div>
                      </div>
                    </div>
                    <div className="mt-4 border-t border-dashed border-border pt-3 text-xs">
                      {Math.abs(mine) < 0.5 ? (
                        <span className="text-success">All settled ✓</span>
                      ) : mine > 0 ? (
                        <span className="text-success">To take {formatINR(mine)}</span>
                      ) : (
                        <span className="text-destructive">To give {formatINR(-mine)}</span>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>

      <CreateTripDialog
        open={openCreate}
        onOpenChange={setOpenCreate}
        onCreated={(id) => nav({ to: "/trip/$tripId", params: { tripId: id } })}
        onSubmit={(data) => createTrip(data)}
      />
      <JoinTripDialog
        open={openJoin}
        onOpenChange={setOpenJoin}
        onJoin={async (code) => {
          const t = await joinTrip(code);
          if (t) {
            toast.success(`Joined ${t.name}`);
            nav({ to: "/trip/$tripId", params: { tripId: t.id } });
          } else {
            toast.error("Invalid invite code");
          }
        }}
      />
    </div>
  );
}

function StatusPill({ status }: { status: TripStatus }) {
  const map: Record<TripStatus, { bg: string; text: string; label: string; dot: string }> = {
    current: { bg: "bg-success/15", text: "text-success", label: "Current", dot: "bg-success" },
    upcoming: { bg: "bg-primary/15", text: "text-primary", label: "Upcoming", dot: "bg-primary" },
    completed: { bg: "bg-muted", text: "text-muted-foreground", label: "Completed", dot: "bg-muted-foreground" },
  };
  const s = map[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full ${s.bg} px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${s.text}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} /> {s.label}
    </span>
  );
}

function CreateTripDialog({
  open, onOpenChange, onCreated, onSubmit,
}: {
  open: boolean;
  onOpenChange: (b: boolean) => void;
  onCreated: (id: string) => void;
  onSubmit: (data: { name: string; destination: string; startDate: string; endDate: string; privacy: "private" | "public"; route?: RouteStop[] }) => Promise<{ id: string }>;
}) {
  const [name, setName] = useState("");
  const [destination, setDestination] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [stops, setStops] = useState<RouteStop[]>([]);
  const [stopText, setStopText] = useState("");
  const [stopDate, setStopDate] = useState("");

  const reset = () => {
    setName(""); setDestination(""); setStartDate(""); setEndDate("");
    setStops([]); setStopText(""); setStopDate("");
  };

  const addStop = () => {
    if (!stopText.trim()) return;
    setStops((s) => [...s, { id: "rs_" + Math.random().toString(36).slice(2, 7), place: stopText.trim(), date: stopDate || undefined }]);
    setStopText(""); setStopDate("");
  };

  const submit = async () => {
    if (!name.trim() || !destination.trim()) return toast.error("Name and destination are required");
    if (startDate && endDate && endDate < startDate) return toast.error("End date can't be before start");
    const t = await onSubmit({
      name: name.trim(),
      destination: destination.trim(),
      startDate,
      endDate,
      privacy: "private",
      route: stops,
    });
    toast.success("Trip created");
    onOpenChange(false);
    reset();
    onCreated(t.id);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) reset(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Start a new trip</DialogTitle>
          <DialogDescription>You'll be the captain. Map the route now or add it later.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Trip name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Goa Reset" />
          </div>
          <div className="space-y-1.5">
            <Label>Main destination</Label>
            <Input value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="Goa, India" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Start</Label>
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>End</Label>
              <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>
          </div>

          {/* Route builder */}
          <div className="rounded-2xl border border-border/60 bg-secondary/40 p-4">
            <div className="mb-2 flex items-center gap-2">
              <RouteIcon className="h-4 w-4 text-primary" />
              <Label className="text-sm">Route & stops</Label>
              <span className="text-xs text-muted-foreground">(optional)</span>
            </div>
            <p className="mb-3 text-xs text-muted-foreground">Add the cities, sights, or check-ins your crew will hit.</p>

            {stops.length > 0 && (
              <ol className="mb-3 space-y-2">
                {stops.map((s, i) => (
                  <li key={s.id} className="flex items-center gap-2 rounded-xl border border-border bg-card p-2.5">
                    <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-sunset text-[11px] font-bold text-primary-foreground">
                      {i + 1}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{s.place}</div>
                      {s.date && <div className="text-xs text-muted-foreground">{s.date}</div>}
                    </div>
                    <button
                      type="button"
                      onClick={() => setStops((arr) => arr.filter((x) => x.id !== s.id))}
                      className="rounded-md p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      aria-label="Remove stop"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ol>
            )}

            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                value={stopText}
                onChange={(e) => setStopText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addStop())}
                placeholder="e.g. Anjuna Beach"
                className="bg-card"
              />
              <Input
                type="date"
                value={stopDate}
                onChange={(e) => setStopDate(e.target.value)}
                className="bg-card sm:w-[170px]"
              />
              <Button type="button" variant="outline" onClick={addStop} className="gap-1">
                <Plus className="h-4 w-4" /> Add stop
              </Button>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} className="bg-sunset hover:opacity-95">Create trip</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function JoinTripDialog({ open, onOpenChange, onJoin }: { open: boolean; onOpenChange: (b: boolean) => void; onJoin: (code: string) => void }) {
  const [code, setCode] = useState("");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Join a trip</DialogTitle>
          <DialogDescription>Got an invite code from your captain?</DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <Label>Invite code</Label>
          <Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="GOA2024" className="font-mono uppercase tracking-widest" />
          <p className="text-xs text-muted-foreground">Try <code className="rounded bg-muted px-1">GOA2024</code> for the demo trip.</p>
        </div>
        <DialogFooter>
          <Button onClick={() => onJoin(code)} disabled={!code} className="bg-sunset hover:opacity-95">Join</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function SummaryCard({ label, amount, tone, icon }: { label: string; amount: number; tone: "success" | "destructive"; icon: React.ReactNode }) {
  const color = tone === "success" ? "text-success" : "text-destructive";
  const bg = tone === "success" ? "bg-success/10" : "bg-destructive/10";
  return (
    <div className="rounded-2xl border border-border/60 bg-card p-5">
      <div className={`inline-flex items-center gap-1.5 rounded-full ${bg} ${color} px-2.5 py-1 text-xs font-semibold`}>
        {icon} {label}
      </div>
      <div className="mt-3 font-display text-3xl font-bold">{formatINR(amount)}</div>
    </div>
  );
}

function EmptyState({ tab, onCreate }: { tab: TripStatus; onCreate: () => void }) {
  const copy: Record<TripStatus, { title: string; sub: string }> = {
    current: { title: "No trips happening right now", sub: "Start one or check the upcoming tab." },
    upcoming: { title: "Nothing planned yet", sub: "Spin up the next adventure — takes 30 seconds." },
    completed: { title: "No completed trips", sub: "Wrapped trips show up here once your captain ends them." },
  };
  const c = copy[tab];
  return (
    <div className="rounded-3xl border border-dashed border-border bg-card/40 p-12 text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-sunset shadow-glow">
        <Calendar className="h-6 w-6 text-primary-foreground" />
      </div>
      <h3 className="font-display text-xl font-bold">{c.title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{c.sub}</p>
      {tab !== "completed" && (
        <Button onClick={onCreate} className="mt-5 bg-sunset hover:opacity-95">Create a trip</Button>
      )}
    </div>
  );
}
