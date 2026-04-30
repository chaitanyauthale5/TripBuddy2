import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { AppHeader } from "@/components/AppHeader";
import { ArrowRight, Receipt, ListChecks, Users, Sparkles, MapPin, IndianRupee, Route as RouteIcon } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Tripkash — Trips & expenses, sorted." },
      { name: "description", content: "Plan trips, split expenses fairly, and keep checklists in sync. Built for crews on the move." },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <AppHeader />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="bg-hero absolute inset-0 -z-10" />
        <div className="mx-auto max-w-6xl px-4 pt-16 pb-24 sm:pt-24 sm:pb-32">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/60 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Built for college trips, weekend escapes & roadies
            </div>
            <h1 className="mt-6 text-balance font-display text-5xl font-bold leading-[1.05] tracking-tight sm:text-7xl">
              Plan the trip.
              <br />
              <span
                className="bg-clip-text text-transparent"
                style={{ backgroundImage: "var(--gradient-sunset)" }}
              >
                Split the bill.
              </span>
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-balance text-base text-muted-foreground sm:text-lg">
              Tripkash keeps your crew in sync — map the route, track every rupee,
              run the checklist, and settle up before the comedown hits.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link to="/auth">
                <Button size="lg" className="bg-sunset shadow-glow hover:opacity-95">
                  Start a trip <ArrowRight className="ml-1 h-4 w-4" />
                </Button>
              </Link>
              <Link to="/dashboard">
                <Button size="lg" variant="outline">
                  Try the demo
                </Button>
              </Link>
            </div>
          </div>

          {/* Floating preview card */}
          <div className="relative mx-auto mt-16 max-w-3xl">
            <div className="absolute -inset-x-8 -top-8 -bottom-8 -z-10 rounded-[2rem] bg-mesh blur-2xl" />
            <div className="rounded-3xl border border-border/60 bg-card p-6 shadow-pop sm:p-8">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
                    <MapPin className="h-3 w-3" /> Goa Reset
                  </div>
                  <div className="mt-1 font-display text-2xl font-bold">5 days · 4 people</div>
                </div>
                <div className="rounded-full bg-success/15 px-3 py-1 text-xs font-semibold text-success">
                  All settled
                </div>
              </div>
              <div className="mt-6 grid grid-cols-3 gap-3 text-center">
                {[
                  { label: "Spent", value: "₹18,800", sub: "across 4 expenses" },
                  { label: "Per head", value: "₹4,700", sub: "fair split" },
                  { label: "To give", value: "₹0", sub: "all clear ✨" },
                ].map((s) => (
                  <div key={s.label} className="rounded-2xl bg-secondary/60 p-4">
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{s.label}</div>
                    <div className="mt-1 font-display text-xl font-bold">{s.value}</div>
                    <div className="text-[10px] text-muted-foreground">{s.sub}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 py-20">
        <div className="mb-12 max-w-2xl">
          <h2 className="font-display text-3xl font-bold sm:text-4xl">Everything a trip needs. Nothing it doesn't.</h2>
          <p className="mt-3 text-muted-foreground">Four tools, one home. Your crew will actually use it.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: RouteIcon, title: "Route & stops", body: "Map every stop from flight to beach shack. The crew always knows what's next." },
            { icon: Receipt, title: "Smart expenses", body: "Add a bill in seconds. We do the math, you do the dancing." },
            { icon: ListChecks, title: "Shared checklist", body: "Towel, brush, charger — each member ticks what they've packed." },
            { icon: Users, title: "Crew & roles", body: "Captains run the show. Hand the hat over anytime." },
          ].map((f) => (
            <div key={f.title} className="group rounded-2xl border border-border/60 bg-card p-6 transition-all hover:-translate-y-0.5 hover:shadow-soft">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-sunset shadow-glow">
                <f.icon className="h-5 w-5 text-primary-foreground" />
              </div>
              <h3 className="font-display text-lg font-semibold">{f.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 pb-24">
        <div className="relative overflow-hidden rounded-3xl bg-sunset p-10 shadow-pop sm:p-14">
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
          <div className="relative max-w-xl">
            <IndianRupee className="h-7 w-7 text-primary-foreground/80" />
            <h2 className="mt-4 font-display text-3xl font-bold text-primary-foreground sm:text-4xl">
              Stop chasing your friends for ₹200.
            </h2>
            <p className="mt-3 text-primary-foreground/85">
              Spin up a trip in 30 seconds. No setup, no card, no nonsense.
            </p>
            <Link to="/auth" className="mt-6 inline-block">
              <Button size="lg" variant="secondary" className="shadow-soft">
                Create your first trip <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
        <p className="mt-8 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} Tripkash · Demo build
        </p>
      </section>
    </div>
  );
}
