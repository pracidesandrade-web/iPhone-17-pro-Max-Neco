"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createCard } from "@/lib/actions/cards";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Icon } from "@/components/icon";

export function CardDialog({ users, currentUserId }: { users: { id: string; name: string }[]; currentUserId: string }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    const limitRaw = String(fd.get("limitAmount") ?? "0").replace(/\./g, "").replace(",", ".");

    startTransition(async () => {
      try {
        await createCard({
          name: String(fd.get("name") ?? ""),
          bankName: String(fd.get("bankName") ?? ""),
          brand: fd.get("brand") as any,
          limitAmount: parseFloat(limitRaw) || 0,
          closingDay: Number(fd.get("closingDay") ?? 1),
          dueDay: Number(fd.get("dueDay") ?? 10),
          isFamily: fd.get("isFamily") === "on",
          ownerId: String(fd.get("ownerId") ?? currentUserId),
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
        <Button><Icon name="plus" className="h-4 w-4" /> Novo cartão</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Novo cartão de crédito</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Nome do cartão</Label>
            <Input id="name" name="name" placeholder="Ex: Nubank Ultravioleta" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="bankName">Banco</Label>
              <Input id="bankName" name="bankName" />
            </div>
            <div className="space-y-1.5">
              <Label>Bandeira</Label>
              <Select name="brand" defaultValue="OUTRA">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="VISA">Visa</SelectItem>
                  <SelectItem value="MASTERCARD">Mastercard</SelectItem>
                  <SelectItem value="ELO">Elo</SelectItem>
                  <SelectItem value="AMEX">Amex</SelectItem>
                  <SelectItem value="HIPERCARD">Hipercard</SelectItem>
                  <SelectItem value="OUTRA">Outra</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="limitAmount">Limite (R$)</Label>
              <Input id="limitAmount" name="limitAmount" placeholder="0,00" inputMode="decimal" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="closingDay">Fechamento</Label>
              <Input id="closingDay" name="closingDay" type="number" min={1} max={31} defaultValue={1} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dueDay">Vencimento</Label>
              <Input id="dueDay" name="dueDay" type="number" min={1} max={31} defaultValue={10} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Titular</Label>
            <Select name="ownerId" defaultValue={currentUserId}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {users.map((u) => (
                  <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="isFamily" className="h-4 w-4 rounded border-border" />
            Cartão compartilhado com a família
          </label>
          {error && <p className="text-sm text-danger">{error}</p>}
          <Button type="submit" className="w-full" size="lg" disabled={pending}>
            {pending ? "Salvando..." : "Salvar cartão"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
