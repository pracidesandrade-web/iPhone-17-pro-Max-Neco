"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createBudget } from "@/lib/actions/planning";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Icon } from "@/components/icon";

export function BudgetDialog({ categories }: { categories: { id: string; name: string; type: string }[] }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const now = new Date();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    const limitRaw = String(fd.get("limitAmount") ?? "0").replace(/\./g, "").replace(",", ".");

    startTransition(async () => {
      try {
        await createBudget({
          categoryId: String(fd.get("categoryId") ?? ""),
          month: Number(fd.get("month") ?? now.getMonth() + 1),
          year: Number(fd.get("year") ?? now.getFullYear()),
          limitAmount: parseFloat(limitRaw) || 0,
          scope: fd.get("scope") as any,
        });
        setOpen(false);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erro ao salvar.");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button><Icon name="plus" className="h-4 w-4" /> Definir orçamento</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Definir limite de orçamento</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Categoria</Label>
            <Select name="categoryId" required>
              <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>
                {categories.filter((c) => c.type === "EXPENSE").map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="limitAmount">Limite mensal (R$)</Label>
              <Input id="limitAmount" name="limitAmount" placeholder="0,00" inputMode="decimal" required />
            </div>
            <div className="space-y-1.5">
              <Label>Escopo</Label>
              <Select name="scope" defaultValue="FAMILY">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="FAMILY">Familiar</SelectItem>
                  <SelectItem value="PERSONAL">Pessoal</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="month">Mês</Label>
              <Input id="month" name="month" type="number" min={1} max={12} defaultValue={now.getMonth() + 1} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="year">Ano</Label>
              <Input id="year" name="year" type="number" defaultValue={now.getFullYear()} required />
            </div>
          </div>
          {error && <p className="text-sm text-danger">{error}</p>}
          <Button type="submit" className="w-full" size="lg" disabled={pending}>
            {pending ? "Salvando..." : "Salvar orçamento"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
