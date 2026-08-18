import { prisma } from "@/lib/prisma";
import { formatMoney, toNumber } from "@/lib/format";
import { getMonthSummary, getCurrentBalance, projectFutureCash } from "@/lib/finance";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/dashboard/stat-card";

async function getDaySummary(date: Date) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);

  const txs = await prisma.transaction.findMany({ where: { date: { gte: start, lte: end }, status: "PAID" } });
  const expense = txs.filter((t) => t.type === "EXPENSE").reduce((s, t) => s + toNumber(t.amount), 0);
  const income = txs.filter((t) => t.type === "INCOME").reduce((s, t) => s + toNumber(t.amount), 0);
  return { expense, income };
}

export default async function RelatoriosPage() {
  const now = new Date();

  const [today, balance, monthSummary, projection30, weekTxs] = await Promise.all([
    getDaySummary(now),
    getCurrentBalance(),
    getMonthSummary(now),
    projectFutureCash(30),
    (async () => {
      const start = new Date(now);
      start.setDate(start.getDate() - 7);
      return prisma.transaction.findMany({ where: { date: { gte: start, lte: now }, status: "PAID" } });
    })(),
  ]);

  const lastMonthRef = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthSummary = await getMonthSummary(lastMonthRef);

  const yearStart = new Date(now.getFullYear(), 0, 1);
  const yearTxs = await prisma.transaction.findMany({ where: { date: { gte: yearStart, lte: now }, status: "PAID" } });
  const yearExpense = yearTxs.filter((t) => t.type === "EXPENSE").reduce((s, t) => s + toNumber(t.amount), 0);
  const yearIncome = yearTxs.filter((t) => t.type === "INCOME").reduce((s, t) => s + toNumber(t.amount), 0);

  const weekExpense = weekTxs.filter((t) => t.type === "EXPENSE").reduce((s, t) => s + toNumber(t.amount), 0);
  const weekIncome = weekTxs.filter((t) => t.type === "INCOME").reduce((s, t) => s + toNumber(t.amount), 0);

  const pendingToday = await prisma.transaction.aggregate({
    where: { status: { in: ["PENDING", "OVERDUE"] }, type: "EXPENSE", dueDate: { gte: now, lte: new Date(now.getTime() + 15 * 86400000) } },
    _sum: { amount: true },
  });

  const expenseDelta = lastMonthSummary.expense > 0 ? ((monthSummary.expense - lastMonthSummary.expense) / lastMonthSummary.expense) * 100 : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Relatórios</h1>
        <p className="text-sm text-muted-foreground">Resumos diário, semanal, mensal e anual — prontos para envio futuro pelo WhatsApp.</p>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-foreground text-base font-semibold">Resumo de hoje</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
          <div><p className="text-muted-foreground">Gastos</p><p className="font-semibold tabular-nums text-lg">{formatMoney(today.expense)}</p></div>
          <div><p className="text-muted-foreground">Receitas</p><p className="font-semibold tabular-nums text-lg">{formatMoney(today.income)}</p></div>
          <div><p className="text-muted-foreground">Próximos vencimentos (15d)</p><p className="font-semibold tabular-nums text-lg">{formatMoney(toNumber(pendingToday._sum.amount))}</p></div>
          <div><p className="text-muted-foreground">Saldo atual</p><p className="font-semibold tabular-nums text-lg">{formatMoney(balance)}</p></div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-foreground text-base font-semibold">Últimos 7 dias</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
            <StatCard label="Despesas" value={formatMoney(weekExpense)} icon="arrow-down-circle" tone="danger" />
            <StatCard label="Receitas" value={formatMoney(weekIncome)} icon="arrow-up-circle" tone="success" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-foreground text-base font-semibold">Mês atual vs. mês anterior</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Despesas deste mês</span><span className="font-medium tabular-nums">{formatMoney(monthSummary.expense)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Despesas mês anterior</span><span className="font-medium tabular-nums">{formatMoney(lastMonthSummary.expense)}</span></div>
            <div className="flex justify-between border-t border-border pt-2">
              <span className="text-muted-foreground">Variação</span>
              <span className={`font-semibold tabular-nums ${expenseDelta > 0 ? "text-danger" : "text-success"}`}>
                {expenseDelta > 0 ? "+" : ""}{expenseDelta.toFixed(1)}%
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-foreground text-base font-semibold">Ano até agora ({now.getFullYear()})</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
            <StatCard label="Despesas no ano" value={formatMoney(yearExpense)} icon="arrow-down-circle" tone="danger" />
            <StatCard label="Receitas no ano" value={formatMoney(yearIncome)} icon="arrow-up-circle" tone="success" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-foreground text-base font-semibold">Projeção 30 dias</CardTitle></CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold tabular-nums">{formatMoney(projection30.projectedBalance)}</p>
            <p className="text-xs text-muted-foreground mt-1">Calculado a partir de saldo atual, receitas e contas previstas.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
