import { useStore } from "@/lib/store";
import { Navigate } from "@tanstack/react-router";
import type { ReactNode } from "react";

export function RequireAuth({ children }: { children: ReactNode }) {
  const { db } = useStore();
  if (!db.user) return <Navigate to="/auth" />;
  return <>{children}</>;
}
