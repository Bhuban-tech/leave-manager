import { Navigate, createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/leave/AppShell";
import { useStore } from "@/lib/mock-store";

export const Route = createFileRoute("/_app")({
  component: ProtectedLayout,
});

function ProtectedLayout() {
  const { currentUser } = useStore();
  if (!currentUser) return <Navigate to="/login" />;
  return <AppShell />;
}