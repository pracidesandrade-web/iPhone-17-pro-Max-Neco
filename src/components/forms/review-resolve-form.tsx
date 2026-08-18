"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { resolveReviewItem, dismissReviewItem } from "@/lib/actions/whatsapp";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function ReviewResolveForm({
  reviewItemId,
  categories,
  defaultAmount,
  defaultDescription,
  defaultDate,
}: {
  reviewItemId: string;
  categories: { id: string; name: string; type: string }[];
  defaultAmount?: number;
  defaultDescription?: string;
  defaultDate?: string;
}) {
  const [pending, startTransition] = useTransition();
  const [type, setType] = useState<"EXPENSE" | "INCOME">("EXPENSE");
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    const amountRaw = String(fd.get("amount") ?? "0").replace(/\./g, "").replace(",", ".");

    startTransition(async () => {
      try {
        await resolveReviewItem({
          reviewItemId,
          amount: parseFloat(amountRaw) || 0,
          description: String(fd.get("description") ?? ""),
          categoryId: String(fd.get("categoryId") ?? "") || undefined,
          date: String(fd.get("date") ?? new Date().toISOString().slice(0, 10)),
          type,
        });
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erro ao salvar.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 pt-3 border-t border-border mt-3">
      <div className="grid grid-cols-2 gap-2">
        {(["EXPENSE", "INCOME"] as const).map((t) => (
          <button
            type="button"
            key={t}
            onClick={() => setType(t)}
            className={`rounded-lg border px-2 py-1.5 text-xs font-medium ${type === t ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground"}`}
          >
            {t === "EXPENSE" ? "Despesa" : "Receita"}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label className="text-xs">Valor</Label>
          <Input name="amount" defaultValue={defaultAmount} placeholder="0,00" inputMode="decimal" required />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Data</Label>
          <Input name="date" type="date" defaultValue={defaultDate} required />
        </div>
      </div>
      <div className="space-y-1">
        <Label className="text-xs">Descrição</Label>
        <Input name="description" defaultValue={defaultDescription} required />
      </div>
      <div className="space-y-1">
        <Label className="text-xs">Categoria</Label>
        <Select name="categoryId">
          <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
          <SelectContent>
            {categories.filter((c) => c.type === type).map((c) => (
              <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {error && <p className="text-xs text-danger">{error}</p>}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={pending} className="flex-1">
          {pending ? "Salvando..." : "Confirmar lançamento"}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={pending}
          onClick={() => startTransition(async () => { await dismissReviewItem(reviewItemId); router.refresh(); })}
        >
          Descartar
        </Button>
      </div>
    </form>
  );
}
