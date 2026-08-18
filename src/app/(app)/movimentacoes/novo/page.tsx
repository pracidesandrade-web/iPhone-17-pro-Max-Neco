import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getFormOptions } from "@/lib/form-options";
import { TransactionForm } from "@/components/forms/transaction-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function NovaMovimentacaoPage({
  searchParams,
}: {
  searchParams: Promise<{ tipo?: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const { tipo } = await searchParams;
  const { users, categories, accounts, cards } = await getFormOptions();

  const defaultType = (tipo === "INCOME" || tipo === "TRANSFER" ? tipo : "EXPENSE") as "EXPENSE" | "INCOME" | "TRANSFER";

  return (
    <div className="max-w-lg mx-auto space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-foreground text-lg font-semibold">Novo lançamento</CardTitle>
        </CardHeader>
        <CardContent>
          <TransactionForm
            users={users}
            categories={categories}
            accounts={accounts}
            cards={cards}
            defaultType={defaultType}
            currentUserId={(session.user as any).id}
          />
        </CardContent>
      </Card>
    </div>
  );
}
