"use client";

import { useState, useRef, useTransition, useEffect } from "react";
import { askAssistant } from "@/lib/actions/assistant";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Icon } from "@/components/icon";
import { cn } from "@/lib/utils";

type ChatMessage = { role: "user" | "assistant"; text: string };

const SUGGESTIONS = [
  "Onde estou gastando mais?",
  "Quem da família gastou mais este mês?",
  "Quanto estamos economizando?",
  "Compara este mês com o anterior",
  "Quanto vou ter disponível em 30 dias?",
  "Qual nossa média mensal de gastos?",
];

export function AssistantChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "assistant", text: "Olá! Sou o Assistente Financeiro Familiar. Minhas respostas vêm sempre dos seus dados reais cadastrados na plataforma. O que você quer saber?" },
  ]);
  const [input, setInput] = useState("");
  const [pending, startTransition] = useTransition();
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function send(question: string) {
    if (!question.trim()) return;
    setMessages((prev) => [...prev, { role: "user", text: question }]);
    setInput("");
    startTransition(async () => {
      const answer = await askAssistant(question);
      setMessages((prev) => [...prev, { role: "assistant", text: answer }]);
    });
  }

  return (
    <div className="flex flex-col h-[calc(100vh-13rem)] lg:h-[calc(100vh-10rem)]">
      <div className="flex-1 overflow-y-auto space-y-3 pb-4">
        {messages.map((m, i) => (
          <div key={i} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
            <div
              className={cn(
                "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-line",
                m.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"
              )}
            >
              {m.text}
            </div>
          </div>
        ))}
        {pending && (
          <div className="flex justify-start">
            <div className="rounded-2xl bg-muted px-4 py-2.5 text-sm text-muted-foreground flex items-center gap-2">
              <Icon name="loader-2" className="h-3.5 w-3.5 animate-spin" /> pensando...
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {messages.length <= 1 && (
        <div className="flex flex-wrap gap-1.5 pb-3">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              onClick={() => send(s)}
              className="rounded-full border border-border px-3 py-1.5 text-xs text-muted-foreground hover:bg-muted"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="flex gap-2 border-t border-border pt-3"
      >
        <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Pergunte sobre suas finanças..." />
        <Button type="submit" size="icon" disabled={pending}>
          <Icon name="sparkles" className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
}
