import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getFormOptions } from "@/lib/form-options";
import { TransactionForm } from "@/components/forms/transaction-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function NovaContaAPagarPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const { users, categories, accounts, cards } = await getFormOptions();

  return (
    <div className="max-w-lg mx-auto space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-foreground text-lg font-semibold">Nova conta a pagar</CardTitle>
        </CardHeader>
        <CardContent>
          <TransactionForm
            users={users}
            categories={categories}
            accounts={accounts}
            cards={cards}
            defaultType="EXPENSE"
            defaultStatus="PENDING"
            currentUserId={(session.user as any).id}
          />
        </CardContent>
      </Card>
    </div>
  );
}
