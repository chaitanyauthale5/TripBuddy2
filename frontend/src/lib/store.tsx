import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { onIdTokenChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
import type { ChecklistItem, Expense, RouteStop, SharedChecklistItem, Trip, TripStatus, User } from "./types";

const LS_KEY = "tripkash:v2";

type DB = {
  user: User | null;
  users: User[];
  trips: Trip[];
  expenses: Expense[];
  checklist: ChecklistItem[];
  sharedChecklist: SharedChecklistItem[];
};

const EMPTY: DB = { user: null, users: [], trips: [], expenses: [], checklist: [], sharedChecklist: [] };

const AVATAR_COLORS = [
  "oklch(0.7 0.18 32)",
  "oklch(0.7 0.16 155)",
  "oklch(0.65 0.18 250)",
  "oklch(0.75 0.16 75)",
  "oklch(0.65 0.2 310)",
  "oklch(0.7 0.15 200)",
];

function randomColor(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

function makeCode() {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

function rid(prefix: string) {
  return prefix + "_" + Math.random().toString(36).slice(2, 9);
}

const DEFAULT_SHARED_ITEMS: Array<{ text: string; emoji: string }> = [
  { text: "Towel", emoji: "🧺" },
  { text: "Toothbrush & paste", emoji: "🪥" },
  { text: "Shoes", emoji: "👟" },
  { text: "Phone charger", emoji: "🔌" },
  { text: "Sunscreen", emoji: "🧴" },
];

function seed(currentUser: User): DB {
  const aarav: User = { id: "u_aarav", name: "Aarav", email: "aarav@demo.app", avatarColor: randomColor("aarav") };
  const meera: User = { id: "u_meera", name: "Meera", email: "meera@demo.app", avatarColor: randomColor("meera") };
  const kabir: User = { id: "u_kabir", name: "Kabir", email: "kabir@demo.app", avatarColor: randomColor("kabir") };

  const tripId = "t_goa";
  const trip: Trip = {
    id: tripId,
    name: "Goa Reset",
    destination: "Goa, India",
    startDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 12 * 86400000).toISOString().slice(0, 10),
    privacy: "private",
    inviteCode: "GOA2024",
    createdBy: currentUser.id,
    members: [
      { userId: currentUser.id, name: currentUser.name, role: "captain", avatarColor: currentUser.avatarColor },
      { userId: aarav.id, name: aarav.name, role: "member", avatarColor: aarav.avatarColor },
      { userId: meera.id, name: meera.name, role: "member", avatarColor: meera.avatarColor },
      { userId: kabir.id, name: kabir.name, role: "member", avatarColor: kabir.avatarColor },
    ],
    route: [
      { id: rid("rs"), place: "Mumbai → Goa flight", date: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10), notes: "Indigo 6E-541" },
      { id: rid("rs"), place: "Anjuna hostel check-in", date: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10) },
      { id: rid("rs"), place: "Vagator beach day", date: new Date(Date.now() + 9 * 86400000).toISOString().slice(0, 10) },
      { id: rid("rs"), place: "Old Goa heritage walk", date: new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10) },
      { id: rid("rs"), place: "Return flight", date: new Date(Date.now() + 12 * 86400000).toISOString().slice(0, 10) },
    ],
  };

  const memberIds = trip.members.map((m) => m.userId);
  const expenses: Expense[] = [
    { id: "e1", tripId, amount: 8400, description: "Flights", paidBy: currentUser.id, splitBetween: memberIds, category: "travel", createdAt: new Date(Date.now() - 4 * 86400000).toISOString() },
    { id: "e2", tripId, amount: 3200, description: "Beach shack dinner", paidBy: aarav.id, splitBetween: memberIds, category: "food", createdAt: new Date(Date.now() - 3 * 86400000).toISOString() },
    { id: "e3", tripId, amount: 6000, description: "Hostel night 1", paidBy: meera.id, splitBetween: memberIds, category: "stay", createdAt: new Date(Date.now() - 2 * 86400000).toISOString() },
    { id: "e4", tripId, amount: 1200, description: "Scooter rentals", paidBy: kabir.id, splitBetween: memberIds, category: "travel", createdAt: new Date(Date.now() - 1 * 86400000).toISOString() },
  ];

  const checklist: ChecklistItem[] = [
    { id: "c1", tripId, text: "Book return flights", assignedTo: currentUser.id, done: true, createdAt: new Date().toISOString() },
    { id: "c2", tripId, text: "Pack sunscreen & meds", assignedTo: meera.id, done: false, createdAt: new Date().toISOString() },
    { id: "c3", tripId, text: "Confirm hostel check-in", assignedTo: aarav.id, done: false, createdAt: new Date().toISOString() },
    { id: "c4", tripId, text: "Carry govt. ID copies", done: false, createdAt: new Date().toISOString() },
  ];

  const sharedChecklist: SharedChecklistItem[] = DEFAULT_SHARED_ITEMS.map((it) => ({
    id: rid("sc"),
    tripId,
    text: it.text,
    emoji: it.emoji,
    tickedBy: it.text === "Phone charger" ? [currentUser.id, aarav.id] : [],
    createdAt: new Date().toISOString(),
  }));

  return {
    user: currentUser,
    users: [currentUser, aarav, meera, kabir],
    trips: [trip],
    expenses,
    checklist,
    sharedChecklist,
  };
}

function load(): DB {
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<DB>;
    return { ...EMPTY, ...parsed, sharedChecklist: parsed.sharedChecklist ?? [] };
  } catch {
    return EMPTY;
  }
}

function save(db: DB) {
  if (typeof window === "undefined") return;
  localStorage.setItem(LS_KEY, JSON.stringify(db));
}

export function tripStatus(t: Trip): TripStatus {
  if (t.status) return t.status;
  const today = new Date().toISOString().slice(0, 10);
  if (t.endDate && t.endDate < today) return "completed";
  if (t.startDate && t.startDate > today) return "upcoming";
  return "current";
}

type Ctx = {
  db: DB;
  login: (email: string, name?: string) => User;
  logout: () => void;
  updateProfile: (patch: Partial<User>) => void;
  createTrip: (data: { name: string; destination: string; startDate: string; endDate: string; privacy: "private" | "public"; route?: RouteStop[] }) => Promise<Trip>;
  updateTrip: (tripId: string, data: Partial<Trip>) => void;
  joinTrip: (code: string) => Promise<Trip | null>;
  addMember: (tripId: string, name: string, email: string) => void;
  removeMember: (tripId: string, userId: string) => void;
  transferCaptain: (tripId: string, newCaptainId: string) => void;
  endTrip: (tripId: string) => void;
  addExpense: (e: Omit<Expense, "id" | "createdAt">) => Promise<void>;
  deleteExpense: (id: string) => void;
  addChecklistItem: (i: Omit<ChecklistItem, "id" | "createdAt" | "done">) => void;
  toggleChecklist: (id: string) => void;
  removeChecklist: (id: string) => void;
  addSharedItem: (tripId: string, text: string, emoji?: string) => void;
  updateSharedItem: (id: string, patch: { text?: string; emoji?: string }) => void;
  removeSharedItem: (id: string) => void;
  toggleSharedTick: (id: string, userId: string) => void;
  archiveTrip: (id: string) => void;
  deleteTrip: (id: string) => Promise<void>;
};

const StoreCtx = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<DB>(() => load());

  useEffect(() => {
    save(db);
  }, [db]);

  const [firebaseToken, setFirebaseToken] = useState<string | null>(null);

  useEffect(() => {
    // Automatically update token in localStorage when Firebase refreshes it
    const unsubscribe = onIdTokenChanged(auth, async (user) => {
      if (user) {
        const token = await user.getIdToken();
        localStorage.setItem("tripbuddy_token", token);
        setFirebaseToken(token);
      } else {
        localStorage.removeItem("tripbuddy_token");
        setFirebaseToken(null);
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const fetchBackendData = async () => {
      const token = localStorage.getItem("tripbuddy_token");
      if (!token || !db.user) return;
      
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/trips`, {
          headers: { "Authorization": `Bearer ${token}` }
        });
        if (res.ok) {
          const rawTrips = await res.json();
          const mappedTrips = rawTrips.map((t: any) => ({
            id: t._id || t.id,
            name: t.name,
            destination: t.destination,
            startDate: t.startDate || "",
            endDate: t.endDate || "",
            privacy: t.privacy || "private",
            inviteCode: t.inviteCode || "",
            createdBy: t.captainId || t.createdBy,
            members: t.members.map((m: any) => {
              const u = m.userId || {};
              const email = u.email || m.email || "unknown@example.com";
              return {
                userId: u._id || m.userId || u,
                name: u.displayName || m.name || "Unknown",
                role: m.role || "member",
                avatarColor: m.avatarColor || `hsl(${email.length * 10 % 360}, 70%, 50%)`,
              };
            }),
            route: t.route || []
          }));

          // Fetch expenses for all trips
          const allExpenses: any[] = [];
          for (const t of mappedTrips) {
            const expRes = await fetch(`${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/trips/${t.id}/expenses`, {
              headers: { "Authorization": `Bearer ${token}` }
            });
            if (expRes.ok) {
              const rawExp = await expRes.json();
              allExpenses.push(...rawExp.map((e: any) => ({
                id: e._id || e.id,
                tripId: e.tripId,
                amount: e.amount,
                description: e.description,
                category: e.category,
                paidBy: e.paidBy?._id || e.paidBy,
                splitBetween: Array.isArray(e.splitBetween) ? e.splitBetween.map((s: any) => s.userId?._id || s.userId || s) : [],
                createdAt: e.createdAt,
              })));
            }
          }
          setDb(prev => ({ ...prev, trips: mappedTrips, expenses: allExpenses }));
        } else if (res.status === 401) {
          localStorage.removeItem("tripbuddy_token");
        }
      } catch (e) {
        console.error("Failed to fetch from backend", e);
      }
    };
    
    fetchBackendData();
  }, [db.user?.id, firebaseToken]);

  const value = useMemo<Ctx>(() => ({
    db,
    login(email, name) {
      const existing = db.user;
      if (existing && existing.email === email) return existing;
      const displayName = name || email.split("@")[0].replace(/[^a-zA-Z]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) || "Traveler";
      const user: User = {
        id: rid("u"),
        name: displayName,
        email,
        avatarColor: randomColor(email),
      };
      setDb(prev => ({ ...prev, user }));
      return user;
    },
    logout() {
      setDb(EMPTY);
      if (typeof window !== "undefined") localStorage.removeItem(LS_KEY);
    },
    updateProfile(patch) {
      setDb((d) => (d.user ? { ...d, user: { ...d.user, ...patch } } : d));
    },
    async createTrip(data) {
      const u = db.user!;
      const token = localStorage.getItem("tripbuddy_token");
      const newCode = makeCode();
      
      let finalTrip: Trip | null = null;

      if (token) {
        try {
          const res = await fetch(`${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/trips`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
            body: JSON.stringify({ name: data.name, destination: data.destination, startDate: data.startDate, endDate: data.endDate, inviteCode: newCode })
          });
          
          if (res.ok) {
            const backendTrip = await res.json();
            finalTrip = {
              id: backendTrip._id || backendTrip.id,
              name: backendTrip.name,
              destination: backendTrip.destination,
              startDate: backendTrip.startDate || "",
              endDate: backendTrip.endDate || "",
              privacy: backendTrip.privacy || "private",
              inviteCode: backendTrip.inviteCode || newCode,
              createdBy: backendTrip.captainId || backendTrip.createdBy,
              members: [{ userId: u.id, name: u.name, role: "captain", avatarColor: u.avatarColor }],
              route: data.route?.length ? data.route : undefined,
            };
          }
        } catch (e) {
          console.error("Failed to create trip on backend", e);
        }
      }

      // Fallback if backend fails
      if (!finalTrip) {
        finalTrip = {
          id: rid("t"),
          name: data.name,
          destination: data.destination,
          startDate: data.startDate,
          endDate: data.endDate,
          privacy: data.privacy,
          inviteCode: newCode,
          createdBy: u.id,
          members: [{ userId: u.id, name: u.name, role: "captain", avatarColor: u.avatarColor }],
          route: data.route?.length ? data.route : undefined,
        };
      }

      const trip = finalTrip;

      // Seed shared essentials so the new trip isn't empty.
      const shared: SharedChecklistItem[] = DEFAULT_SHARED_ITEMS.map((it) => ({
        id: rid("sc"),
        tripId: trip.id,
        text: it.text,
        emoji: it.emoji,
        tickedBy: [],
        createdAt: new Date().toISOString(),
      }));
      setDb((d) => ({ ...d, trips: [trip, ...d.trips], sharedChecklist: [...d.sharedChecklist, ...shared] }));
      
      return trip;
    },
    async joinTrip(code) {
      const token = localStorage.getItem("tripbuddy_token");
      if (!token) return null;
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/trips/join`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
          body: JSON.stringify({ inviteCode: code })
        });
        const trip = await res.json();
        if (trip.message) {
          console.error(trip.message);
          return null;
        }

        const mappedTrip = {
          id: trip._id || trip.id,
          name: trip.name,
          destination: trip.destination,
          startDate: trip.startDate || "",
          endDate: trip.endDate || "",
          privacy: trip.privacy || "private",
          inviteCode: trip.inviteCode || "",
          createdBy: trip.captainId || trip.createdBy,
          members: trip.members.map((m: any) => {
            const u = m.userId || {};
            const email = u.email || m.email || "unknown@example.com";
            return {
              userId: u._id || m.userId || u,
              name: u.displayName || m.name || "Unknown",
              role: m.role || "member",
              avatarColor: m.avatarColor || `hsl(${email.length * 10 % 360}, 70%, 50%)`,
            };
          }),
          route: trip.route || []
        };

        setDb((d) => {
          const exists = d.trips.find(t => t.id === mappedTrip.id);
          if (exists) return d;
          return { ...d, trips: [...d.trips, mappedTrip] };
        });

        return mappedTrip;
      } catch (e) {
        console.error(e);
        return null;
      }
    },
    updateTrip(tripId, data) {
      setDb((d) => ({
        ...d,
        trips: d.trips.map((t) => (t.id === tripId ? { ...t, ...data } : t)),
      }));
      // Optional: Sync with backend
    },
    addMember(tripId, name, email) {
      setDb((d) => {
        const newUser: User = { id: rid("u"), name, email, avatarColor: randomColor(email) };
        return {
          ...d,
          users: [...d.users, newUser],
          trips: d.trips.map((t) =>
            t.id === tripId
              ? { ...t, members: [...t.members, { userId: newUser.id, name, role: "member", avatarColor: newUser.avatarColor }] }
              : t,
          ),
        };
      });
    },
    removeMember(tripId, userId) {
      setDb((d) => ({
        ...d,
        trips: d.trips.map((t) => (t.id === tripId ? { ...t, members: t.members.filter((m) => m.userId !== userId) } : t)),
      }));
    },
    transferCaptain(tripId, newCaptainId) {
      setDb((d) => ({
        ...d,
        trips: d.trips.map((t) =>
          t.id === tripId
            ? {
                ...t,
                members: t.members.map((m) =>
                  m.userId === newCaptainId
                    ? { ...m, role: "captain" }
                    : m.role === "captain"
                      ? { ...m, role: "member" }
                      : m,
                ),
              }
            : t,
        ),
      }));
    },
    endTrip(tripId) {
      setDb((d) => ({
        ...d,
        trips: d.trips.map((t) =>
          t.id === tripId ? { ...t, status: "completed", endedAt: new Date().toISOString() } : t,
        ),
      }));
    },
    async addExpense(e) {
      const eId = rid("e");
      const eDate = new Date().toISOString();
      setDb((d) => ({
        ...d,
        expenses: [{ ...e, id: eId, createdAt: eDate }, ...d.expenses],
      }));

      const token = localStorage.getItem("tripbuddy_token");
      if (token) {
        try {
          await fetch(`${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/trips/${e.tripId}/expenses`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
            body: JSON.stringify(e)
          });
        } catch(err) {
          console.error("Failed to add expense on backend", err);
        }
      }
    },
    deleteExpense(id) {
      setDb((d) => ({ ...d, expenses: d.expenses.filter((e) => e.id !== id) }));
    },
    addChecklistItem(i) {
      setDb((d) => ({
        ...d,
        checklist: [
          ...d.checklist,
          { ...i, id: rid("c"), done: false, createdAt: new Date().toISOString() },
        ],
      }));
    },
    toggleChecklist(id) {
      setDb((d) => ({ ...d, checklist: d.checklist.map((c) => (c.id === id ? { ...c, done: !c.done } : c)) }));
    },
    removeChecklist(id) {
      setDb((d) => ({ ...d, checklist: d.checklist.filter((c) => c.id !== id) }));
    },
    addSharedItem(tripId, text, emoji) {
      setDb((d) => ({
        ...d,
        sharedChecklist: [
          ...d.sharedChecklist,
          { id: rid("sc"), tripId, text, emoji, tickedBy: [], createdAt: new Date().toISOString() },
        ],
      }));
    },
    updateSharedItem(id, patch) {
      setDb((d) => ({
        ...d,
        sharedChecklist: d.sharedChecklist.map((s) => (s.id === id ? { ...s, ...patch } : s)),
      }));
    },
    removeSharedItem(id) {
      setDb((d) => ({ ...d, sharedChecklist: d.sharedChecklist.filter((s) => s.id !== id) }));
    },
    toggleSharedTick(id, userId) {
      setDb((d) => ({
        ...d,
        sharedChecklist: d.sharedChecklist.map((s) =>
          s.id === id
            ? {
                ...s,
                tickedBy: s.tickedBy.includes(userId)
                  ? s.tickedBy.filter((u) => u !== userId)
                  : [...s.tickedBy, userId],
              }
            : s,
        ),
      }));
    },
    archiveTrip(id) {
      // Feature removed
    },
    async deleteTrip(id) {
      // Remove locally immediately for snappy UI
      setDb((d) => ({
        ...d,
        trips: d.trips.filter((t) => t.id !== id),
        expenses: d.expenses.filter((e) => e.tripId !== id),
        checklist: d.checklist.filter((c) => c.tripId !== id),
        sharedChecklist: d.sharedChecklist.filter((sc) => sc.tripId !== id),
      }));

      // Call backend
      const token = localStorage.getItem("tripbuddy_token");
      if (token) {
        try {
          await fetch(`${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/trips/${id}`, {
            method: "DELETE",
            headers: { "Authorization": `Bearer ${token}` }
          });
        } catch (e) {
          console.error("Failed to delete trip on backend", e);
        }
      }
    },
  }), [db]);

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreCtx);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}

// --- Balance math ---
export function computeBalances(expenses: Expense[]): Record<string, number> {
  const bal: Record<string, number> = {};
  for (const e of expenses) {
    if (e.splitBetween.length === 0) continue;
    const share = e.amount / e.splitBetween.length;
    bal[e.paidBy] = (bal[e.paidBy] || 0) + e.amount;
    for (const uid of e.splitBetween) {
      bal[uid] = (bal[uid] || 0) - share;
    }
  }
  return bal;
}

export function settleUp(balances: Record<string, number>): Array<{ from: string; to: string; amount: number }> {
  const debtors: Array<{ id: string; amt: number }> = [];
  const creditors: Array<{ id: string; amt: number }> = [];
  for (const [id, v] of Object.entries(balances)) {
    if (v < -0.01) debtors.push({ id, amt: -v });
    else if (v > 0.01) creditors.push({ id, amt: v });
  }
  debtors.sort((a, b) => b.amt - a.amt);
  creditors.sort((a, b) => b.amt - a.amt);
  const out: Array<{ from: string; to: string; amount: number }> = [];
  let i = 0, j = 0;
  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].amt, creditors[j].amt);
    out.push({ from: debtors[i].id, to: creditors[j].id, amount: Math.round(pay * 100) / 100 });
    debtors[i].amt -= pay;
    creditors[j].amt -= pay;
    if (debtors[i].amt < 0.01) i++;
    if (creditors[j].amt < 0.01) j++;
  }
  return out;
}

export function formatINR(n: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
}

export function formatDate(dateStr: string) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
