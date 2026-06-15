import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { MiniCalendar } from "@/components/leave/MiniCalendar";
import { PageTransition } from "@/components/leave/PageTransition";
import { RoleGate } from "@/components/leave/RoleGate";
import { useStore } from "@/lib/mock-store";

export const Route = createFileRoute("/_app/team/calendar")({
  head: () => ({ meta: [{ title: "Team calendar — LeaveManager" }] }),
  component: () => <RoleGate roles={["MANAGER"]}><TeamCalendar /></RoleGate>,
});

function TeamCalendar() {
  const { leaves, users, currentUser } = useStore();
  const teamIds = useMemo(() => users.filter(u => u.managerId === currentUser?.id).map(u => u.id), [users, currentUser]);
  const teamLeaves = useMemo(() => leaves.filter(l => teamIds.includes(l.userId)), [leaves, teamIds]);
  const ulookup = useMemo(() => Object.fromEntries(users.map(u => [u.id, u])), [users]);

  return (
    <PageTransition>
      <div className="mx-auto max-w-5xl">
        <h1 className="text-2xl font-bold">Team calendar</h1>
        <p className="mt-1 text-sm text-muted-foreground">Every leave taken by your direct reports.</p>
        <div className="mt-5"><MiniCalendar leaves={teamLeaves} users={ulookup} /></div>
      </div>
    </PageTransition>
  );
}