import { prisma } from "@/lib/prisma";
import { formatMoney, toNumber } from "@/lib/format";
import { getCurrentBalance, getMonthSummary, getMonthRange, getNetWorth, projectFutureCash, CAIXA_FUTURO_HORIZONS } from "@/lib/finance";
import { StatCard } from "@/components/dashboard/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CategoryPieChart } from "@/components/dashboard/category-pie-chart";
import { SimpleBarChart } from "@/components/dashboard/bar-chart";
import { CashFlowChart } from "@/components/dashboard/cash-flow-chart";
import { Progress } from "@/components/ui/progress";

export default async function VisaoGeralPage() {
  const now = new Date();
  const { start, end } = await getMonthRange(now);

  const [balance, summary, netWorth, cards, pendingBills, expenseByCategory, expenseByUser, users, categories] = await Promise.all([
    getCurrentBalance(),
    getMonthSummary(),
    getNetWorth(),
    prisma.card.findMany({ where: { active: true }, include: { transactions: { where: { status: { in: ["PENDING", "OVERDUE"] } } } } }),
    prisma.transaction.count({ where: { status: { in: ["PENDING", "OVERDUE"] }, type: "EXPENSE" } }),
    prisma.transaction.groupBy({
      by: ["categoryId"],
      where: { type: "EXPENSE", status: "PAID", date: { gte: start, lte: end } },
      _sum: { amount: true },
    }),
    prisma.transaction.groupBy({
      by: ["userId"],
      where: { type: "EXPENSE", status: "PAID", date: { gte: start, lte: end } },
      _sum: { amount: true },
    }),
    prisma.user.findMany({ select: { id: true, name: true } }),
    prisma.category.findMany({ select: { id: true, name: true } }),
  ]);

  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));
  const userMap = new Map(users.map((u) => [u.id, u.name]));

  const categoryData = expenseByCategory
    .map((e) => ({ name: e.categoryId ? categoryMap.get(e.categoryId) ?? "Outros" : "Sem categoria", value: toNumber(e._sum.amount) }))
    .sort((a, b) => b.value - a.value);

  const personData = expenseByUser
    .map((e) => ({ name: userMap.get(e.userId) ?? "—", value: toNumber(e._sum.amount) }))
    .sort((a, b) => b.value - a.value);

  // Evolução mensal — últimos 6 meses
  const monthlyEvolution = [];
  for (let i = 5; i >= 0; i--) {
    const ref = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const s = await getMonthSummary(ref);
    monthlyEvolution.push({
      label: ref.toLocaleDateString("pt-BR", { month: "short" }),
      Receitas: Math.round(s.income),
      Despesas: Math.round(s.expense),
    });
  }

  const projections = await Promise.all(CAIXA_FUTURO_HORIZONS.map((h) => projectFutureCash(h.days)));
  const cashFlowData = CAIXA_FUTURO_HORIZONS.map((h, i) => ({ label: h.label, saldo: Math.round(projections[i].projectedBalance) }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Visão Geral</h1>
        <p className="text-sm text-muted-foreground">Panorama completo da vida financeira da família.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Saldo disponível" value={formatMoney(balance)} icon="wallet" />
        <StatCard label="Resultado do mês" value={formatMoney(summary.result)} icon="trending-up" tone={summary.result >= 0 ? "success" : "danger"} />
        <StatCard label="Patrimônio líquido" value={formatMoney(netWorth.netWorth)} icon="landmark" />
        <StatCard label="Contas pendentes" value={String(pendingBills)} icon="calendar-clock" tone="warning" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-foreground text-base font-semibold">Despesas por categoria (mês atual)</CardTitle></CardHeader>
          <CardContent><CategoryPieChart data={categoryData} /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-foreground text-base font-semibold">Despesas por pessoa (mês atual)</CardTitle></CardHeader>
          <CardContent><CategoryPieChart data={personData} /></CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-foreground text-base font-semibold">Receitas x Despesas — evolução mensal</CardTitle></CardHeader>
        <CardContent>
          <SimpleBarChart
            data={monthlyEvolution}
            bars={[
              { key: "Receitas", color: "#0f8a4b", label: "Receitas" },
              { key: "Despesas", color: "#d92d20", label: "Despesas" },
            ]}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-foreground text-base font-semibold">Fluxo de caixa projetado</CardTitle></CardHeader>
        <CardContent><CashFlowChart data={cashFlowData} /></CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-foreground text-base font-semibold">Cartões</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {cards.length === 0 && <p className="text-sm text-muted-foreground">Nenhum cartão cadastrado.</p>}
            {cards.map((c) => {
              const used = c.transactions.reduce((s, t) => s + toNumber(t.amount), 0);
              const pct = toNumber(c.limitAmount) > 0 ? Math.min((used / toNumber(c.limitAmount)) * 100, 100) : 0;
              return (
                <div key={c.id} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span>{c.name}</span>
                    <span className="tabular-nums text-muted-foreground">{formatMoney(used)} / {formatMoney(c.limitAmount)}</span>
                  </div>
                  <Progress value={pct} indicatorClassName={pct > 90 ? "bg-danger" : pct > 70 ? "bg-warning" : "bg-primary"} />
                </div>
              );
            })}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-foreground text-base font-semibold">Patrimônio</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Ativos</span><span className="font-medium tabular-nums">{formatMoney(netWorth.assetsTotal)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Passivos</span><span className="font-medium tabular-nums text-danger">{formatMoney(netWorth.liabilitiesTotal)}</span></div>
            <div className="flex justify-between border-t border-border pt-2"><span className="font-medium">Patrimônio líquido</span><span className="font-semibold tabular-nums">{formatMoney(netWorth.netWorth)}</span></div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
