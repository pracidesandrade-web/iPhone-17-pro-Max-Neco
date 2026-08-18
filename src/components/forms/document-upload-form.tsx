"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { uploadDocument } from "@/lib/actions/documents";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function DocumentUploadForm({
  transactions,
  onSuccess,
}: {
  transactions: { id: string; description: string }[];
  onSuccess?: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      try {
        await uploadDocument(formData);
        onSuccess?.();
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erro ao enviar.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="file">Arquivo</Label>
        <input
          id="file"
          name="file"
          type="file"
          required
          accept="image/*,application/pdf"
          className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-muted file:px-3 file:py-2 file:text-sm"
        />
      </div>
      <div className="space-y-1.5">
        <Label>Tipo</Label>
        <Select name="type" defaultValue="COMPROVANTE">
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="COMPROVANTE">Comprovante</SelectItem>
            <SelectItem value="BOLETO">Boleto</SelectItem>
            <SelectItem value="RECIBO">Recibo</SelectItem>
            <SelectItem value="CONTRATO">Contrato</SelectItem>
            <SelectItem value="FATURA">Fatura</SelectItem>
            <SelectItem value="EXTRATO">Extrato</SelectItem>
            <SelectItem value="OUTRO">Outro</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label>Relacionar a um lançamento (opcional)</Label>
        <Select name="transactionId">
          <SelectTrigger><SelectValue placeholder="Nenhum" /></SelectTrigger>
          <SelectContent>
            {transactions.map((t) => (
              <SelectItem key={t.id} value={t.id}>{t.description}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {error && <p className="text-sm text-danger">{error}</p>}
      <Button type="submit" className="w-full" size="lg" disabled={pending}>
        {pending ? "Enviando..." : "Enviar"}
      </Button>
    </form>
  );
}
