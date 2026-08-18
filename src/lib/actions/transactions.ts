"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { toNumber } from "@/lib/format";
import type { PaymentMethod, TransactionScope, TransactionStatus, TransactionType } from "@prisma/client";

export type TransactionInput = {
  type: TransactionType;
  amount: number;
  description: string;
  establishment?: string;
  date: string;
  dueDate?: string;
  status: TransactionStatus;
  scope: TransactionScope;
  paymentMethod?: PaymentMethod;
  notes?: string;
  userId: string;
  categoryId?: string;
  accountId?: string;
  toAccountId?: string;
  cardId?: string;
};

async function requireUser() {
  const session = await auth();
  if (!session?.user) throw new Error("Não autenticado");
  return session.user as any as { id: string; name?: string | null };
}

export async function createTransaction(input: TransactionInput) {
  const currentUser = await requireUser();

  const tx = await prisma.transaction.create({
    data: {
      type: input.type,
      amount: input.amount,
      description: input.description,
      establishment: input.establishment || null,
      date: new Date(input.date),
      dueDate: input.dueDate ? new Date(input.dueDate) : null,
      status: input.status,
      scope: input.scope,
      paymentMethod: input.paymentMethod || null,
      notes: input.notes || null,
      userId: input.userId,
      createdById: currentUser.id,
      categoryId: input.categoryId || null,
      accountId: input.accountId || null,
      toAccountId: input.toAccountId || null,
      cardId: input.cardId || null,
      source: "WEB",
    },
  });

  if (tx.status === "PAID" && tx.accountId) {
    await applyAccountBalanceDelta(tx.accountId, tx.type, toNumber(tx.amount), tx.toAccountId);
  }

  await logAudit({
    userId: currentUser.id,
    channel: "WEB",
    action: "CREATE",
    entityType: "Transaction",
    entityId: tx.id,
    after: { description: tx.description, amount: tx.amount.toString(), type: tx.type },
  });

  revalidatePath("/movimentacoes");
  revalidatePath("/");
  revalidatePath("/visao-geral");
  return tx;
}

async function applyAccountBalanceDelta(
  accountId: string,
  type: TransactionType,
  amount: number,
  toAccountId?: string | null
) {
  if (type === "EXPENSE") {
    await prisma.account.update({ where: { id: accountId }, data: { balance: { decrement: amount } } });
  } else if (type === "INCOME") {
    await prisma.account.update({ where: { id: accountId }, data: { balance: { increment: amount } } });
  } else if (type === "TRANSFER" && toAccountId) {
    await prisma.account.update({ where: { id: accountId }, data: { balance: { decrement: amount } } });
    await prisma.account.update({ where: { id: toAccountId }, data: { balance: { increment: amount } } });
  }
}

export async function updateTransaction(id: string, input: Partial<TransactionInput>) {
  const currentUser = await requireUser();
  const before = await prisma.transaction.findUnique({ where: { id } });
  if (!before) throw new Error("Lançamento não encontrado");

  const tx = await prisma.transaction.update({
    where: { id },
    data: {
      ...(input.type && { type: input.type }),
      ...(input.amount !== undefined && { amount: input.amount }),
      ...(input.description && { description: input.description }),
      ...(input.establishment !== undefined && { establishment: input.establishment || null }),
      ...(input.date && { date: new Date(input.date) }),
      ...(input.dueDate !== undefined && { dueDate: input.dueDate ? new Date(input.dueDate) : null }),
      ...(input.status && { status: input.status }),
      ...(input.scope && { scope: input.scope }),
      ...(input.paymentMethod !== undefined && { paymentMethod: input.paymentMethod || null }),
      ...(input.notes !== undefined && { notes: input.notes || null }),
      ...(input.userId && { userId: input.userId }),
      ...(input.categoryId !== undefined && { categoryId: input.categoryId || null }),
      ...(input.accountId !== undefined && { accountId: input.accountId || null }),
      ...(input.cardId !== undefined && { cardId: input.cardId || null }),
    },
  });

  await logAudit({
    userId: currentUser.id,
    channel: "WEB",
    action: "UPDATE",
    entityType: "Transaction",
    entityId: tx.id,
    before: { amount: before.amount.toString(), description: before.description, status: before.status },
    after: { amount: tx.amount.toString(), description: tx.description, status: tx.status },
  });

  revalidatePath("/movimentacoes");
  revalidatePath("/");
  return tx;
}

export async function markTransactionPaid(id: string) {
  const currentUser = await requireUser();
  const tx = await prisma.transaction.update({ where: { id }, data: { status: "PAID", paidDate: new Date() } });

  if (tx.accountId) {
    await applyAccountBalanceDelta(tx.accountId, tx.type, toNumber(tx.amount), tx.toAccountId);
  }

  await logAudit({
    userId: currentUser.id,
    channel: "WEB",
    action: "MARK_PAID",
    entityType: "Transaction",
    entityId: tx.id,
    after: { status: "PAID" },
  });

  revalidatePath("/movimentacoes");
  revalidatePath("/contas-a-pagar");
  revalidatePath("/contas-a-receber");
  revalidatePath("/");
  return tx;
}

export async function deleteTransaction(id: string) {
  const currentUser = await requireUser();
  const before = await prisma.transaction.findUnique({ where: { id } });
  if (!before) return;

  await prisma.transaction.delete({ where: { id } });

  await logAudit({
    userId: currentUser.id,
    channel: "WEB",
    action: "DELETE",
    entityType: "Transaction",
    entityId: id,
    before: { description: before.description, amount: before.amount.toString() },
  });

  revalidatePath("/movimentacoes");
  revalidatePath("/");
}

export async function createInstallmentPurchase(input: {
  description: string;
  totalAmount: number;
  installmentsCount: number;
  startDate: string;
  userId: string;
  cardId?: string;
  categoryId?: string;
  scope: TransactionScope;
}) {
  const currentUser = await requireUser();
  const perInstallment = Math.round((input.totalAmount / input.installmentsCount) * 100) / 100;

  const group = await prisma.installmentGroup.create({
    data: {
      description: input.description,
      totalAmount: input.totalAmount,
      installmentsCount: input.installmentsCount,
      startDate: new Date(input.startDate),
      userId: input.userId,
      cardId: input.cardId || null,
    },
  });

  const start = new Date(input.startDate);
  const installments = [];
  for (let i = 0; i < input.installmentsCount; i++) {
    const dueDate = new Date(start);
    dueDate.setMonth(dueDate.getMonth() + i);
    installments.push(
      prisma.transaction.create({
        data: {
          type: "EXPENSE",
          amount: perInstallment,
          description: `${input.description} (${i + 1}/${input.installmentsCount})`,
          date: dueDate,
          dueDate,
          status: i === 0 ? "PAID" : "PENDING",
          scope: input.scope,
          userId: input.userId,
          createdById: currentUser.id,
          categoryId: input.categoryId || null,
          cardId: input.cardId || null,
          installmentGroupId: group.id,
          installmentNumber: i + 1,
          installmentTotal: input.installmentsCount,
          paymentMethod: "CREDIT",
        },
      })
    );
  }
  await prisma.$transaction(installments);

  await logAudit({
    userId: currentUser.id,
    channel: "WEB",
    action: "CREATE_INSTALLMENTS",
    entityType: "InstallmentGroup",
    entityId: group.id,
    after: { description: input.description, totalAmount: input.totalAmount, installmentsCount: input.installmentsCount },
  });

  revalidatePath("/parcelamentos");
  revalidatePath("/movimentacoes");
  revalidatePath("/cartoes");
  return group;
}
