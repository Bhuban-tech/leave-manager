import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { MiniCalendar } from "@/components/leave/MiniCalendar";
import { PageTransition } from "@/components/leave/PageTransition";
import { useStore } from "@/lib/mock-store";

export const Route = createFileRoute("/_app/leaves/calendar")({
  head: () => ({ meta: [{ title: "My calendar — LeaveManager" }] }),
  component: () => {
    const { leaves, currentUser, users } = useStore();
    const my = useMemo(() => leaves.filter(l => l.userId === currentUser?.id), [leaves, currentUser]);
    const ulookup = useMemo(() => Object.fromEntries(users.map(u => [u.id, u])), [users]);
    return (
      <PageTransition>
        <div className="mx-auto max-w-5xl">
          <h1 className="text-2xl font-bold">My calendar</h1>
          <p className="mt-1 text-sm text-muted-foreground">Your approved and pending leaves at a glance.</p>
          <div className="mt-5"><MiniCalendar leaves={my} users={ulookup} /></div>
        </div>
      </PageTransition>
    );
  },
});