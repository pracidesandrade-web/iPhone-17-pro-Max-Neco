import { AssistantChat } from "@/components/forms/assistant-chat";

export default function AssistentePage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Inteligência Financeira</h1>
        <p className="text-sm text-muted-foreground">Assistente Financeiro Familiar — respostas sempre baseadas nos seus dados reais.</p>
      </div>
      <AssistantChat />
    </div>
  );
}
