import { createFileRoute, useParams } from "@tanstack/react-router";
import { useState } from "react";
import { useStore, computeBalances, formatINR, tripStatus } from "@/lib/store";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, Plane, Utensils, BedDouble, Sparkles, ShoppingBag, Receipt as ReceiptIcon } from "lucide-react";
import type { ExpenseCategory } from "@/lib/types";
import { toast } from "sonner";

export const Route = createFileRoute("/trip/$tripId/expenses")({
  component: Expenses,
});

const CATEGORY_META: Record<ExpenseCategory, { label: string; icon: React.ElementType; color: string }> = {
  travel: { label: "Travel", icon: Plane, color: "oklch(0.65 0.18 250)" },
  food: { label: "Food", icon: Utensils, color: "oklch(0.7 0.18 32)" },
  stay: { label: "Stay", icon: BedDouble, color: "oklch(0.65 0.2 310)" },
  activity: { label: "Activity", icon: Sparkles, color: "oklch(0.7 0.16 155)" },
  shopping: { label: "Shopping", icon: ShoppingBag, color: "oklch(0.75 0.16 75)" },
  other: { label: "Other", icon: ReceiptIcon, color: "oklch(0.55 0.02 260)" },
};

function Expenses() {
  const { tripId } = useParams({ from: "/trip/$tripId/expenses" });
  const { db, addExpense, deleteExpense } = useStore();
  const trip = db.trips.find((t) => t.id === tripId)!;
  const exp = db.expenses.filter((e) => e.tripId === tripId).sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  const me = db.user!;
  const [open, setOpen] = useState(false);
  const ended = tripStatus(trip) === "completed";

  const balances = computeBalances(exp);
  const mine = balances[me.id] || 0;

  const nameOf = (uid: string) => trip.members.find((m) => m.userId === uid)?.name || "Someone";
  const colorOf = (uid: string) => trip.members.find((m) => m.userId === uid)?.avatarColor || "oklch(0.7 0.1 200)";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex-1 rounded-2xl border border-border/60 bg-card p-4">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Your balance</div>
          <div className={`mt-1 font-display text-2xl font-bold ${mine >= 0 ? "text-success" : "text-destructive"}`}>
            {mine >= 0 ? `+${formatINR(mine)}` : `-${formatINR(-mine)}`}
          </div>
          <div className="text-xs text-muted-foreground">{Math.abs(mine) < 0.5 ? "All settled" : mine > 0 ? "To take" : "To give"}</div>
        </div>
        <Button
          onClick={() => setOpen(true)}
          disabled={ended}
          className="gap-2 bg-sunset shadow-glow hover:opacity-95 disabled:opacity-50"
          title={ended ? "Trip has ended" : "Add expense"}
        >
          <Plus className="h-4 w-4" /> Add expense
        </Button>
      </div>
      {ended && (
        <div className="rounded-xl border border-dashed border-border bg-muted/30 px-4 py-2 text-xs text-muted-foreground">
          This trip has ended — expenses are read-only.
        </div>
      )}

      {exp.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/50 p-10 text-center">
          <ReceiptIcon className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="mt-2 text-sm text-muted-foreground">No expenses yet — add the first one.</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {exp.map((e) => {
            const meta = CATEGORY_META[e.category];
            const share = e.amount / e.splitBetween.length;
            const userInSplit = e.splitBetween.includes(me.id);
            const youImpact = e.paidBy === me.id ? e.amount - (userInSplit ? share : 0) : userInSplit ? -share : 0;
            return (
              <li key={e.id} className="group flex items-center gap-3 rounded-2xl border border-border/60 bg-card p-3 transition-colors hover:bg-card/70">
                <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl text-white" style={{ background: meta.color }}>
                  <meta.icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="truncate font-semibold">{e.description}</div>
                    <div className="font-display font-bold">{formatINR(e.amount)}</div>
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <div className="flex items-center gap-1.5">
                      <Avatar name={nameOf(e.paidBy)} color={colorOf(e.paidBy)} size="sm" />
                      <span>{nameOf(e.paidBy)} paid</span>
                      <span>· split {e.splitBetween.length} ways</span>
                    </div>
                    <span className={youImpact > 0 ? "text-success" : youImpact < 0 ? "text-destructive" : ""}>
                      {youImpact > 0 ? `+${formatINR(youImpact)}` : youImpact < 0 ? `-${formatINR(-youImpact)}` : "—"}
                    </span>
                  </div>
                </div>
                {!ended && (
                  <button
                    onClick={() => { deleteExpense(e.id); toast.success("Expense removed"); }}
                    className="hidden rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive group-hover:block"
                    aria-label="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <AddExpenseDialog
        open={open}
        onOpenChange={setOpen}
        members={trip.members}
        defaultPayer={me.id}
        onAdd={(data) => {
          addExpense({ ...data, tripId });
          toast.success("Expense added");
          setOpen(false);
        }}
      />
    </div>
  );
}

function AddExpenseDialog({
  open, onOpenChange, members, defaultPayer, onAdd,
}: {
  open: boolean;
  onOpenChange: (b: boolean) => void;
  members: { userId: string; name: string; avatarColor: string }[];
  defaultPayer: string;
  onAdd: (e: { amount: number; description: string; paidBy: string; splitBetween: string[]; category: ExpenseCategory; notes?: string }) => void;
}) {
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [paidBy, setPaidBy] = useState(defaultPayer);
  const [split, setSplit] = useState<string[]>(members.map((m) => m.userId));
  const [category, setCategory] = useState<ExpenseCategory>("food");
  const [notes, setNotes] = useState("");

  const submit = () => {
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) return toast.error("Enter a valid amount");
    if (!description.trim()) return toast.error("Add a description");
    if (split.length === 0) return toast.error("Pick at least one person to split with");
    onAdd({ amount: amt, description: description.trim(), paidBy, splitBetween: split, category, notes: notes.trim() || undefined });
    setAmount(""); setDescription(""); setNotes(""); setCategory("food"); setSplit(members.map((m) => m.userId));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add expense</DialogTitle>
          <DialogDescription>Split it fairly across your crew.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-[1fr_auto] gap-3">
            <div className="space-y-1.5">
              <Label>Amount</Label>
              <Input type="number" inputMode="decimal" placeholder="0" value={amount} onChange={(e) => setAmount(e.target.value)} className="font-display text-2xl font-bold" />
            </div>
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select value={category} onValueChange={(v) => setCategory(v as ExpenseCategory)}>
                <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(Object.keys(CATEGORY_META) as ExpenseCategory[]).map((k) => (
                    <SelectItem key={k} value={k}>{CATEGORY_META[k].label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Beach shack dinner" />
          </div>
          <div className="space-y-1.5">
            <Label>Paid by</Label>
            <Select value={paidBy} onValueChange={setPaidBy}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {members.map((m) => <SelectItem key={m.userId} value={m.userId}>{m.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Split between ({split.length})</Label>
            <div className="grid grid-cols-2 gap-2">
              {members.map((m) => {
                const checked = split.includes(m.userId);
                return (
                  <label key={m.userId} className={`flex cursor-pointer items-center gap-2 rounded-xl border p-2.5 transition-colors ${checked ? "border-primary bg-primary/5" : "border-border bg-card"}`}>
                    <Checkbox
                      checked={checked}
                      onCheckedChange={(c) => setSplit(c ? [...split, m.userId] : split.filter((id) => id !== m.userId))}
                    />
                    <Avatar name={m.name} color={m.avatarColor} size="sm" />
                    <span className="truncate text-sm font-medium">{m.name}</span>
                  </label>
                );
              })}
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Notes (optional)</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="anything to remember" rows={2} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={submit} className="bg-sunset hover:opacity-95">Add expense</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
