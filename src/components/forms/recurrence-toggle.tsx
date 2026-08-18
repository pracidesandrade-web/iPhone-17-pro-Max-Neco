"use client";

import { useTransition } from "react";
import { toggleRecurrence } from "@/lib/actions/recurrences";
import { Switch } from "@/components/ui/switch";

export function RecurrenceToggle({ id, active }: { id: string; active: boolean }) {
  const [pending, startTransition] = useTransition();
  return (
    <Switch
      checked={active}
      disabled={pending}
      onCheckedChange={(checked) => startTransition(async () => { await toggleRecurrence(id, checked); })}
    />
  );
}
