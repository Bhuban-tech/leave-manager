import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { MiniCalendar } from "@/components/leave/MiniCalendar";
import { PageTransition } from "@/components/leave/PageTransition";
import { RoleGate } from "@/components/leave/RoleGate";
import { useStore } from "@/lib/mock-store";

export const Route = createFileRoute("/_app/hr/calendar")({
  head: () => ({ meta: [{ title: "Company calendar — LeaveManager" }] }),
  component: () => <RoleGate roles={["HR","ADMIN"]}><Cal /></RoleGate>,
});

function Cal() {
  const { leaves, users } = useStore();
  const ulookup = useMemo(() => Object.fromEntries(users.map(u => [u.id, u])), [users]);
  return (
    <PageTransition>
      <div className="mx-auto max-w-5xl">
        <h1 className="text-2xl font-bold">Company calendar</h1>
        <p className="mt-1 text-sm text-muted-foreground">Every approved & pending leave across the org.</p>
        <div className="mt-5"><MiniCalendar leaves={leaves} users={ulookup} /></div>
      </div>
    </PageTransition>
  );
}