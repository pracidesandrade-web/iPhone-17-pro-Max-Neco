"use client";

import { useRouter } from "next/navigation";
import { Icon } from "@/components/icon";

export function GlobalSearch() {
  const router = useRouter();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const q = (new FormData(form).get("q") as string) ?? "";
        if (q.trim()) router.push(`/busca?q=${encodeURIComponent(q.trim())}`);
      }}
      className="relative"
    >
      <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <input
        name="q"
        placeholder="Buscar: mercado, Nubank, R$ 500, agosto..."
        className="w-full h-10 rounded-[10px] border border-border bg-muted/60 pl-9 pr-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/40 focus:bg-card"
      />
    </form>
  );
}
