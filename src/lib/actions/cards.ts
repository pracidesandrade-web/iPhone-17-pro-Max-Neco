"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import type { CardBrand } from "@prisma/client";

async function requireUser() {
  const session = await auth();
  if (!session?.user) throw new Error("Não autenticado");
  return session.user as any as { id: string };
}

export async function createCard(input: {
  name: string;
  bankName?: string;
  brand: CardBrand;
  limitAmount: number;
  closingDay: number;
  dueDay: number;
  isFamily: boolean;
  ownerId: string;
}) {
  const user = await requireUser();
  const card = await prisma.card.create({ data: { ...input } });
  await logAudit({ userId: user.id, channel: "WEB", action: "CREATE", entityType: "Card", entityId: card.id, after: input });
  revalidatePath("/cartoes");
  return card;
}

export async function updateCard(id: string, input: Partial<{
  name: string;
  bankName: string;
  brand: CardBrand;
  limitAmount: number;
  closingDay: number;
  dueDay: number;
  isFamily: boolean;
  active: boolean;
}>) {
  const user = await requireUser();
  const card = await prisma.card.update({ where: { id }, data: input });
  await logAudit({ userId: user.id, channel: "WEB", action: "UPDATE", entityType: "Card", entityId: id, after: input });
  revalidatePath("/cartoes");
  return card;
}

export async function deleteCard(id: string) {
  const user = await requireUser();
  await prisma.card.update({ where: { id }, data: { active: false } });
  await logAudit({ userId: user.id, channel: "WEB", action: "DEACTIVATE", entityType: "Card", entityId: id });
  revalidatePath("/cartoes");
}
