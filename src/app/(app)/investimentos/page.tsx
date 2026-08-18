import { prisma } from "@/lib/prisma";
import { formatMoney, toNumber } from "@/lib/format";
import { InvestmentDialog } from "@/components/forms/investment-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/dashboard/stat-card";
import { Badge } from "@/components/ui/badge";
import { Icon } from "@/components/icon";

export default async function InvestimentosPage() {
  const investments = await prisma.investment.findMany({ orderBy: { currentValue: "desc" } });

  const totalInvested = investments.reduce((s, i) => s + toNumber(i.amountInvested), 0);
  const totalCurrent = investments.reduce((s, i) => s + toNumber(i.currentValue), 0);
  const gain = totalCurrent - totalInvested;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Investimentos</h1>
          <p className="text-sm text-muted-foreground">Carteira de investimentos da família.</p>
        </div>
        <InvestmentDialog />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <StatCard label="Valor investido" value={formatMoney(totalInvested)} icon="wallet" />
        <StatCard label="Valor atual" value={formatMoney(totalCurrent)} icon="line-chart" tone="success" />
        <StatCard label="Rentabilidade" value={formatMoney(gain)} icon="trending-up" tone={gain >= 0 ? "success" : "danger"} />
      </div>

      {investments.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center rounded-2xl border border-dashed border-border">
          <Icon name="line-chart" className="h-8 w-8 text-muted-foreground mb-3" />
          <p className="text-sm text-muted-foreground">Nenhum investimento cadastrado ainda.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {investments.map((inv) => {
            const invGain = toNumber(inv.currentValue) - toNumber(inv.amountInvested);
            return (
              <Card key={inv.id}>
                <CardHeader>
                  <CardTitle className="text-foreground text-base font-semibold">{inv.name}</CardTitle>
                  <p className="text-xs text-muted-foreground">{inv.type} {inv.institution ? `· ${inv.institution}` : ""}</p>
                </CardHeader>
                <CardContent className="space-y-1">
                  <p className="text-xl font-semibold tabular-nums">{formatMoney(inv.currentValue)}</p>
                  <Badge variant={invGain >= 0 ? "success" : "danger"}>
                    {invGain >= 0 ? "+" : ""}{formatMoney(invGain)}
                  </Badge>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
