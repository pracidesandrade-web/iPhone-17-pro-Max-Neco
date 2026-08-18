import { prisma } from "@/lib/prisma";
import { toNumber } from "@/lib/format";

/**
 * Caixa Futuro: saldo atual (contas) + receitas previstas - contas/parcelas/faturas previstas
 * até a data-alvo. Tudo calculado a partir de registros reais no banco — nunca estimado por IA.
 */
export async function getCurrentBalance(): Promise<number> {
  const accounts = await prisma.account.findMany({ where: { active: true } });
  return accounts.reduce((sum, a) => sum + toNumber(a.balance), 0);
}

export async function projectFutureCash(daysAhead: number, asOf: Date = new Date()) {
  const target = new Date(asOf);
  target.setDate(target.getDate() + daysAhead);
  target.setHours(23, 59, 59, 999);

  const currentBalance = await getCurrentBalance();

  const pending = await prisma.transaction.findMany({
    where: {
      status: { in: ["PENDING", "OVERDUE"] },
      type: { in: ["INCOME", "EXPENSE"] },
      dueDate: { gte: asOf, lte: target },
    },
  });

  let expectedIncome = 0;
  let expectedExpense = 0;
  for (const tx of pending) {
    const amount = toNumber(tx.amount);
    if (tx.type === "INCOME") expectedIncome += amount;
    else expectedExpense += amount;
  }

  const projectedBalance = currentBalance + expectedIncome - expectedExpense;

  return {
    daysAhead,
    asOf,
    targetDate: target,
    currentBalance,
    expectedIncome,
    expectedExpense,
    projectedBalance,
  };
}

export const CAIXA_FUTURO_HORIZONS = [
  { label: "Hoje", days: 0 },
  { label: "7 dias", days: 7 },
  { label: "15 dias", days: 15 },
  { label: "30 dias", days: 30 },
  { label: "60 dias", days: 60 },
  { label: "90 dias", days: 90 },
  { label: "6 meses", days: 182 },
  { label: "12 meses", days: 365 },
];

export async function getMonthRange(reference: Date = new Date()) {
  const start = new Date(reference.getFullYear(), reference.getMonth(), 1);
  const end = new Date(reference.getFullYear(), reference.getMonth() + 1, 0, 23, 59, 59, 999);
  return { start, end };
}

export async function getMonthSummary(reference: Date = new Date(), scope?: "PERSONAL" | "FAMILY", userId?: string) {
  const { start, end } = await getMonthRange(reference);

  const where: any = {
    date: { gte: start, lte: end },
    status: "PAID",
  };
  if (scope) where.scope = scope;
  if (userId) where.userId = userId;

  const txs = await prisma.transaction.findMany({ where });

  let income = 0;
  let expense = 0;
  for (const tx of txs) {
    const amount = toNumber(tx.amount);
    if (tx.type === "INCOME") income += amount;
    else if (tx.type === "EXPENSE") expense += amount;
  }

  return { income, expense, result: income - expense, start, end };
}

export async function getNetWorth() {
  const [assets, liabilities, accounts] = await Promise.all([
    prisma.asset.findMany(),
    prisma.liability.findMany(),
    prisma.account.findMany({ where: { active: true } }),
  ]);

  const assetsTotal = assets.reduce((s, a) => s + toNumber(a.value), 0);
  const liabilitiesTotal = liabilities.reduce((s, l) => s + toNumber(l.value), 0);
  const accountsTotal = accounts.reduce((s, a) => s + toNumber(a.balance), 0);

  return {
    assetsTotal: assetsTotal + accountsTotal,
    liabilitiesTotal,
    netWorth: assetsTotal + accountsTotal - liabilitiesTotal,
  };
}

export async function getUpcomingBills(daysAhead: number, type: "EXPENSE" | "INCOME" = "EXPENSE") {
  const now = new Date();
  const target = new Date(now);
  target.setDate(target.getDate() + daysAhead);

  return prisma.transaction.findMany({
    where: {
      type,
      status: { in: ["PENDING", "OVERDUE"] },
      dueDate: { gte: now, lte: target },
    },
    orderBy: { dueDate: "asc" },
    include: { category: true, user: true, card: true, account: true },
  });
}
