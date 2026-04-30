import { createFileRoute, useParams, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useStore, computeBalances, formatINR, tripStatus } from "@/lib/store";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Crown, Copy, UserPlus, UserMinus, Flag, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/trip/$tripId/members")({
  component: Members,
});

function Members() {
  const { tripId } = useParams({ from: "/trip/$tripId/members" });
  const { db, addMember, removeMember, transferCaptain, endTrip, addExpense } = useStore();
  const nav = useNavigate();
  const trip = db.trips.find((t) => t.id === tripId)!;
  const me = db.user!;
  const isCaptain = trip.members.find((m) => m.userId === me.id)?.role === "captain";
  const status = tripStatus(trip);
  const ended = status === "completed";
  const exp = db.expenses.filter((e) => e.tripId === tripId);
  const balances = computeBalances(exp);

  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [transferTo, setTransferTo] = useState<string | null>(null);
  const [confirmEnd, setConfirmEnd] = useState(false);

  const submit = async () => {
    if (!email.trim()) return toast.error("Email required");
    
    const emails = email.split(",").map(e => e.trim()).filter(e => e.includes("@"));
    if (emails.length === 0) return toast.error("Please enter valid email(s)");

    setOpen(false);
    toast.info(`Sending invite to ${emails.length} person(s)...`);
    
    try {
      const token = localStorage.getItem("tripbuddy_token");
      if (token) {
        // Send to each email
        await Promise.all(emails.map(async (em) => {
          await fetch(`${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/trips/${tripId}/invite`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
            body: JSON.stringify({ email: em })
          });
        }));
      }
      toast.success("Invitation emails sent!");
      setEmail(""); // clear for next time
    } catch (e) {
      toast.error("Failed to send invites");
    }
  };

  const doTransfer = () => {
    if (!transferTo) return;
    const newCap = trip.members.find((m) => m.userId === transferTo);
    transferCaptain(tripId, transferTo);
    toast.success(`${newCap?.name} is now the captain`);
    setTransferTo(null);
  };

  const doEnd = () => {
    endTrip(tripId);
    setConfirmEnd(false);
    toast.success("Trip ended — moved to completed");
    nav({ to: "/trip/$tripId", params: { tripId } });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-stretch justify-between gap-3 rounded-2xl border border-border/60 bg-card p-4 sm:flex-row sm:items-center">
        <div>
          <div className="text-sm font-semibold">Invite via code</div>
          <button
            onClick={() => { navigator.clipboard.writeText(trip.inviteCode); toast.success("Copied"); }}
            className="mt-1 inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-1 font-mono text-xs hover:bg-secondary"
          >
            <Copy className="h-3 w-3" /> {trip.inviteCode}
          </button>
        </div>
        {isCaptain && !ended && (
          <Button onClick={() => setOpen(true)} className="gap-2 bg-sunset hover:opacity-95">
            <UserPlus className="h-4 w-4" /> Add member
          </Button>
        )}
      </div>

      <ul className="space-y-2">
        {trip.members.map((m) => {
          const bal = balances[m.userId] || 0;
          const isMe = m.userId === me.id;
          return (
            <li key={m.userId} className="flex flex-wrap items-center gap-3 rounded-2xl border border-border/60 bg-card p-3">
              <Avatar name={m.name} color={m.avatarColor} size="lg" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{m.name}</span>
                  {m.role === "captain" && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-warning/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-warning-foreground">
                      <Crown className="h-3 w-3" /> Captain
                    </span>
                  )}
                  {isMe && <span className="text-xs text-muted-foreground">(you)</span>}
                </div>
                <div className={`text-xs font-medium ${Math.abs(bal) < 0.5 ? "text-muted-foreground" : bal > 0 ? "text-success" : "text-destructive"}`}>
                  {Math.abs(bal) < 0.5 ? "Settled" : bal > 0 ? `To take ${formatINR(bal)}` : `To give ${formatINR(-bal)}`}
                </div>
              </div>
              {isCaptain && !ended && m.role !== "captain" && (
                <div className="flex items-center gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setTransferTo(m.userId)}
                    className="gap-1 text-xs text-muted-foreground hover:text-primary"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" /> Make captain
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => { removeMember(tripId, m.userId); toast.success("Member removed"); }}
                    className="text-muted-foreground hover:text-destructive"
                    aria-label="Remove member"
                  >
                    <UserMinus className="h-4 w-4" />
                  </Button>
                </div>
              )}
              {isCaptain && !ended && isMe === false && Math.abs(bal) >= 0.5 && (
                <Button 
                  size="sm" 
                  variant="outline" 
                  className="ml-2"
                  onClick={() => {
                    const desc = "Settle Up: " + m.name;
                    if (bal > 0) {
                      // They are owed money. Captain pays them.
                      addExpense({ tripId, description: desc, amount: bal, paidBy: me.id, splitBetween: [m.userId], category: "other" });
                    } else {
                      // They owe money. They pay Captain.
                      addExpense({ tripId, description: desc, amount: -bal, paidBy: m.userId, splitBetween: [me.id], category: "other" });
                    }
                    toast.success("Settled balance for " + m.name);
                  }}
                >
                  Settle
                </Button>
              )}
            </li>
          );
        })}
      </ul>

      {/* Captain danger zone */}
      {isCaptain && (
        <div className={`rounded-2xl border p-4 ${ended ? "border-border/60 bg-muted/40" : "border-destructive/30 bg-destructive/5"}`}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Flag className="h-4 w-4" /> {ended ? "Trip already ended" : "End this trip"}
              </div>
              <p className="text-xs text-muted-foreground">
                {ended
                  ? "It's now read-only and lives in Completed."
                  : "Officially wraps the trip. Moves it to Completed and stops new expenses being added."}
              </p>
            </div>
            {!ended && (
              <Button variant="destructive" onClick={() => setConfirmEnd(true)} className="gap-2">
                <Flag className="h-4 w-4" /> End trip
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Add member dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add a member</DialogTitle>
            <DialogDescription>They'll show up immediately for splits.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Email addresses (comma separated)</Label>
              <Input type="text" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="friend1@mail.com, friend2@mail.com" />
            </div>
            <p className="text-xs text-muted-foreground">They will receive an email with an invite link to join this trip automatically.</p>
          </div>
          <DialogFooter><Button onClick={submit} className="bg-sunset hover:opacity-95">Add</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Transfer captain confirm */}
      <AlertDialog open={!!transferTo} onOpenChange={(o) => !o && setTransferTo(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hand over the captain hat?</AlertDialogTitle>
            <AlertDialogDescription>
              You'll become a regular member. {trip.members.find((m) => m.userId === transferTo)?.name} will get
              full control — adding members, ending the trip, managing the shared checklist.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={doTransfer} className="bg-primary text-primary-foreground hover:bg-primary/90">
              Yes, transfer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* End trip confirm */}
      <AlertDialog open={confirmEnd} onOpenChange={setConfirmEnd}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>End this trip?</AlertDialogTitle>
            <AlertDialogDescription>
              The trip will be marked Completed. Make sure all expenses are added and balances are squared.
              You can still view everything from the Completed tab.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={doEnd} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              End trip
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
