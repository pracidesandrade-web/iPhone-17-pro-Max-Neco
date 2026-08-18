"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import type { AccountType } from "@prisma/client";

async function requireUser() {
  const session = await auth();
  if (!session?.user) throw new Error("Não autenticado");
  return session.user as any as { id: string };
}

export async function createAccount(input: {
  name: string;
  bankName?: string;
  agency?: string;
  accountNumber?: string;
  type: AccountType;
  balance: number;
  isFamily: boolean;
  ownerId: string;
  notes?: string;
}) {
  const user = await requireUser();
  const account = await prisma.account.create({ data: { ...input } });
  await logAudit({ userId: user.id, channel: "WEB", action: "CREATE", entityType: "Account", entityId: account.id, after: input });
  revalidatePath("/contas");
  revalidatePath("/");
  return account;
}

export async function updateAccount(id: string, input: Partial<{
  name: string;
  bankName: string;
  agency: string;
  accountNumber: string;
  type: AccountType;
  balance: number;
  isFamily: boolean;
  notes: string;
  active: boolean;
}>) {
  const user = await requireUser();
  const before = await prisma.account.findUnique({ where: { id } });
  const account = await prisma.account.update({ where: { id }, data: input });
  await logAudit({
    userId: user.id,
    channel: "WEB",
    action: "UPDATE",
    entityType: "Account",
    entityId: id,
    before: before ? { balance: before.balance.toString(), name: before.name } : undefined,
    after: { balance: account.balance.toString(), name: account.name },
  });
  revalidatePath("/contas");
  revalidatePath("/");
  return account;
}

export async function deleteAccount(id: string) {
  const user = await requireUser();
  await prisma.account.update({ where: { id }, data: { active: false } });
  await logAudit({ userId: user.id, channel: "WEB", action: "DEACTIVATE", entityType: "Account", entityId: id });
  revalidatePath("/contas");
}
