import { prisma } from "@/lib/prisma";
import { getFormOptions } from "@/lib/form-options";
import { getMonthRange } from "@/lib/finance";
import { formatMoney, toNumber } from "@/lib/format";
import { BudgetDialog } from "@/components/forms/budget-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Icon } from "@/components/icon";

export default async function OrcamentoPage() {
  const { categories } = await getFormOptions();
  const now = new Date();
  const { start, end } = await getMonthRange(now);

  const budgets = await prisma.budget.findMany({
    where: { month: now.getMonth() + 1, year: now.getFullYear() },
    include: { category: true },
  });

  const spentByCategory = await prisma.transaction.groupBy({
    by: ["categoryId"],
    where: { type: "EXPENSE", status: "PAID", date: { gte: start, lte: end } },
    _sum: { amount: true },
  });
  const spentMap = new Map(spentByCategory.map((s) => [s.categoryId, toNumber(s._sum.amount)]));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Orçamento</h1>
          <p className="text-sm text-muted-foreground">Limites mensais por categoria com alertas em 70%, 90% e 100%.</p>
        </div>
        <BudgetDialog categories={categories} />
      </div>

      {budgets.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center rounded-2xl border border-dashed border-border">
          <Icon name="pie-chart" className="h-8 w-8 text-muted-foreground mb-3" />
          <p className="text-sm text-muted-foreground">Nenhum orçamento definido para este mês.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {budgets.map((b) => {
            const spent = spentMap.get(b.categoryId) ?? 0;
            const limit = toNumber(b.limitAmount);
            const pct = limit > 0 ? Math.min((spent / limit) * 100, 999) : 0;
            return (
              <Card key={b.id}>
                <CardHeader>
                  <CardTitle className="text-foreground text-base font-semibold">{b.category.name}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex items-baseline justify-between">
                    <span className="text-lg font-semibold tabular-nums">{formatMoney(spent)}</span>
                    <span className="text-xs text-muted-foreground">de {formatMoney(limit)}</span>
                  </div>
                  <Progress value={Math.min(pct, 100)} indicatorClassName={pct >= 100 ? "bg-danger" : pct >= 70 ? "bg-warning" : "bg-primary"} />
                  {pct >= 70 && (
                    <Badge variant={pct >= 100 ? "danger" : "warning"}>
                      {pct >= 100 ? "Orçamento estourado" : pct >= 90 ? "90% do limite atingido" : "70% do limite atingido"}
                    </Badge>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
