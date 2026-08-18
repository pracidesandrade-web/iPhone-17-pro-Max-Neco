import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { getFormOptions } from "@/lib/form-options";
import { TransactionTable } from "@/components/dashboard/transaction-table";
import { TransactionDialog } from "@/components/forms/transaction-dialog";
import { Card, CardContent } from "@/components/ui/card";

export default async function MovimentacoesPage() {
  const session = await auth();
  const { users, categories, accounts, cards } = await getFormOptions();

  const transactions = await prisma.transaction.findMany({
    orderBy: { date: "desc" },
    take: 200,
    include: { category: true, user: true, account: true, card: true },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Movimentações</h1>
          <p className="text-sm text-muted-foreground">Todos os lançamentos de despesa, receita e transferência.</p>
        </div>
        <TransactionDialog
          users={users}
          categories={categories}
          accounts={accounts}
          cards={cards}
          currentUserId={(session!.user as any).id}
        />
      </div>

      <Card>
        <CardContent className="pt-5">
          <TransactionTable transactions={transactions as any} />
        </CardContent>
      </Card>
    </div>
  );
}
