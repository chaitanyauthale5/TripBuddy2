export type User = {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
  upi?: string;
};

export type Member = {
  userId: string;
  name: string;
  role: "captain" | "member";
  avatarColor: string;
};

export type ExpenseCategory = "travel" | "food" | "stay" | "activity" | "shopping" | "other";

export type Expense = {
  id: string;
  tripId: string;
  amount: number;
  description: string;
  paidBy: string;
  splitBetween: string[];
  category: ExpenseCategory;
  notes?: string;
  createdAt: string;
};

export type ChecklistItem = {
  id: string;
  tripId: string;
  text: string;
  assignedTo?: string;
  done: boolean;
  createdAt: string;
};

/**
 * Shared checklist = captain-managed template (towel, brush, shoes…).
 * Each member ticks it off individually, so we store ticks per user.
 */
export type SharedChecklistItem = {
  id: string;
  tripId: string;
  text: string;
  emoji?: string;
  tickedBy: string[]; // userIds who marked it packed
  createdAt: string;
};

export type RouteStop = {
  id: string;
  place: string;
  date?: string;
  notes?: string;
};

export type TripStatus = "upcoming" | "current" | "completed";

export type Trip = {
  id: string;
  name: string;
  destination: string;
  startDate: string;
  endDate: string;
  privacy: "private" | "public";
  inviteCode: string;
  createdBy: string;
  members: Member[];
  route?: RouteStop[];
  /** Manual override; when undefined we derive from dates. */
  status?: TripStatus;
  endedAt?: string;
  archived?: boolean;
};
