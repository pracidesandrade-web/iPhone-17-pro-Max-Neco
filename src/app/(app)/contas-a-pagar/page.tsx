import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { getFormOptions } from "@/lib/form-options";
import { TransactionTable } from "@/components/dashboard/transaction-table";
import { TransactionDialog } from "@/components/forms/transaction-dialog";
import { Card, CardContent } from "@/components/ui/card";
import { StatCard } from "@/components/dashboard/stat-card";
import { formatMoney, toNumber } from "@/lib/format";

export default async function ContasAPagarPage() {
  const session = await auth();
  const { users, categories, accounts, cards } = await getFormOptions();

  const transactions = await prisma.transaction.findMany({
    where: { type: "EXPENSE", status: { in: ["PENDING", "OVERDUE"] } },
    orderBy: { dueDate: "asc" },
    include: { category: true, user: true, account: true, card: true },
  });

  const total = transactions.reduce((s, t) => s + toNumber(t.amount), 0);
  const overdue = transactions.filter((t) => t.status === "OVERDUE").reduce((s, t) => s + toNumber(t.amount), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Contas a pagar</h1>
          <p className="text-sm text-muted-foreground">Despesas pendentes e futuras da família.</p>
        </div>
        <TransactionDialog
          users={users}
          categories={categories}
          accounts={accounts}
          cards={cards}
          currentUserId={(session!.user as any).id}
          defaultType="EXPENSE"
          defaultStatus="PENDING"
          triggerLabel="Nova conta a pagar"
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <StatCard label="Total pendente" value={formatMoney(total)} icon="calendar-clock" tone="warning" />
        <StatCard label="Em atraso" value={formatMoney(overdue)} icon="triangle-alert" tone="danger" />
      </div>

      <Card>
        <CardContent className="pt-5">
          <TransactionTable transactions={transactions as any} emptyMessage="Nenhuma conta a pagar pendente." />
        </CardContent>
      </Card>
    </div>
  );
}
