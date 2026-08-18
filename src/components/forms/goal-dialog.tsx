"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createGoal } from "@/lib/actions/planning";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Icon } from "@/components/icon";

export function GoalDialog() {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    const targetRaw = String(fd.get("targetAmount") ?? "0").replace(/\./g, "").replace(",", ".");
    const currentRaw = String(fd.get("currentAmount") ?? "0").replace(/\./g, "").replace(",", ".");

    startTransition(async () => {
      try {
        await createGoal({
          name: String(fd.get("name") ?? ""),
          targetAmount: parseFloat(targetRaw) || 0,
          currentAmount: parseFloat(currentRaw) || 0,
          targetDate: String(fd.get("targetDate") ?? "") || undefined,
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
        <Button><Icon name="plus" className="h-4 w-4" /> Nova meta</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Nova meta financeira</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Nome da meta</Label>
            <Input id="name" name="name" placeholder="Ex: Viagem para a praia" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="targetAmount">Valor alvo (R$)</Label>
              <Input id="targetAmount" name="targetAmount" placeholder="0,00" inputMode="decimal" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="currentAmount">Já guardado (R$)</Label>
              <Input id="currentAmount" name="currentAmount" placeholder="0,00" inputMode="decimal" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="targetDate">Data alvo</Label>
              <Input id="targetDate" name="targetDate" type="date" />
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
          {error && <p className="text-sm text-danger">{error}</p>}
          <Button type="submit" className="w-full" size="lg" disabled={pending}>
            {pending ? "Salvando..." : "Salvar meta"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
