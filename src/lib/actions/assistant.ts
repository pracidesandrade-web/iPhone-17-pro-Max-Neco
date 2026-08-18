"use server";

import { auth } from "@/lib/auth";
import { answerFinancialQuestion } from "@/lib/assistant";

export async function askAssistant(question: string): Promise<string> {
  const session = await auth();
  const user = session?.user as any;
  if (!user) throw new Error("Não autenticado");
  if (!question.trim()) return "Pode repetir a pergunta?";
  return answerFinancialQuestion(question, user.id);
}
