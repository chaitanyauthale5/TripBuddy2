import { createFileRoute, useParams } from "@tanstack/react-router";
import { useState } from "react";
import { useStore, tripStatus } from "@/lib/store";
import { Avatar, AvatarStack } from "@/components/Avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, ListChecks, Package, Pencil, Check, X } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/trip/$tripId/checklist")({
  component: Checklist,
});

function Checklist() {
  const { tripId } = useParams({ from: "/trip/$tripId/checklist" });
  const {
    db,
    addChecklistItem, toggleChecklist, removeChecklist,
    addSharedItem, updateSharedItem, removeSharedItem, toggleSharedTick,
  } = useStore();
  const trip = db.trips.find((t) => t.id === tripId)!;
  const items = db.checklist.filter((c) => c.tripId === tripId);
  const shared = db.sharedChecklist.filter((c) => c.tripId === tripId);
  const me = db.user!;
  const isCaptain = trip.members.find((m) => m.userId === me.id)?.role === "captain";
  const ended = tripStatus(trip) === "completed";
  const canEditCaptain = isCaptain && !ended;

  // Trip task state
  const [text, setText] = useState("");
  const [assigned, setAssigned] = useState<string>("none");

  // Shared essentials state
  const [sharedText, setSharedText] = useState("");
  const [sharedEmoji, setSharedEmoji] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");

  const memberOf = (uid?: string) => trip.members.find((m) => m.userId === uid);

  const addTask = () => {
    if (!text.trim()) return;
    addChecklistItem({ tripId, text: text.trim(), assignedTo: assigned === "none" ? undefined : assigned });
    setText(""); setAssigned("none");
    toast.success("Task added");
  };

  const addShared = () => {
    if (!sharedText.trim()) return;
    addSharedItem(tripId, sharedText.trim(), sharedEmoji.trim() || undefined);
    setSharedText(""); setSharedEmoji("");
    toast.success("Added to shared list");
  };

  const startEdit = (id: string, current: string) => { setEditingId(id); setEditText(current); };
  const saveEdit = () => {
    if (!editingId) return;
    if (editText.trim()) updateSharedItem(editingId, { text: editText.trim() });
    setEditingId(null); setEditText("");
  };

  // Stats
  const taskDone = items.filter((i) => i.done).length;
  const taskPct = items.length ? Math.round((taskDone / items.length) * 100) : 0;
  const myShared = shared.filter((s) => s.tickedBy.includes(me.id)).length;
  const sharedPct = shared.length ? Math.round((myShared / shared.length) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Progress strip */}
      <div className="grid gap-3 sm:grid-cols-2">
        <ProgressCard label="Trip tasks" sub={`${taskDone} / ${items.length} done`} pct={taskPct} />
        <ProgressCard label="Your packing" sub={`${myShared} / ${shared.length} packed`} pct={sharedPct} accent />
      </div>

      {/* === Shared Essentials === */}
      <section className="space-y-3">
        <div className="flex items-end justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-primary" />
              <h2 className="font-display text-xl font-bold">Shared essentials</h2>
            </div>
            <p className="text-xs text-muted-foreground">
              {canEditCaptain
                ? "You curate the list. Each member ticks their own."
                : "Tick what you've packed. Captain manages the list."}
            </p>
          </div>
        </div>

        {canEditCaptain && (
          <div className="rounded-2xl border border-border/60 bg-card p-4">
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                value={sharedEmoji}
                onChange={(e) => setSharedEmoji(e.target.value.slice(0, 2))}
                placeholder="🎒"
                className="sm:w-[80px] text-center text-lg"
              />
              <Input
                value={sharedText}
                onChange={(e) => setSharedText(e.target.value)}
                placeholder="e.g. Towel, brush, shoes…"
                onKeyDown={(e) => e.key === "Enter" && addShared()}
              />
              <Button onClick={addShared} className="gap-2 bg-sunset hover:opacity-95">
                <Plus className="h-4 w-4" /> Add item
              </Button>
            </div>
          </div>
        )}

        {shared.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card/50 p-8 text-center">
            <Package className="mx-auto h-7 w-7 text-muted-foreground" />
            <p className="mt-2 text-sm text-muted-foreground">No shared items yet.</p>
          </div>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {shared.map((it) => {
              const mineTicked = it.tickedBy.includes(me.id);
              const tickedMembers = trip.members.filter((m) => it.tickedBy.includes(m.userId));
              const isEditing = editingId === it.id;
              return (
                <li
                  key={it.id}
                  className={`group rounded-2xl border bg-card p-3 transition-all ${mineTicked ? "border-success/40 bg-success/5" : "border-border/60"}`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      onClick={() => !ended && toggleSharedTick(it.id, me.id)}
                      disabled={ended}
                      className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl text-lg transition-all ${
                        mineTicked
                          ? "bg-success text-success-foreground"
                          : "bg-secondary hover:bg-secondary/70"
                      } ${ended ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
                      aria-label={mineTicked ? "Mark unpacked" : "Mark packed"}
                    >
                      {mineTicked ? <Check className="h-4 w-4" /> : (it.emoji || "•")}
                    </button>
                    <div className="min-w-0 flex-1">
                      {isEditing ? (
                        <div className="flex gap-1">
                          <Input
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && saveEdit()}
                            className="h-8"
                            autoFocus
                          />
                          <Button size="sm" variant="ghost" onClick={saveEdit} className="h-8 px-2"><Check className="h-3.5 w-3.5" /></Button>
                          <Button size="sm" variant="ghost" onClick={() => setEditingId(null)} className="h-8 px-2"><X className="h-3.5 w-3.5" /></Button>
                        </div>
                      ) : (
                        <div className={`font-medium ${mineTicked ? "line-through opacity-70" : ""}`}>{it.text}</div>
                      )}
                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        {tickedMembers.length > 0 ? (
                          <div className="flex items-center gap-1.5">
                            <AvatarStack members={tickedMembers} max={4} />
                            <span className="text-[10px] text-muted-foreground">
                              {tickedMembers.length}/{trip.members.length} packed
                            </span>
                          </div>
                        ) : (
                          <span className="text-[10px] text-muted-foreground">No one packed yet</span>
                        )}
                        {canEditCaptain && !isEditing && (
                          <div className="flex gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                            <button
                              onClick={() => startEdit(it.id, it.text)}
                              className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                              aria-label="Edit"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => { removeSharedItem(it.id); toast.success("Removed"); }}
                              className="rounded-md p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                              aria-label="Delete"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* === Trip Tasks === */}
      <section className="space-y-3">
        <div className="flex items-end justify-between">
          <div>
            <div className="flex items-center gap-2">
              <ListChecks className="h-4 w-4 text-primary" />
              <h2 className="font-display text-xl font-bold">Trip tasks</h2>
            </div>
            <p className="text-xs text-muted-foreground">
              Things to do — book, confirm, carry. Captain can assign anyone.
            </p>
          </div>
        </div>

        {!ended && (
          <div className="rounded-2xl border border-border/60 bg-card p-4">
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={isCaptain ? "Add a task for the crew…" : "Add a task…"}
                onKeyDown={(e) => e.key === "Enter" && addTask()}
              />
              {isCaptain && (
                <Select value={assigned} onValueChange={setAssigned}>
                  <SelectTrigger className="sm:w-[160px]"><SelectValue placeholder="Assign" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Unassigned</SelectItem>
                    {trip.members.map((m) => <SelectItem key={m.userId} value={m.userId}>{m.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              )}
              <Button onClick={addTask} className="gap-2 bg-sunset hover:opacity-95"><Plus className="h-4 w-4" /> Add</Button>
            </div>
            {!isCaptain && <p className="mt-2 text-xs text-muted-foreground">Members can add personal tasks. Only the captain can assign to others.</p>}
          </div>
        )}

        {items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card/50 p-8 text-center">
            <ListChecks className="mx-auto h-7 w-7 text-muted-foreground" />
            <p className="mt-2 text-sm text-muted-foreground">No tasks yet.</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {items.map((it) => {
              const m = memberOf(it.assignedTo);
              const canToggle = !ended && (isCaptain || it.assignedTo === me.id || !it.assignedTo);
              return (
                <li
                  key={it.id}
                  className={`group flex items-center gap-3 rounded-2xl border border-border/60 bg-card p-3 transition-all ${it.done ? "opacity-60" : ""}`}
                >
                  <Checkbox
                    checked={it.done}
                    onCheckedChange={() => canToggle && toggleChecklist(it.id)}
                    disabled={!canToggle}
                  />
                  <div className="min-w-0 flex-1">
                    <div className={`font-medium ${it.done ? "line-through" : ""}`}>{it.text}</div>
                    {m ? (
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Avatar name={m.name} color={m.avatarColor} size="sm" />
                        <span>{m.name}</span>
                      </div>
                    ) : (
                      <div className="text-xs text-muted-foreground">Unassigned</div>
                    )}
                  </div>
                  {!ended && (isCaptain || it.assignedTo === me.id) && (
                    <button
                      onClick={() => { removeChecklist(it.id); toast.success("Removed"); }}
                      className="hidden rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive group-hover:block"
                      aria-label="Remove"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function ProgressCard({ label, sub, pct, accent }: { label: string; sub: string; pct: number; accent?: boolean }) {
  return (
    <div className="rounded-2xl border border-border/60 bg-card p-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
          <div className="font-display text-lg font-bold">{sub}</div>
        </div>
        <div className={`text-2xl font-display font-bold ${accent ? "text-primary" : "text-foreground"}`}>{pct}%</div>
      </div>
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-secondary">
        <div className={`h-full transition-all ${accent ? "bg-sunset" : "bg-foreground"}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
