"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createAsset, createLiability } from "@/lib/actions/planning";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Icon } from "@/components/icon";

const ASSET_CATEGORIES = [
  { value: "IMOVEL", label: "Imóvel" },
  { value: "VEICULO", label: "Veículo" },
  { value: "EMPRESA", label: "Empresa" },
  { value: "INVESTIMENTO", label: "Investimento" },
  { value: "DINHEIRO", label: "Dinheiro" },
  { value: "CONTA", label: "Conta" },
  { value: "PARTICIPACAO", label: "Participação societária" },
  { value: "OUTRO", label: "Outro ativo" },
];

const LIABILITY_CATEGORIES = [
  { value: "FINANCIAMENTO", label: "Financiamento" },
  { value: "EMPRESTIMO", label: "Empréstimo" },
  { value: "CARTAO", label: "Cartão" },
  { value: "DIVIDA", label: "Dívida" },
  { value: "OBRIGACAO", label: "Obrigação" },
];

export function AssetDialog() {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    const valueRaw = String(fd.get("value") ?? "0").replace(/\./g, "").replace(",", ".");

    startTransition(async () => {
      try {
        await createAsset({
          name: String(fd.get("name") ?? ""),
          category: fd.get("category") as any,
          value: parseFloat(valueRaw) || 0,
          scope: fd.get("scope") as any,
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
        <Button><Icon name="plus" className="h-4 w-4" /> Novo ativo</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Novo ativo</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Nome</Label>
            <Input id="name" name="name" placeholder="Ex: Apartamento, Carro, Ações XPTO" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Categoria</Label>
              <Select name="category" defaultValue="OUTRO">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {ASSET_CATEGORIES.map((c) => (<SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="value">Valor (R$)</Label>
              <Input id="value" name="value" placeholder="0,00" inputMode="decimal" required />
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
            {pending ? "Salvando..." : "Salvar ativo"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function LiabilityDialog({ triggerLabel = "Novo passivo" }: { triggerLabel?: string }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    const valueRaw = String(fd.get("value") ?? "0").replace(/\./g, "").replace(",", ".");
    const monthlyRaw = String(fd.get("monthlyPayment") ?? "").replace(/\./g, "").replace(",", ".");

    startTransition(async () => {
      try {
        await createLiability({
          name: String(fd.get("name") ?? ""),
          category: fd.get("category") as any,
          value: parseFloat(valueRaw) || 0,
          monthlyPayment: monthlyRaw ? parseFloat(monthlyRaw) : undefined,
          scope: fd.get("scope") as any,
          dueDate: String(fd.get("dueDate") ?? "") || undefined,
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
        <Button variant="outline"><Icon name="plus" className="h-4 w-4" /> {triggerLabel}</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>{triggerLabel}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Nome</Label>
            <Input id="name" name="name" placeholder="Ex: Financiamento do carro" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Categoria</Label>
              <Select name="category" defaultValue="DIVIDA">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {LIABILITY_CATEGORIES.map((c) => (<SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="value">Saldo devedor (R$)</Label>
              <Input id="value" name="value" placeholder="0,00" inputMode="decimal" required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="monthlyPayment">Parcela mensal (R$)</Label>
              <Input id="monthlyPayment" name="monthlyPayment" placeholder="Opcional" inputMode="decimal" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dueDate">Vencimento</Label>
              <Input id="dueDate" name="dueDate" type="date" />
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
            {pending ? "Salvando..." : "Salvar"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
