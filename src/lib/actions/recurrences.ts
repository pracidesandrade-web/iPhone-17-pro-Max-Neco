"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import type { RecurrenceFrequency, TransactionScope, TransactionType } from "@prisma/client";

async function requireUser() {
  const session = await auth();
  if (!session?.user) throw new Error("Não autenticado");
  return session.user as any as { id: string };
}

export async function createRecurrence(input: {
  description: string;
  amount: number;
  frequency: RecurrenceFrequency;
  dayOfMonth?: number;
  startDate: string;
  scope: TransactionScope;
  type: TransactionType;
  userId: string;
  categoryId?: string;
}) {
  const user = await requireUser();
  const recurrence = await prisma.recurrence.create({
    data: {
      description: input.description,
      amount: input.amount,
      frequency: input.frequency,
      dayOfMonth: input.dayOfMonth,
      startDate: new Date(input.startDate),
      scope: input.scope,
      type: input.type,
      userId: input.userId,
      categoryId: input.categoryId || null,
    },
  });

  await logAudit({ userId: user.id, channel: "WEB", action: "CREATE", entityType: "Recurrence", entityId: recurrence.id, after: input });

  // Gera a próxima ocorrência pendente automaticamente
  const dueDate = new Date(input.startDate);
  await prisma.transaction.create({
    data: {
      type: input.type,
      amount: input.amount,
      description: input.description,
      date: dueDate,
      dueDate,
      status: "PENDING",
      scope: input.scope,
      userId: input.userId,
      createdById: user.id,
      categoryId: input.categoryId || null,
      recurrenceId: recurrence.id,
    },
  });

  revalidatePath("/assinaturas");
  revalidatePath("/contas-a-pagar");
  return recurrence;
}

export async function toggleRecurrence(id: string, active: boolean) {
  const user = await requireUser();
  const recurrence = await prisma.recurrence.update({ where: { id }, data: { active } });
  await logAudit({ userId: user.id, channel: "WEB", action: active ? "ACTIVATE" : "DEACTIVATE", entityType: "Recurrence", entityId: id });
  revalidatePath("/assinaturas");
  return recurrence;
}
