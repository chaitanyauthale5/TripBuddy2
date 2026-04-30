import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useStore } from "@/lib/store";
import { useEffect, useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { RequireAuth } from "@/components/RequireAuth";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/join")({
  validateSearch: (search: Record<string, unknown>) => {
    return {
      code: (search.code as string) || undefined,
    };
  },
  component: () => (
    <RequireAuth>
      <JoinPage />
    </RequireAuth>
  ),
});

function JoinPage() {
  const { code } = Route.useSearch();
  const { joinTrip } = useStore();
  const nav = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function processJoin() {
      if (!code) {
        setError("No invite code provided.");
        setLoading(false);
        return;
      }

      try {
        const trip = await joinTrip(code);
        if (trip) {
          toast.success(`Joined ${trip.name}!`);
          nav({ to: "/trip/$tripId", params: { tripId: trip.id } });
        } else {
          setError("Invalid or expired invite code, or you are already a member.");
        }
      } catch (e) {
        setError("An error occurred while joining the trip.");
      } finally {
        setLoading(false);
      }
    }

    processJoin();
  }, [code, joinTrip, nav]);

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <div className="flex h-[80vh] flex-col items-center justify-center p-4 text-center">
        {loading ? (
          <>
            <Loader2 className="mb-4 h-12 w-12 animate-spin text-primary" />
            <h2 className="font-display text-2xl font-bold">Joining trip...</h2>
            <p className="mt-2 text-muted-foreground">Please wait while we add you to the crew.</p>
          </>
        ) : (
          <>
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <h2 className="font-display text-2xl font-bold">Oops!</h2>
            <p className="mt-2 text-muted-foreground">{error}</p>
            <Button className="mt-6" onClick={() => nav({ to: "/dashboard" })}>
              Go to Dashboard
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
