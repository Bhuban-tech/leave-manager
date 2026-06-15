import { Navigate } from "@tanstack/react-router";
import { useStore } from "@/lib/mock-store";

export function RoleGate({ roles, children }) {
  const { currentUser } = useStore();
  if (!currentUser) return <Navigate to="/login" />;
  if (!roles.includes(currentUser.role)) return <Navigate to="/unauthorized" />;
  return <>{children}</>;
}