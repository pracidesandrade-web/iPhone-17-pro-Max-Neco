"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { simulateInboundMessage } from "@/lib/actions/whatsapp";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const EXAMPLES = [
  "Gastei 350 no mercado no cartão Nubank",
  "Coloca 120 reais de gasolina hoje",
  "Paguei 8500 da escola",
  "Recebi 25 mil de distribuição da empresa",
  "Tenho que pagar 4300 do condomínio dia 25",
  "Quanto eu gastei este mês?",
  "Apaga o último lançamento que fiz",
];

export function WhatsAppSimulator({ numbers }: { numbers: { phone: string; label: string }[] }) {
  const [pending, startTransition] = useTransition();
  const [text, setText] = useState("");
  const [phone, setPhone] = useState(numbers[0]?.phone ?? "");
  const [log, setLog] = useState<string[]>([]);
  const router = useRouter();

  function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!phone || !text) return;
    const sentText = text;
    setLog((prev) => [...prev, `Você (${phone}): ${sentText}`]);
    setText("");
    startTransition(async () => {
      await simulateInboundMessage({ phone, text: sentText });
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">
        Simulador local: como a conta WhatsApp Business oficial ainda não está conectada com credenciais reais, use este
        simulador para testar o fluxo completo (interpretação → banco de dados → resposta) exatamente como funcionará
        quando o número +55 11 98922-6359 estiver ativo.
      </p>
      <form onSubmit={handleSend} className="flex flex-col sm:flex-row gap-2">
        <div className="w-full sm:w-56">
          <Select value={phone} onValueChange={setPhone}>
            <SelectTrigger><SelectValue placeholder="Número autorizado" /></SelectTrigger>
            <SelectContent>
              {numbers.map((n) => (
                <SelectItem key={n.phone} value={n.phone}>{n.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Digite como se fosse o WhatsApp..." />
        <Button type="submit" disabled={pending || !phone}>{pending ? "Enviando..." : "Enviar"}</Button>
      </form>
      <div className="flex flex-wrap gap-1.5">
        {EXAMPLES.map((ex) => (
          <button
            key={ex}
            type="button"
            onClick={() => setText(ex)}
            className="rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground hover:bg-muted"
          >
            {ex}
          </button>
        ))}
      </div>
      {log.length > 0 && (
        <div className="rounded-xl border border-border bg-muted/40 p-3 space-y-1 max-h-48 overflow-y-auto">
          {log.map((l, i) => (
            <p key={i} className="text-xs text-muted-foreground">{l}</p>
          ))}
        </div>
      )}
    </div>
  );
}
