import { CAIXA_FUTURO_HORIZONS, projectFutureCash } from "@/lib/finance";
import { formatMoney } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CashFlowChart } from "@/components/dashboard/cash-flow-chart";

export default async function FluxoDeCaixaPage() {
  const projections = await Promise.all(CAIXA_FUTURO_HORIZONS.map((h) => projectFutureCash(h.days)));

  const chartData = CAIXA_FUTURO_HORIZONS.map((h, i) => ({
    label: h.label,
    saldo: Math.round(projections[i].projectedBalance),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Caixa Futuro</h1>
        <p className="text-sm text-muted-foreground">
          Projeção calculada a partir de saldos, contas a pagar/receber, parcelas e faturas reais cadastradas — nunca estimada por IA.
        </p>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-foreground text-base font-semibold">Evolução do saldo projetado</CardTitle></CardHeader>
        <CardContent>
          <CashFlowChart data={chartData} />
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {CAIXA_FUTURO_HORIZONS.map((h, i) => {
          const p = projections[i];
          return (
            <Card key={h.label}>
              <CardContent className="pt-5">
                <p className="text-sm text-muted-foreground">{h.label}</p>
                <p className={`text-xl font-semibold tabular-nums mt-1 ${p.projectedBalance < 0 ? "text-danger" : ""}`}>
                  {formatMoney(p.projectedBalance)}
                </p>
                <div className="mt-2 space-y-0.5 text-xs text-muted-foreground">
                  <p>+ {formatMoney(p.expectedIncome)} previsto</p>
                  <p>− {formatMoney(p.expectedExpense)} previsto</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
