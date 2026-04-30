import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { RequireAuth } from "@/components/RequireAuth";
import { AppHeader } from "@/components/AppHeader";
import { Avatar } from "@/components/Avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: [{ title: "Profile · Tripkash" }, { name: "description", content: "Your account & payment preferences." }] }),
  component: () => (<RequireAuth><Profile /></RequireAuth>),
});

function Profile() {
  const { db, updateProfile } = useStore();
  const me = db.user!;
  const [name, setName] = useState(me.name);
  const [email, setEmail] = useState(me.email);
  const [upi, setUpi] = useState(me.upi || "");

  const save = () => {
    updateProfile({ name: name.trim() || me.name, email: email.trim() || me.email, upi: upi.trim() || undefined });
    toast.success("Profile updated");
  };

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />
      <main className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="font-display text-3xl font-bold sm:text-4xl">Profile</h1>
        <p className="mt-1 text-muted-foreground">How you show up to the rest of the crew.</p>

        <div className="mt-6 rounded-3xl border border-border/60 bg-card p-6 shadow-soft">
          <div className="flex items-center gap-4">
            <Avatar name={name || me.name} color={me.avatarColor} size="lg" />
            <div>
              <div className="font-display text-xl font-bold">{name || me.name}</div>
              <div className="text-sm text-muted-foreground">{email}</div>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            <div className="space-y-1.5"><Label>Display name</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
            <div className="space-y-1.5"><Label>Email</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
            <div className="space-y-1.5">
              <Label>UPI / payment handle</Label>
              <Input value={upi} onChange={(e) => setUpi(e.target.value)} placeholder="yourname@upi" />
              <p className="text-xs text-muted-foreground">Shown when someone needs to settle up with you.</p>
            </div>
            <Button onClick={save} className="w-full bg-sunset hover:opacity-95 sm:w-auto">Save changes</Button>
          </div>
        </div>

        <div className="mt-6 rounded-3xl border border-border/60 bg-card p-6">
          <h2 className="font-display text-lg font-bold">Settings</h2>
          <p className="mt-1 text-sm text-muted-foreground">More preferences coming soon — currency, notifications, dark mode.</p>
        </div>
      </main>
    </div>
  );
}
