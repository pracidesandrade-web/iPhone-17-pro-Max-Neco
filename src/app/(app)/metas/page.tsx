import { prisma } from "@/lib/prisma";
import { formatMoney, formatDate, toNumber } from "@/lib/format";
import { GoalDialog } from "@/components/forms/goal-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Icon } from "@/components/icon";

export default async function MetasPage() {
  const goals = await prisma.goal.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Metas</h1>
          <p className="text-sm text-muted-foreground">Objetivos financeiros da família e de cada pessoa.</p>
        </div>
        <GoalDialog />
      </div>

      {goals.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center rounded-2xl border border-dashed border-border">
          <Icon name="target" className="h-8 w-8 text-muted-foreground mb-3" />
          <p className="text-sm text-muted-foreground">Nenhuma meta cadastrada ainda.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {goals.map((g) => {
            const pct = Math.min((toNumber(g.currentAmount) / toNumber(g.targetAmount)) * 100, 100);
            return (
              <Card key={g.id}>
                <CardHeader className="flex flex-row items-start justify-between">
                  <CardTitle className="text-foreground text-base font-semibold">{g.name}</CardTitle>
                  {g.status === "COMPLETED" && <Badge variant="success">Concluída</Badge>}
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xl font-semibold tabular-nums">{formatMoney(g.currentAmount)}</span>
                    <span className="text-xs text-muted-foreground">de {formatMoney(g.targetAmount)}</span>
                  </div>
                  <Progress value={pct} />
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{pct.toFixed(0)}% concluído</span>
                    {g.targetDate && <span>até {formatDate(g.targetDate)}</span>}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
