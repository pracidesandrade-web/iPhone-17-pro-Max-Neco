import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { getFormOptions } from "@/lib/form-options";
import { TransactionTable } from "@/components/dashboard/transaction-table";
import { TransactionDialog } from "@/components/forms/transaction-dialog";
import { Card, CardContent } from "@/components/ui/card";
import { StatCard } from "@/components/dashboard/stat-card";
import { getMonthSummary } from "@/lib/finance";
import { formatMoney } from "@/lib/format";

export default async function ReceitasPage() {
  const session = await auth();
  const { users, categories, accounts, cards } = await getFormOptions();

  const [transactions, summary] = await Promise.all([
    prisma.transaction.findMany({
      where: { type: "INCOME" },
      orderBy: { date: "desc" },
      take: 200,
      include: { category: true, user: true, account: true, card: true },
    }),
    getMonthSummary(),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Receitas</h1>
          <p className="text-sm text-muted-foreground">Salário, pró-labore, distribuições e demais entradas.</p>
        </div>
        <TransactionDialog
          users={users}
          categories={categories}
          accounts={accounts}
          cards={cards}
          currentUserId={(session!.user as any).id}
          defaultType="INCOME"
          triggerLabel="Nova receita"
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <StatCard label="Receitas do mês" value={formatMoney(summary.income)} icon="arrow-up-circle" tone="success" />
      </div>

      <Card>
        <CardContent className="pt-5">
          <TransactionTable transactions={transactions as any} emptyMessage="Nenhuma receita registrada ainda." />
        </CardContent>
      </Card>
    </div>
  );
}
