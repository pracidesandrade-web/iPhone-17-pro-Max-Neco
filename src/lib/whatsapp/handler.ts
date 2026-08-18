import { prisma } from "@/lib/prisma";
import { logAudit } from "@/lib/audit";
import { getWhatsAppProvider } from "@/lib/whatsapp/provider";
import { parseMessage } from "@/lib/whatsapp/parser";
import { formatMoney, toNumber } from "@/lib/format";
import { getMonthSummary, projectFutureCash } from "@/lib/finance";
import type { WhatsAppMessageType } from "@prisma/client";

const provider = getWhatsAppProvider();

async function reply(phone: string, text: string) {
  try {
    await provider.sendMessage({ to: phone, text });
  } catch (err) {
    console.error("[whatsapp] falha ao responder", err);
  }
}

async function resolveCategoryId(categoryName: string | null, type: "EXPENSE" | "INCOME"): Promise<string | null> {
  if (!categoryName) return null;
  const category = await prisma.category.findFirst({ where: { name: categoryName, type, parentId: null } });
  return category?.id ?? null;
}

export async function processInboundMessage(params: {
  phone: string;
  text: string;
  messageType: WhatsAppMessageType;
  mediaUrl?: string;
  providerMessageId?: string;
}) {
  const { phone, text, messageType, mediaUrl, providerMessageId } = params;

  const known = await prisma.whatsAppNumber.findUnique({ where: { phone }, include: { user: true } });

  if (!known || known.status !== "AUTHORIZED" || !known.user) {
    await prisma.whatsAppMessage.create({
      data: {
        phone,
        direction: "IN",
        messageType,
        rawText: text,
        mediaUrl,
        status: "BLOCKED",
        providerMessageId,
      },
    });

    if (!known) {
      await prisma.whatsAppNumber.create({ data: { phone, status: "PENDING" } });
    }

    await logAudit({
      channel: "WHATSAPP",
      action: "UNAUTHORIZED_ATTEMPT",
      entityType: "WhatsAppNumber",
      entityId: phone,
      after: { phone, messageType },
    });

    await reply(phone, "Este número não está autorizado a usar o assistente financeiro da família. Peça ao administrador para liberar seu acesso.");
    return;
  }

  const user = known.user;

  const message = await prisma.whatsAppMessage.create({
    data: {
      phone,
      userId: user.id,
      direction: "IN",
      messageType,
      rawText: text,
      mediaUrl,
      status: "RECEIVED",
      providerMessageId,
    },
  });

  if (messageType !== "TEXT") {
    // Áudio/imagem/documento: arquitetura preparada, mas sem transcrição/OCR habilitados
    // neste ambiente (nenhum provedor de IA/transcrição configurado ainda).
    await prisma.whatsAppMessage.update({ where: { id: message.id }, data: { status: "NEEDS_REVIEW" } });
    await prisma.reviewItem.create({
      data: {
        whatsappMessageId: message.id,
        missingFields: ["amount", "category", "description"],
        descriptionGuess: `Mensagem de ${messageType.toLowerCase()} recebida`,
      },
    });
    await reply(
      phone,
      "Recebi seu " +
        (messageType === "AUDIO" ? "áudio" : messageType === "IMAGE" ? "comprovante/foto" : "documento") +
        ". Em breve poderei ler o conteúdo automaticamente. Por enquanto, me diga em texto o valor e do que se trata para eu lançar."
    );
    return;
  }

  const intent = parseMessage(text);

  try {
    if (intent.kind === "CREATE_TRANSACTION") {
      const { data } = intent;
      const categoryId = await resolveCategoryId(data.category, data.type);

      if (data.missingFields.length > 0) {
        await prisma.whatsAppMessage.update({ where: { id: message.id }, data: { status: "NEEDS_REVIEW", interpretedPayload: data as any } });
        await prisma.reviewItem.create({
          data: {
            whatsappMessageId: message.id,
            amountGuess: data.amount ?? undefined,
            descriptionGuess: data.description,
            dateGuess: data.date,
            categoryGuess: data.category ?? undefined,
            missingFields: data.missingFields,
          },
        });
        const question = data.missingFields.includes("amount")
          ? `Entendi "${data.description}", mas não identifiquei o valor. Qual foi o valor?`
          : `Registrei "${data.description}" de ${formatMoney(data.amount ?? 0)}, mas não identifiquei a categoria. Isso foi referente a quê?`;
        await reply(phone, question);
        return;
      }

      const cardId = data.cardHint
        ? (await prisma.card.findFirst({ where: { name: { contains: data.cardHint, mode: "insensitive" }, ownerId: user.id } }))?.id
        : undefined;

      if (data.installmentsCount && data.installmentsCount > 1 && data.amount) {
        const { createInstallmentPurchase } = await import("@/lib/actions/transactions");
        await createInstallmentPurchase({
          description: data.description,
          totalAmount: data.amount,
          installmentsCount: data.installmentsCount,
          startDate: data.date.toISOString(),
          userId: user.id,
          cardId,
          categoryId: categoryId ?? undefined,
          scope: "PERSONAL",
        }).catch(async (e) => {
          console.error(e);
        });

        await prisma.whatsAppMessage.update({ where: { id: message.id }, data: { status: "PROCESSED", interpretedPayload: data as any } });
        await reply(
          phone,
          `Registrado: ${data.description} — ${formatMoney(data.amount)} em ${data.installmentsCount}x no cartão.`
        );
        return;
      }

      const tx = await prisma.transaction.create({
        data: {
          type: data.type,
          amount: data.amount!,
          description: data.description,
          establishment: data.establishment,
          date: data.date,
          dueDate: data.dueDate,
          status: data.status,
          scope: "PERSONAL",
          paymentMethod: data.paymentMethod,
          userId: user.id,
          createdById: user.id,
          categoryId,
          cardId,
          source: "WHATSAPP_TEXT",
          whatsappMessageId: message.id,
        },
      });

      await logAudit({
        userId: user.id,
        channel: "WHATSAPP",
        action: "CREATE",
        entityType: "Transaction",
        entityId: tx.id,
        after: { description: tx.description, amount: tx.amount.toString(), type: tx.type },
      });

      await prisma.whatsAppMessage.update({ where: { id: message.id }, data: { status: "PROCESSED", interpretedPayload: data as any } });

      const verb = data.type === "INCOME" ? "Receita registrada" : data.status === "PENDING" ? "Conta a pagar registrada" : "Despesa registrada";
      await reply(phone, `✅ ${verb}: ${data.description} — ${formatMoney(data.amount!)}${data.category ? ` (${data.category})` : ""}.`);
      return;
    }

    if (intent.kind === "QUERY") {
      const { data } = intent;
      let answer = "Não consegui calcular essa informação.";

      if (data.metric === "TOTAL_EXPENSE") {
        const summary = await getMonthSummary(new Date(), undefined, user.id);
        answer = `Você gastou ${formatMoney(summary.expense)} este mês.`;
      } else if (data.metric === "TOTAL_EXPENSE_CATEGORY" && data.category) {
        const categoryId = await resolveCategoryId(data.category, "EXPENSE");
        const now = new Date();
        const start = new Date(now.getFullYear(), now.getMonth(), 1);
        const total = await prisma.transaction.aggregate({
          where: { type: "EXPENSE", status: "PAID", categoryId: categoryId ?? undefined, date: { gte: start } },
          _sum: { amount: true },
        });
        answer = `Vocês gastaram ${formatMoney(toNumber(total._sum.amount))} com ${data.category} este mês.`;
      } else if (data.metric === "FAMILY_MONTHLY") {
        const summary = await getMonthSummary(new Date(), "FAMILY");
        answer = `A família está gastando ${formatMoney(summary.expense)} este mês (receitas: ${formatMoney(summary.income)}).`;
      } else if (data.metric === "FUTURE_CASH") {
        const projection = await projectFutureCash(data.periodDays ?? 30);
        answer = `Saldo previsto para ${data.periodDays ?? 30} dias: ${formatMoney(projection.projectedBalance)} (saldo atual ${formatMoney(projection.currentBalance)}).`;
      } else if (data.metric === "CATEGORY_HISTORY") {
        const monthsBack = data.monthsBack ?? 3;
        const now = new Date();
        const start = new Date(now.getFullYear(), now.getMonth() - monthsBack + 1, 1);
        const categoryId = data.category ? await resolveCategoryId(data.category, "EXPENSE") : undefined;
        const total = await prisma.transaction.aggregate({
          where: { type: "EXPENSE", status: "PAID", categoryId: categoryId ?? undefined, date: { gte: start } },
          _sum: { amount: true },
        });
        answer = `Nos últimos ${monthsBack} meses${data.category ? ` com ${data.category}` : ""}: ${formatMoney(toNumber(total._sum.amount))}.`;
      }

      await prisma.whatsAppMessage.update({ where: { id: message.id }, data: { status: "PROCESSED" } });
      await reply(phone, answer);
      return;
    }

    if (intent.kind === "EDIT_LAST") {
      const candidates = await prisma.transaction.findMany({
        where: { userId: user.id, ...(intent.data.matchAmount ? { amount: intent.data.matchAmount } : {}) },
        orderBy: { createdAt: "desc" },
        take: 1,
      });
      const target = candidates[0];
      if (!target || !intent.data.newAmount) {
        await prisma.whatsAppMessage.update({ where: { id: message.id }, data: { status: "NEEDS_REVIEW" } });
        await reply(phone, "Não encontrei o lançamento para corrigir. Pode me dizer o valor original e a descrição?");
        return;
      }
      const before = target.amount;
      await prisma.transaction.update({ where: { id: target.id }, data: { amount: intent.data.newAmount } });
      await logAudit({
        userId: user.id,
        channel: "WHATSAPP",
        action: "UPDATE",
        entityType: "Transaction",
        entityId: target.id,
        before: { amount: before.toString() },
        after: { amount: intent.data.newAmount },
      });
      await prisma.whatsAppMessage.update({ where: { id: message.id }, data: { status: "PROCESSED" } });
      await reply(phone, `✅ Corrigido: ${target.description} de ${formatMoney(before)} para ${formatMoney(intent.data.newAmount)}.`);
      return;
    }

    if (intent.kind === "DELETE_LAST") {
      const last = await prisma.transaction.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
      if (!last) {
        await reply(phone, "Não encontrei nenhum lançamento seu para apagar.");
        return;
      }
      await prisma.transaction.delete({ where: { id: last.id } });
      await logAudit({
        userId: user.id,
        channel: "WHATSAPP",
        action: "DELETE",
        entityType: "Transaction",
        entityId: last.id,
        before: { description: last.description, amount: last.amount.toString() },
      });
      await prisma.whatsAppMessage.update({ where: { id: message.id }, data: { status: "PROCESSED" } });
      await reply(phone, `🗑️ Apaguei: ${last.description} — ${formatMoney(last.amount)}.`);
      return;
    }

    // UNKNOWN
    await prisma.whatsAppMessage.update({ where: { id: message.id }, data: { status: "NEEDS_REVIEW" } });
    await prisma.reviewItem.create({
      data: { whatsappMessageId: message.id, descriptionGuess: text, missingFields: ["intent"] },
    });
    await reply(
      phone,
      "Não entendi completamente. Você pode dizer, por exemplo: \"Gastei 50 no mercado\" ou \"Quanto eu gastei este mês?\"."
    );
  } catch (err) {
    console.error("[whatsapp] erro ao processar mensagem", err);
    await prisma.whatsAppMessage.update({ where: { id: message.id }, data: { status: "ERROR", errorMessage: String(err) } }).catch(() => {});
    await reply(phone, "Tive um problema para processar sua mensagem. Um administrador foi notificado.");
  }
}
