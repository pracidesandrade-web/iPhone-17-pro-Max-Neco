import { prisma } from "@/lib/prisma";
import { parseMessage } from "@/lib/whatsapp/parser";
import { formatMoney, toNumber } from "@/lib/format";
import { getMonthSummary, projectFutureCash, getNetWorth } from "@/lib/finance";

/**
 * Assistente Financeiro Familiar — todas as respostas são calculadas a partir
 * do banco de dados (Prisma). A IA nunca inventa números: aqui não há geração
 * de texto livre sobre valores, apenas interpretação de intenção + consulta real.
 */
export async function answerFinancialQuestion(text: string, currentUserId: string): Promise<string> {
  const normalized = text.toLowerCase();

  if (/quem.*gast(ou|aram)/.test(normalized) || (normalized.includes("família") && normalized.includes("mais"))) {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const grouped = await prisma.transaction.groupBy({
      by: ["userId"],
      where: { type: "EXPENSE", status: "PAID", date: { gte: start } },
      _sum: { amount: true },
    });
    if (grouped.length === 0) return "Ainda não há despesas registradas este mês para comparar.";
    const users = await prisma.user.findMany({ where: { id: { in: grouped.map((g) => g.userId) } } });
    const userMap = new Map(users.map((u) => [u.id, u.name]));
    const sorted = grouped.sort((a, b) => toNumber(b._sum.amount) - toNumber(a._sum.amount));
    return sorted
      .map((g) => `${userMap.get(g.userId)}: ${formatMoney(toNumber(g._sum.amount))}`)
      .join("\n");
  }

  if (normalized.includes("compara") && (normalized.includes("mês") || normalized.includes("mes"))) {
    const now = new Date();
    const thisMonth = await getMonthSummary(now);
    const lastMonthRef = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonth = await getMonthSummary(lastMonthRef);
    const delta = lastMonth.expense > 0 ? ((thisMonth.expense - lastMonth.expense) / lastMonth.expense) * 100 : 0;
    return `Este mês: ${formatMoney(thisMonth.expense)} em despesas. Mês anterior: ${formatMoney(lastMonth.expense)}. Variação: ${delta > 0 ? "+" : ""}${delta.toFixed(1)}%.`;
  }

  if (normalized.includes("onde") && normalized.includes("gast")) {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const grouped = await prisma.transaction.groupBy({
      by: ["categoryId"],
      where: { type: "EXPENSE", status: "PAID", date: { gte: start } },
      _sum: { amount: true },
      orderBy: { _sum: { amount: "desc" } },
      take: 5,
    });
    if (grouped.length === 0) return "Ainda não há despesas categorizadas este mês.";
    const categories = await prisma.category.findMany({ where: { id: { in: grouped.map((g) => g.categoryId).filter((c): c is string => !!c) } } });
    const catMap = new Map(categories.map((c) => [c.id, c.name]));
    return (
      "Maiores gastos deste mês:\n" +
      grouped.map((g, i) => `${i + 1}. ${g.categoryId ? catMap.get(g.categoryId) ?? "Outros" : "Sem categoria"}: ${formatMoney(toNumber(g._sum.amount))}`).join("\n")
    );
  }

  if (normalized.includes("economizando") || normalized.includes("economia")) {
    const now = new Date();
    const summary = await getMonthSummary(now);
    const rate = summary.income > 0 ? (summary.result / summary.income) * 100 : 0;
    return `Este mês vocês ${summary.result >= 0 ? "economizaram" : "gastaram a mais que ganharam em"} ${formatMoney(Math.abs(summary.result))} (${rate.toFixed(1)}% da renda).`;
  }

  if (normalized.includes("média") || normalized.includes("media")) {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth() - 5, 1);
    const txs = await prisma.transaction.findMany({ where: { type: "EXPENSE", status: "PAID", date: { gte: start } } });
    const total = txs.reduce((s, t) => s + toNumber(t.amount), 0);
    const months = 6;
    return `Média mensal de despesas nos últimos ${months} meses: ${formatMoney(total / months)}.`;
  }

  if (normalized.includes("patrimônio") || normalized.includes("patrimonio")) {
    const netWorth = await getNetWorth();
    return `Patrimônio líquido atual: ${formatMoney(netWorth.netWorth)} (ativos: ${formatMoney(netWorth.assetsTotal)}, passivos: ${formatMoney(netWorth.liabilitiesTotal)}).`;
  }

  if (normalized.includes("cart")) {
    const cards = await prisma.card.findMany({
      where: { active: true },
      include: { transactions: { where: { status: { in: ["PENDING", "OVERDUE"] } } } },
    });
    if (cards.length === 0) return "Nenhum cartão cadastrado ainda.";
    return cards
      .map((c) => `${c.name}: ${formatMoney(c.transactions.reduce((s, t) => s + toNumber(t.amount), 0))} em aberto de ${formatMoney(c.limitAmount)} de limite.`)
      .join("\n");
  }

  // Reaproveita o parser de linguagem natural do WhatsApp para perguntas de valor/consulta simples
  const intent = parseMessage(text);
  if (intent.kind === "QUERY") {
    const { data } = intent;
    if (data.metric === "TOTAL_EXPENSE") {
      const summary = await getMonthSummary(new Date(), undefined, currentUserId);
      return `Você gastou ${formatMoney(summary.expense)} este mês.`;
    }
    if (data.metric === "FUTURE_CASH") {
      const projection = await projectFutureCash(data.periodDays ?? 30);
      return `Saldo previsto para ${data.periodDays ?? 30} dias: ${formatMoney(projection.projectedBalance)} (saldo atual ${formatMoney(projection.currentBalance)}).`;
    }
    if (data.metric === "FAMILY_MONTHLY") {
      const summary = await getMonthSummary(new Date(), "FAMILY");
      return `A família está gastando ${formatMoney(summary.expense)} este mês (receitas: ${formatMoney(summary.income)}).`;
    }
  }

  return "Posso responder com base nos seus dados reais. Tente perguntas como: \"Onde estou gastando mais?\", \"Compara agosto com julho\", \"Quem da família gastou mais este mês?\" ou \"Quanto vou ter disponível em 30 dias?\".";
}
