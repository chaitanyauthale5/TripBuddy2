import { createFileRoute, Link, Outlet, useLocation, useParams, useNavigate } from "@tanstack/react-router";
import { useStore, formatINR, computeBalances, settleUp, tripStatus, formatDate } from "@/lib/store";
import { RequireAuth } from "@/components/RequireAuth";
import { AppHeader } from "@/components/AppHeader";
import { AvatarStack } from "@/components/Avatar";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Calendar, Copy, MapPin, Receipt, ListChecks, Users, LayoutDashboard, MessageCircle } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/trip/$tripId")({
  component: () => (
    <RequireAuth>
      <TripLayout />
    </RequireAuth>
  ),
});

function TripLayout() {
  const { tripId } = useParams({ from: "/trip/$tripId" });
  const { db } = useStore();
  const loc = useLocation();
  const nav = useNavigate();
  const trip = db.trips.find((t) => t.id === tripId);

  if (!trip) {
    return (
      <div className="min-h-screen bg-background">
        <AppHeader />
        <div className="mx-auto max-w-md px-4 py-20 text-center">
          <h2 className="font-display text-2xl font-bold">Trip not found</h2>
          <p className="mt-2 text-sm text-muted-foreground">It may have been removed.</p>
          <Button onClick={() => nav({ to: "/dashboard" })} className="mt-4">Back to dashboard</Button>
        </div>
      </div>
    );
  }

  const tripExp = db.expenses.filter((e) => e.tripId === tripId);
  const total = tripExp.reduce((a, b) => a + b.amount, 0);
  const bal = computeBalances(tripExp);
  const mine = bal[db.user!.id] || 0;
  const status = tripStatus(trip);
  const statusMeta = {
    current: { label: "Current", cls: "bg-success/15 text-success" },
    upcoming: { label: "Upcoming", cls: "bg-primary/15 text-primary" },
    completed: { label: "Completed", cls: "bg-muted text-muted-foreground" },
  }[status];

  // determine active tab from path
  const isExpenses = loc.pathname.endsWith("/expenses");
  const isChecklist = loc.pathname.endsWith("/checklist");
  const isMembers = loc.pathname.endsWith("/members");
  const isChat = loc.pathname.endsWith("/chat");
  const isOverview = !isExpenses && !isChecklist && !isMembers && !isChat;

  const tabs = [
    { key: "overview", label: "Overview", icon: LayoutDashboard, to: "/trip/$tripId" as const, active: isOverview },
    { key: "expenses", label: "Expenses", icon: Receipt, to: "/trip/$tripId/expenses" as const, active: isExpenses },
    { key: "checklist", label: "Checklist", icon: ListChecks, to: "/trip/$tripId/checklist" as const, active: isChecklist },
    { key: "members", label: "Members", icon: Users, to: "/trip/$tripId/members" as const, active: isMembers },
    { key: "chat", label: "Chat", icon: MessageCircle, to: "/trip/$tripId/chat" as const, active: isChat },
  ];

  return (
    <div className="min-h-screen bg-background pb-24 sm:pb-8">
      <AppHeader />

      {/* Trip hero */}
      <div className="bg-mesh border-b border-border/60">
        <div className="mx-auto max-w-5xl px-4 py-6">
          <Link to="/dashboard" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5" /> Dashboard
          </Link>
          <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="mb-2 flex items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${statusMeta.cls}`}>
                  <span className="h-1.5 w-1.5 rounded-full bg-current" /> {statusMeta.label}
                </span>
              </div>
              <h1 className="font-display text-3xl font-bold sm:text-4xl">{trip.name}</h1>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{trip.destination}</span>
                {trip.startDate && trip.endDate && (
                  <span className="inline-flex items-center gap-1"><Calendar className="h-3.5 w-3.5" />{formatDate(trip.startDate)} → {formatDate(trip.endDate)}</span>
                )}
                <button
                  onClick={() => { navigator.clipboard.writeText(trip.inviteCode); toast.success("Invite code copied"); }}
                  className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 font-mono text-xs hover:bg-secondary"
                >
                  <Copy className="h-3 w-3" /> {trip.inviteCode}
                </button>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <AvatarStack members={trip.members} max={5} />
              <div className="text-right">
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Total spent</div>
                <div className="font-display text-2xl font-bold">{formatINR(total)}</div>
                <div className={`text-xs font-semibold ${Math.abs(mine) < 0.5 ? "text-success" : mine > 0 ? "text-success" : "text-destructive"}`}>
                  {Math.abs(mine) < 0.5 ? "All settled" : mine > 0 ? `To take ${formatINR(mine)}` : `To give ${formatINR(-mine)}`}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs (desktop) */}
      <div className="sticky top-14 z-30 hidden border-b border-border/60 bg-background/85 backdrop-blur-xl sm:block">
        <div className="mx-auto flex max-w-5xl items-center gap-1 px-4">
          {tabs.map((t) => (
            <Link
              key={t.key}
              to={t.to}
              params={{ tripId }}
              className={`relative inline-flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors ${t.active ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              <t.icon className="h-4 w-4" /> {t.label}
              {t.active && <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-primary" />}
            </Link>
          ))}
        </div>
      </div>

      <main className="mx-auto max-w-5xl px-4 py-6">
        <Outlet />
      </main>

      {/* Mobile bottom tabs */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border/60 bg-background/95 backdrop-blur-xl sm:hidden">
        <div className="mx-auto grid max-w-md grid-cols-4">
          {tabs.map((t) => (
            <Link
              key={t.key}
              to={t.to}
              params={{ tripId }}
              className={`flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium ${t.active ? "text-primary" : "text-muted-foreground"}`}
            >
              <t.icon className="h-5 w-5" />
              {t.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

// Re-export helpers for child routes
export { computeBalances as _cb, settleUp as _su };
