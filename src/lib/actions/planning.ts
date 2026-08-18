"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import type { TransactionScope, GoalStatus, AssetCategory, LiabilityCategory } from "@prisma/client";

async function requireUser() {
  const session = await auth();
  if (!session?.user) throw new Error("Não autenticado");
  return session.user as any as { id: string };
}

export async function createBudget(input: { categoryId: string; month: number; year: number; limitAmount: number; scope: TransactionScope; userId?: string }) {
  const user = await requireUser();
  const budget = await prisma.budget.upsert({
    where: { categoryId_month_year_userId: { categoryId: input.categoryId, month: input.month, year: input.year, userId: input.userId ?? null as any } },
    update: { limitAmount: input.limitAmount, scope: input.scope },
    create: { ...input, userId: input.userId || null },
  });
  await logAudit({ userId: user.id, channel: "WEB", action: "UPSERT", entityType: "Budget", entityId: budget.id, after: input });
  revalidatePath("/orcamento");
  return budget;
}

export async function createGoal(input: { name: string; targetAmount: number; currentAmount: number; targetDate?: string; scope: TransactionScope; userId?: string; notes?: string }) {
  const user = await requireUser();
  const goal = await prisma.goal.create({
    data: {
      name: input.name,
      targetAmount: input.targetAmount,
      currentAmount: input.currentAmount,
      targetDate: input.targetDate ? new Date(input.targetDate) : null,
      scope: input.scope,
      userId: input.userId || null,
      notes: input.notes || null,
    },
  });
  await logAudit({ userId: user.id, channel: "WEB", action: "CREATE", entityType: "Goal", entityId: goal.id, after: input });
  revalidatePath("/metas");
  return goal;
}

export async function updateGoalProgress(id: string, currentAmount: number) {
  const user = await requireUser();
  const existing = await prisma.goal.findUniqueOrThrow({ where: { id } });
  const status: GoalStatus = currentAmount >= Number(existing.targetAmount) ? "COMPLETED" : "IN_PROGRESS";
  const goal = await prisma.goal.update({ where: { id }, data: { currentAmount, status } });
  await logAudit({ userId: user.id, channel: "WEB", action: "UPDATE_PROGRESS", entityType: "Goal", entityId: id, after: { currentAmount } });
  revalidatePath("/metas");
  return goal;
}

export async function createAsset(input: { name: string; category: AssetCategory; value: number; ownerId?: string; scope: TransactionScope; notes?: string }) {
  const user = await requireUser();
  const asset = await prisma.asset.create({ data: { ...input, ownerId: input.ownerId || null } });
  await logAudit({ userId: user.id, channel: "WEB", action: "CREATE", entityType: "Asset", entityId: asset.id, after: input });
  revalidatePath("/patrimonio");
  return asset;
}

export async function createLiability(input: { name: string; category: LiabilityCategory; value: number; monthlyPayment?: number; ownerId?: string; scope: TransactionScope; dueDate?: string; notes?: string }) {
  const user = await requireUser();
  const liability = await prisma.liability.create({
    data: {
      ...input,
      ownerId: input.ownerId || null,
      dueDate: input.dueDate ? new Date(input.dueDate) : null,
    },
  });
  await logAudit({ userId: user.id, channel: "WEB", action: "CREATE", entityType: "Liability", entityId: liability.id, after: input });
  revalidatePath("/patrimonio");
  revalidatePath("/dividas");
  return liability;
}

export async function createInvestment(input: { name: string; type: string; institution?: string; amountInvested: number; currentValue: number; ownerId?: string; scope: TransactionScope; notes?: string }) {
  const user = await requireUser();
  const investment = await prisma.investment.create({ data: { ...input, ownerId: input.ownerId || null } });
  await logAudit({ userId: user.id, channel: "WEB", action: "CREATE", entityType: "Investment", entityId: investment.id, after: input });
  revalidatePath("/investimentos");
  return investment;
}
