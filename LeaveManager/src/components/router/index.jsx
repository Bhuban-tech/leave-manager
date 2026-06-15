import { Navigate, createFileRoute } from "@tanstack/react-router";
import { useStore } from "@/lib/mock-store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "LeaveManager — Enterprise Leave Tracking" },
      { name: "description", content: "Multi-role leave management with approvals, reports and calendars." },
    ],
  }),
  component: Index,
});

function Index() {
  const { currentUser } = useStore();
  return <Navigate to={currentUser ? "/dashboard" : "/login"} />;
}