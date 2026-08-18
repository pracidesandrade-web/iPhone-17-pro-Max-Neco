"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createInstallmentPurchase } from "@/lib/actions/transactions";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Icon } from "@/components/icon";

type Option = { id: string; name: string };

export function InstallmentDialog({
  users,
  cards,
  categories,
  currentUserId,
}: {
  users: Option[];
  cards: Option[];
  categories: { id: string; name: string; type: string }[];
  currentUserId: string;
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
    const totalRaw = String(fd.get("totalAmount") ?? "0").replace(/\./g, "").replace(",", ".");

    startTransition(async () => {
      try {
        await createInstallmentPurchase({
          description: String(fd.get("description") ?? ""),
          totalAmount: parseFloat(totalRaw) || 0,
          installmentsCount: Number(fd.get("installmentsCount") ?? 1),
          startDate: String(fd.get("startDate") ?? today),
          userId: String(fd.get("userId") ?? currentUserId),
          cardId: String(fd.get("cardId") ?? "") || undefined,
          categoryId: String(fd.get("categoryId") ?? "") || undefined,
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
        <Button><Icon name="plus" className="h-4 w-4" /> Nova compra parcelada</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Nova compra parcelada</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="description">Descrição</Label>
            <Input id="description" name="description" placeholder="Ex: Televisão" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="totalAmount">Valor total (R$)</Label>
              <Input id="totalAmount" name="totalAmount" placeholder="0,00" inputMode="decimal" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="installmentsCount">Número de parcelas</Label>
              <Input id="installmentsCount" name="installmentsCount" type="number" min={2} defaultValue={10} required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="startDate">1ª parcela</Label>
              <Input id="startDate" name="startDate" type="date" defaultValue={today} required />
            </div>
            <div className="space-y-1.5">
              <Label>Cartão</Label>
              <Select name="cardId">
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {cards.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Categoria</Label>
              <Select name="categoryId">
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {categories.filter((c) => c.type === "EXPENSE").map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Escopo</Label>
              <Select name="scope" defaultValue="PERSONAL">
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
            {pending ? "Salvando..." : "Criar parcelas"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
