"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createAccount } from "@/lib/actions/accounts";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Icon } from "@/components/icon";

export function AccountDialog({ users, currentUserId }: { users: { id: string; name: string }[]; currentUserId: string }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    const balanceRaw = String(fd.get("balance") ?? "0").replace(/\./g, "").replace(",", ".");

    startTransition(async () => {
      try {
        await createAccount({
          name: String(fd.get("name") ?? ""),
          bankName: String(fd.get("bankName") ?? ""),
          agency: String(fd.get("agency") ?? ""),
          accountNumber: String(fd.get("accountNumber") ?? ""),
          type: fd.get("type") as any,
          balance: parseFloat(balanceRaw) || 0,
          isFamily: fd.get("isFamily") === "on",
          ownerId: String(fd.get("ownerId") ?? currentUserId),
          notes: String(fd.get("notes") ?? ""),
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
        <Button><Icon name="plus" className="h-4 w-4" /> Nova conta</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Nova conta bancária</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Nome da conta</Label>
            <Input id="name" name="name" placeholder="Ex: Conta Corrente Itaú" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="bankName">Banco</Label>
              <Input id="bankName" name="bankName" placeholder="Ex: Itaú" />
            </div>
            <div className="space-y-1.5">
              <Label>Tipo</Label>
              <Select name="type" defaultValue="CHECKING">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="CHECKING">Conta corrente</SelectItem>
                  <SelectItem value="SAVINGS">Poupança</SelectItem>
                  <SelectItem value="INVESTMENT">Investimento</SelectItem>
                  <SelectItem value="CASH">Dinheiro/Carteira</SelectItem>
                  <SelectItem value="OTHER">Outra</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="agency">Agência</Label>
              <Input id="agency" name="agency" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="accountNumber">Conta</Label>
              <Input id="accountNumber" name="accountNumber" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="balance">Saldo atual (R$)</Label>
              <Input id="balance" name="balance" placeholder="0,00" inputMode="decimal" />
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
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="isFamily" className="h-4 w-4 rounded border-border" />
            Conta compartilhada com a família
          </label>
          {error && <p className="text-sm text-danger">{error}</p>}
          <Button type="submit" className="w-full" size="lg" disabled={pending}>
            {pending ? "Salvando..." : "Salvar conta"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
