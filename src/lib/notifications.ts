import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/format";
import { formatMoney } from "@/lib/format";
import { getMonthRange, projectFutureCash } from "@/lib/finance";

/**
 * Varre o estado atual do banco e cria notificações para eventos que ainda
 * não foram notificados. Idempotente: seguro de chamar a cada carregamento
 * de página. Pensado para também ser executado por um cron externo no futuro.
 */
export async function generateNotifications() {
  const now = new Date();
  const in3Days = new Date(now.getTime() + 3 * 86400000);

  const dueSoon = await prisma.transaction.findMany({
    where: { type: "EXPENSE", status: "PENDING", dueDate: { gte: now, lte: in3Days } },
  });
  for (const tx of dueSoon) {
    const already = await prisma.notification.findFirst({
      where: { type: "DUE_SOON", userId: tx.userId, message: { contains: tx.id } },
    });
    if (!already) {
      await prisma.notification.create({
        data: {
          type: "DUE_SOON",
          title: "Vencimento próximo",
          message: `${tx.description} (${formatMoney(tx.amount)}) vence em breve. [ref:${tx.id}]`,
          userId: tx.userId,
        },
      });
    }
  }

  const overdue = await prisma.transaction.findMany({ where: { type: "EXPENSE", status: "PENDING", dueDate: { lt: now } } });
  for (const tx of overdue) {
    await prisma.transaction.update({ where: { id: tx.id }, data: { status: "OVERDUE" } });
    const already = await prisma.notification.findFirst({ where: { type: "OVERDUE_BILL", message: { contains: tx.id } } });
    if (!already) {
      await prisma.notification.create({
        data: {
          type: "OVERDUE_BILL",
          title: "Conta atrasada",
          message: `${tx.description} (${formatMoney(tx.amount)}) está atrasada. [ref:${tx.id}]`,
          userId: tx.userId,
        },
      });
    }
  }

  const cards = await prisma.card.findMany({
    where: { active: true },
    include: { transactions: { where: { status: { in: ["PENDING", "OVERDUE"] } } } },
  });
  for (const card of cards) {
    const used = card.transactions.reduce((s, t) => s + toNumber(t.amount), 0);
    const limit = toNumber(card.limitAmount);
    if (limit > 0 && used / limit >= 0.9) {
      const already = await prisma.notification.findFirst({ where: { type: "CARD_LIMIT", message: { contains: card.id } } });
      if (!already) {
        await prisma.notification.create({
          data: {
            type: "CARD_LIMIT",
            title: "Fatura próxima do limite",
            message: `O cartão ${card.name} já usou ${formatMoney(used)} de ${formatMoney(limit)}. [ref:${card.id}]`,
            userId: card.ownerId,
          },
        });
      }
    }
  }

  const { start, end } = await getMonthRange(now);
  const budgets = await prisma.budget.findMany({ where: { month: now.getMonth() + 1, year: now.getFullYear() }, include: { category: true } });
  for (const b of budgets) {
    const spent = await prisma.transaction.aggregate({
      where: { type: "EXPENSE", status: "PAID", categoryId: b.categoryId, date: { gte: start, lte: end } },
      _sum: { amount: true },
    });
    const spentAmount = toNumber(spent._sum.amount);
    const limit = toNumber(b.limitAmount);
    const pct = limit > 0 ? (spentAmount / limit) * 100 : 0;

    if (pct >= 100 && !b.alert100Sent) {
      await prisma.notification.create({ data: { type: "BUDGET_EXCEEDED", title: "Orçamento estourado", message: `${b.category.name}: ${formatMoney(spentAmount)} de ${formatMoney(limit)} (100%+).`, userId: b.userId } });
      await prisma.budget.update({ where: { id: b.id }, data: { alert100Sent: true, alert90Sent: true, alert70Sent: true } });
    } else if (pct >= 90 && !b.alert90Sent) {
      await prisma.notification.create({ data: { type: "BUDGET_EXCEEDED", title: "90% do orçamento atingido", message: `${b.category.name}: ${formatMoney(spentAmount)} de ${formatMoney(limit)} (90%).`, userId: b.userId } });
      await prisma.budget.update({ where: { id: b.id }, data: { alert90Sent: true, alert70Sent: true } });
    } else if (pct >= 70 && !b.alert70Sent) {
      await prisma.notification.create({ data: { type: "BUDGET_EXCEEDED", title: "70% do orçamento atingido", message: `${b.category.name}: ${formatMoney(spentAmount)} de ${formatMoney(limit)} (70%).`, userId: b.userId } });
      await prisma.budget.update({ where: { id: b.id }, data: { alert70Sent: true } });
    }
  }

  const projection30 = await projectFutureCash(30);
  if (projection30.projectedBalance < 0) {
    const already = await prisma.notification.findFirst({
      where: { type: "LOW_PROJECTED_BALANCE", createdAt: { gte: new Date(now.getTime() - 7 * 86400000) } },
    });
    if (!already) {
      await prisma.notification.create({
        data: {
          type: "LOW_PROJECTED_BALANCE",
          title: "Saldo projetado negativo",
          message: `O saldo previsto para os próximos 30 dias é ${formatMoney(projection30.projectedBalance)}.`,
        },
      });
    }
  }
}
