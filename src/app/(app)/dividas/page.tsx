import { prisma } from "@/lib/prisma";
import { formatMoney, formatDate, toNumber } from "@/lib/format";
import { LiabilityDialog } from "@/components/forms/asset-liability-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/dashboard/stat-card";
import { Icon } from "@/components/icon";

const LIABILITY_LABEL: Record<string, string> = {
  FINANCIAMENTO: "Financiamento", EMPRESTIMO: "Empréstimo", CARTAO: "Cartão", DIVIDA: "Dívida", OBRIGACAO: "Obrigação",
};

export default async function DividasPage() {
  const liabilities = await prisma.liability.findMany({ orderBy: { value: "desc" } });

  const total = liabilities.reduce((s, l) => s + toNumber(l.value), 0);
  const monthlyCommitment = liabilities.reduce((s, l) => s + toNumber(l.monthlyPayment ?? 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dívidas</h1>
          <p className="text-sm text-muted-foreground">Financiamentos, empréstimos e obrigações em aberto.</p>
        </div>
        <LiabilityDialog triggerLabel="Nova dívida" />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <StatCard label="Total em dívidas" value={formatMoney(total)} icon="alert-triangle" tone="danger" />
        <StatCard label="Compromisso mensal" value={formatMoney(monthlyCommitment)} icon="calendar-clock" tone="warning" />
      </div>

      {liabilities.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center rounded-2xl border border-dashed border-border">
          <Icon name="alert-triangle" className="h-8 w-8 text-muted-foreground mb-3" />
          <p className="text-sm text-muted-foreground">Nenhuma dívida cadastrada.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {liabilities.map((l) => (
            <Card key={l.id}>
              <CardHeader>
                <CardTitle className="text-foreground text-base font-semibold">{l.name}</CardTitle>
                <p className="text-xs text-muted-foreground">{LIABILITY_LABEL[l.category]}</p>
              </CardHeader>
              <CardContent className="space-y-1">
                <p className="text-xl font-semibold tabular-nums text-danger">{formatMoney(l.value)}</p>
                {l.monthlyPayment && <p className="text-xs text-muted-foreground">Parcela: {formatMoney(l.monthlyPayment)}/mês</p>}
                {l.dueDate && <p className="text-xs text-muted-foreground">Vencimento: {formatDate(l.dueDate)}</p>}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
