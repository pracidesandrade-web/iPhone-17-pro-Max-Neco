"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createRecurrence } from "@/lib/actions/recurrences";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Icon } from "@/components/icon";

type Option = { id: string; name: string };

export function RecurrenceDialog({
  users,
  categories,
  currentUserId,
  triggerLabel = "Nova recorrência",
}: {
  users: Option[];
  categories: { id: string; name: string; type: string }[];
  currentUserId: string;
  triggerLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const today = new Date().toISOString().slice(0, 10);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    const amountRaw = String(fd.get("amount") ?? "0").replace(/\./g, "").replace(",", ".");

    startTransition(async () => {
      try {
        await createRecurrence({
          description: String(fd.get("description") ?? ""),
          amount: parseFloat(amountRaw) || 0,
          frequency: fd.get("frequency") as any,
          dayOfMonth: Number(fd.get("dayOfMonth") ?? 0) || undefined,
          startDate: String(fd.get("startDate") ?? today),
          scope: fd.get("scope") as any,
          type: fd.get("type") as any,
          userId: String(fd.get("userId") ?? currentUserId),
          categoryId: String(fd.get("categoryId") ?? "") || undefined,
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
        <Button><Icon name="plus" className="h-4 w-4" /> {triggerLabel}</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>{triggerLabel}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="description">Descrição</Label>
            <Input id="description" name="description" placeholder="Ex: Netflix, Condomínio, Academia" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="amount">Valor (R$)</Label>
              <Input id="amount" name="amount" placeholder="0,00" inputMode="decimal" required />
            </div>
            <div className="space-y-1.5">
              <Label>Tipo</Label>
              <Select name="type" defaultValue="EXPENSE">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="EXPENSE">Despesa</SelectItem>
                  <SelectItem value="INCOME">Receita</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Frequência</Label>
              <Select name="frequency" defaultValue="MONTHLY">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="WEEKLY">Semanal</SelectItem>
                  <SelectItem value="MONTHLY">Mensal</SelectItem>
                  <SelectItem value="YEARLY">Anual</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="startDate">Próximo vencimento</Label>
              <Input id="startDate" name="startDate" type="date" defaultValue={today} required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Categoria</Label>
              <Select name="categoryId">
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Escopo</Label>
              <Select name="scope" defaultValue="FAMILY">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="PERSONAL">Pessoal</SelectItem>
                  <SelectItem value="FAMILY">Familiar</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Responsável</Label>
            <Select name="userId" defaultValue={currentUserId}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {users.map((u) => (
                  <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {error && <p className="text-sm text-danger">{error}</p>}
          <Button type="submit" className="w-full" size="lg" disabled={pending}>
            {pending ? "Salvando..." : "Salvar recorrência"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
