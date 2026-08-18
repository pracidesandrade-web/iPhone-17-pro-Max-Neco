"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createTransaction, updateTransaction, type TransactionInput } from "@/lib/actions/transactions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Option = { id: string; name: string };

export function TransactionForm({
  users,
  categories,
  accounts,
  cards,
  defaultType = "EXPENSE",
  defaultScope = "PERSONAL",
  defaultStatus = "PAID",
  currentUserId,
  onSuccess,
  editing,
}: {
  users: Option[];
  categories: { id: string; name: string; type: string }[];
  accounts: Option[];
  cards: Option[];
  defaultType?: "EXPENSE" | "INCOME" | "TRANSFER";
  defaultScope?: "PERSONAL" | "FAMILY";
  defaultStatus?: "PAID" | "PENDING";
  currentUserId: string;
  onSuccess?: () => void;
  editing?: { id: string } & Partial<TransactionInput>;
}) {
  const router = useRouter();
  const [type, setType] = useState<"EXPENSE" | "INCOME" | "TRANSFER">(editing?.type ?? defaultType);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const today = new Date().toISOString().slice(0, 10);
  const filteredCategories = categories.filter((c) => c.type === (type === "INCOME" ? "INCOME" : "EXPENSE"));

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    const amountRaw = String(fd.get("amount") ?? "0").replace(/\./g, "").replace(",", ".");

    const input: TransactionInput = {
      type,
      amount: parseFloat(amountRaw) || 0,
      description: String(fd.get("description") ?? ""),
      establishment: String(fd.get("establishment") ?? ""),
      date: String(fd.get("date") ?? today),
      dueDate: String(fd.get("dueDate") ?? "") || undefined,
      status: fd.get("status") as any,
      scope: fd.get("scope") as any,
      paymentMethod: (String(fd.get("paymentMethod") ?? "") || undefined) as any,
      notes: String(fd.get("notes") ?? ""),
      userId: String(fd.get("userId") ?? currentUserId),
      categoryId: String(fd.get("categoryId") ?? "") || undefined,
      accountId: String(fd.get("accountId") ?? "") || undefined,
      toAccountId: String(fd.get("toAccountId") ?? "") || undefined,
      cardId: String(fd.get("cardId") ?? "") || undefined,
    };

    if (!input.description || !input.amount) {
      setError("Preencha ao menos a descrição e o valor.");
      return;
    }

    startTransition(async () => {
      try {
        if (editing?.id) {
          await updateTransaction(editing.id, input);
        } else {
          await createTransaction(input);
        }
        onSuccess?.();
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erro ao salvar.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        {(["EXPENSE", "INCOME", "TRANSFER"] as const).map((t) => (
          <button
            type="button"
            key={t}
            onClick={() => setType(t)}
            className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
              type === t ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-muted"
            }`}
          >
            {t === "EXPENSE" ? "Despesa" : t === "INCOME" ? "Receita" : "Transferência"}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5 col-span-2 sm:col-span-1">
          <Label htmlFor="amount">Valor (R$)</Label>
          <Input id="amount" name="amount" defaultValue={editing?.amount as any} placeholder="0,00" inputMode="decimal" required />
        </div>
        <div className="space-y-1.5 col-span-2 sm:col-span-1">
          <Label htmlFor="date">Data</Label>
          <Input id="date" name="date" type="date" defaultValue={editing?.date ?? today} required />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="description">Descrição</Label>
        <Input id="description" name="description" defaultValue={editing?.description} placeholder="Ex: Supermercado" required />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="establishment">Estabelecimento</Label>
          <Input id="establishment" name="establishment" defaultValue={editing?.establishment} placeholder="Opcional" />
        </div>
        <div className="space-y-1.5">
          <Label>Categoria</Label>
          <Select name="categoryId" defaultValue={editing?.categoryId}>
            <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
            <SelectContent>
              {filteredCategories.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label>Responsável</Label>
          <Select name="userId" defaultValue={editing?.userId ?? currentUserId}>
            <SelectTrigger><SelectValue placeholder="Quem lançou" /></SelectTrigger>
            <SelectContent>
              {users.map((u) => (
                <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Escopo</Label>
          <Select name="scope" defaultValue={editing?.scope ?? defaultScope}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="PERSONAL">Pessoal</SelectItem>
              <SelectItem value="FAMILY">Familiar</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label>{type === "TRANSFER" ? "Conta de origem" : "Conta"}</Label>
          <Select name="accountId" defaultValue={editing?.accountId}>
            <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
            <SelectContent>
              {accounts.map((a) => (
                <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {type === "TRANSFER" ? (
          <div className="space-y-1.5">
            <Label>Conta de destino</Label>
            <Select name="toAccountId" defaultValue={editing?.toAccountId}>
              <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>
                {accounts.map((a) => (
                  <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : (
          <div className="space-y-1.5">
            <Label>Cartão</Label>
            <Select name="cardId" defaultValue={editing?.cardId}>
              <SelectTrigger><SelectValue placeholder="Se pago no cartão" /></SelectTrigger>
              <SelectContent>
                {cards.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <Label>Forma de pagamento</Label>
          <Select name="paymentMethod" defaultValue={editing?.paymentMethod}>
            <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="CASH">Dinheiro</SelectItem>
              <SelectItem value="DEBIT">Débito</SelectItem>
              <SelectItem value="CREDIT">Crédito</SelectItem>
              <SelectItem value="PIX">Pix</SelectItem>
              <SelectItem value="BANK_TRANSFER">Transferência</SelectItem>
              <SelectItem value="BOLETO">Boleto</SelectItem>
              <SelectItem value="OTHER">Outro</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Status</Label>
          <Select name="status" defaultValue={editing?.status ?? defaultStatus}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="PAID">Pago/Recebido</SelectItem>
              <SelectItem value="PENDING">Pendente</SelectItem>
              <SelectItem value="OVERDUE">Atrasado</SelectItem>
              <SelectItem value="CANCELED">Cancelado</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="dueDate">Vencimento</Label>
          <Input id="dueDate" name="dueDate" type="date" defaultValue={editing?.dueDate} />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="notes">Observações</Label>
        <Textarea id="notes" name="notes" defaultValue={editing?.notes} rows={2} />
      </div>

      {error && <p className="text-sm text-danger">{error}</p>}

      <Button type="submit" className="w-full" size="lg" disabled={pending}>
        {pending ? "Salvando..." : editing ? "Salvar alterações" : "Salvar lançamento"}
      </Button>
    </form>
  );
}
