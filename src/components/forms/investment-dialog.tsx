"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createInvestment } from "@/lib/actions/planning";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Icon } from "@/components/icon";

export function InvestmentDialog() {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    const investedRaw = String(fd.get("amountInvested") ?? "0").replace(/\./g, "").replace(",", ".");
    const currentRaw = String(fd.get("currentValue") ?? "0").replace(/\./g, "").replace(",", ".");

    startTransition(async () => {
      try {
        await createInvestment({
          name: String(fd.get("name") ?? ""),
          type: String(fd.get("type") ?? ""),
          institution: String(fd.get("institution") ?? ""),
          amountInvested: parseFloat(investedRaw) || 0,
          currentValue: parseFloat(currentRaw) || 0,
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
        <Button><Icon name="plus" className="h-4 w-4" /> Novo investimento</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Novo investimento</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Nome</Label>
            <Input id="name" name="name" placeholder="Ex: Tesouro Selic, Ações XYZ" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="type">Tipo</Label>
              <Input id="type" name="type" placeholder="Renda fixa, ações, fundos..." />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="institution">Instituição</Label>
              <Input id="institution" name="institution" placeholder="Opcional" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="amountInvested">Valor investido (R$)</Label>
              <Input id="amountInvested" name="amountInvested" placeholder="0,00" inputMode="decimal" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="currentValue">Valor atual (R$)</Label>
              <Input id="currentValue" name="currentValue" placeholder="0,00" inputMode="decimal" required />
            </div>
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
          {error && <p className="text-sm text-danger">{error}</p>}
          <Button type="submit" className="w-full" size="lg" disabled={pending}>
            {pending ? "Salvando..." : "Salvar investimento"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
