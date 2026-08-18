import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { formatMoney, formatDate } from "@/lib/format";
import { getCurrentBalance, getMonthSummary, projectFutureCash, getUpcomingBills } from "@/lib/finance";
import { StatCard } from "@/components/dashboard/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Icon } from "@/components/icon";
import { MOBILE_QUICK_ACTIONS } from "@/lib/nav";

export default async function InicioPage() {
  const session = await auth();
  const userName = session?.user?.name?.split(" ")[0] ?? "";

  const [balance, monthSummary, projection30, upcoming, reviewCount, recentTx] = await Promise.all([
    getCurrentBalance(),
    getMonthSummary(),
    projectFutureCash(30),
    getUpcomingBills(15, "EXPENSE"),
    prisma.reviewItem.count({ where: { status: "PENDING" } }),
    prisma.transaction.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      include: { category: true, user: true },
    }),
  ]);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          {greeting}{userName ? `, ${userName}` : ""}
        </h1>
        <p className="text-sm text-muted-foreground">Aqui está o resumo da sua vida financeira hoje.</p>
      </div>

      {reviewCount > 0 && (
        <Link
          href="/whatsapp/revisao"
          className="flex items-center justify-between rounded-2xl border border-warning/30 bg-warning-bg px-4 py-3 text-warning"
        >
          <div className="flex items-center gap-2">
            <Icon name="triangle-alert" className="h-4 w-4" />
            <span className="text-sm font-medium">
              {reviewCount} {reviewCount === 1 ? "lançamento precisa" : "lançamentos precisam"} de revisão
            </span>
          </div>
          <Icon name="chevron-right" className="h-4 w-4" />
        </Link>
      )}

      <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
        {MOBILE_QUICK_ACTIONS.map((action) => (
          <Link
            key={action.href}
            href={action.href}
            className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-border bg-card p-3 text-center hover:border-primary/40 hover:shadow-sm transition-all"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Icon name={action.icon} className="h-5 w-5" />
            </span>
            <span className="text-xs font-medium">{action.label}</span>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Saldo disponível hoje" value={formatMoney(balance)} icon="wallet" hint="Soma das contas ativas" />
        <StatCard label="Receitas do mês" value={formatMoney(monthSummary.income)} icon="arrow-up-circle" tone="success" />
        <StatCard label="Despesas do mês" value={formatMoney(monthSummary.expense)} icon="arrow-down-circle" tone="danger" />
        <StatCard
          label="Resultado do mês"
          value={formatMoney(monthSummary.result)}
          icon="trending-up"
          tone={monthSummary.result >= 0 ? "success" : "danger"}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Caixa futuro · 30 dias</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold tabular-nums">{formatMoney(projection30.projectedBalance)}</p>
            <p className="text-xs text-muted-foreground mt-1">
              Saldo atual {formatMoney(projection30.currentBalance)} + receitas previstas {formatMoney(projection30.expectedIncome)} − contas previstas {formatMoney(projection30.expectedExpense)}
            </p>
            <Link href="/fluxo-de-caixa" className="mt-4 inline-flex items-center gap-1 text-sm text-primary font-medium">
              Ver caixa futuro completo <Icon name="chevron-right" className="h-3.5 w-3.5" />
            </Link>
          </CardContent>
        </Card>

        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Próximos vencimentos (15 dias)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {upcoming.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma conta a pagar nos próximos 15 dias.</p>}
            {upcoming.slice(0, 5).map((tx) => (
              <div key={tx.id} className="flex items-center justify-between text-sm">
                <div>
                  <p className="font-medium">{tx.description}</p>
                  <p className="text-xs text-muted-foreground">{tx.dueDate ? formatDate(tx.dueDate) : "-"}</p>
                </div>
                <span className="tabular-nums font-medium">{formatMoney(tx.amount)}</span>
              </div>
            ))}
            {upcoming.length > 0 && (
              <Link href="/contas-a-pagar" className="inline-flex items-center gap-1 text-sm text-primary font-medium pt-1">
                Ver todas <Icon name="chevron-right" className="h-3.5 w-3.5" />
              </Link>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Últimos lançamentos</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {recentTx.length === 0 && <p className="text-sm text-muted-foreground">Nenhum lançamento ainda.</p>}
            {recentTx.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between text-sm">
                <div>
                  <p className="font-medium">{tx.description}</p>
                  <p className="text-xs text-muted-foreground">
                    {tx.user.name} · {tx.category?.name ?? "Sem categoria"}
                  </p>
                </div>
                <span className={`tabular-nums font-medium ${tx.type === "EXPENSE" ? "text-danger" : "text-success"}`}>
                  {tx.type === "EXPENSE" ? "-" : "+"}
                  {formatMoney(tx.amount)}
                </span>
              </div>
            ))}
            <Link href="/movimentacoes" className="inline-flex items-center gap-1 text-sm text-primary font-medium pt-1">
              Ver todas <Icon name="chevron-right" className="h-3.5 w-3.5" />
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
