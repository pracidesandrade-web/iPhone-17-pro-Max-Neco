"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { processInboundMessage } from "@/lib/whatsapp/handler";

async function requireAdmin() {
  const session = await auth();
  const user = session?.user as any;
  if (!user) throw new Error("Não autenticado");
  if (user.role !== "ADMIN" && !user.permissions?.canManageWhatsApp) {
    throw new Error("Sem permissão para gerenciar o WhatsApp");
  }
  return user as { id: string };
}

export async function authorizeNumber(input: { phone: string; userId: string; label?: string }) {
  const admin = await requireAdmin();
  const number = await prisma.whatsAppNumber.upsert({
    where: { phone: input.phone },
    update: { status: "AUTHORIZED", userId: input.userId, label: input.label },
    create: { phone: input.phone, status: "AUTHORIZED", userId: input.userId, label: input.label },
  });
  await prisma.user.update({ where: { id: input.userId }, data: { phone: input.phone, active: true } });
  await logAudit({ userId: admin.id, channel: "WEB", action: "AUTHORIZE_NUMBER", entityType: "WhatsAppNumber", entityId: number.id, after: input });
  revalidatePath("/whatsapp/numeros");
  revalidatePath("/familia");
  return number;
}

export async function blockNumber(phone: string) {
  const admin = await requireAdmin();
  const number = await prisma.whatsAppNumber.update({ where: { phone }, data: { status: "BLOCKED" } });
  await logAudit({ userId: admin.id, channel: "WEB", action: "BLOCK_NUMBER", entityType: "WhatsAppNumber", entityId: number.id });
  revalidatePath("/whatsapp/numeros");
  return number;
}

export async function simulateInboundMessage(input: { phone: string; text: string }) {
  await requireAdmin();
  await processInboundMessage({ phone: input.phone, text: input.text, messageType: "TEXT" });
  revalidatePath("/whatsapp");
  revalidatePath("/whatsapp/revisao");
  revalidatePath("/movimentacoes");
}

export async function resolveReviewItem(input: {
  reviewItemId: string;
  amount: number;
  description: string;
  categoryId?: string;
  date: string;
  type: "EXPENSE" | "INCOME";
}) {
  const session = await auth();
  const currentUser = session!.user as any;

  const reviewItem = await prisma.reviewItem.findUniqueOrThrow({
    where: { id: input.reviewItemId },
    include: { whatsappMessage: true },
  });

  const tx = await prisma.transaction.create({
    data: {
      type: input.type,
      amount: input.amount,
      description: input.description,
      date: new Date(input.date),
      status: "PAID",
      scope: "PERSONAL",
      userId: reviewItem.whatsappMessage.userId ?? currentUser.id,
      createdById: currentUser.id,
      categoryId: input.categoryId || null,
      source: "WHATSAPP_TEXT",
    },
  });

  await prisma.reviewItem.update({
    where: { id: input.reviewItemId },
    data: { status: "RESOLVED", resolvedTransactionId: tx.id },
  });
  await prisma.whatsAppMessage.update({ where: { id: reviewItem.whatsappMessageId }, data: { status: "PROCESSED" } });

  await logAudit({
    userId: currentUser.id,
    channel: "WEB",
    action: "RESOLVE_REVIEW",
    entityType: "Transaction",
    entityId: tx.id,
    after: { description: tx.description, amount: tx.amount.toString() },
  });

  revalidatePath("/whatsapp/revisao");
  revalidatePath("/movimentacoes");
  revalidatePath("/");
  return tx;
}

export async function dismissReviewItem(id: string) {
  await requireAdmin();
  await prisma.reviewItem.update({ where: { id }, data: { status: "DISMISSED" } });
  revalidatePath("/whatsapp/revisao");
}
