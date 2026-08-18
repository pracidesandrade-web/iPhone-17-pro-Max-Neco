import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { formatMoney } from "@/lib/format";
import { AccountDialog } from "@/components/forms/account-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Icon } from "@/components/icon";

const TYPE_LABEL: Record<string, string> = {
  CHECKING: "Conta corrente",
  SAVINGS: "Poupança",
  INVESTMENT: "Investimento",
  CASH: "Dinheiro/Carteira",
  OTHER: "Outra",
};

export default async function ContasPage() {
  const session = await auth();
  const [accounts, users] = await Promise.all([
    prisma.account.findMany({ where: { active: true }, include: { owner: true }, orderBy: { createdAt: "asc" } }),
    prisma.user.findMany({ where: { active: true }, select: { id: true, name: true } }),
  ]);

  const total = accounts.reduce((s, a) => s + Number(a.balance), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Contas bancárias</h1>
          <p className="text-sm text-muted-foreground">Total em contas: <span className="font-semibold text-foreground">{formatMoney(total)}</span></p>
        </div>
        <AccountDialog users={users} currentUserId={(session!.user as any).id} />
      </div>

      {accounts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center rounded-2xl border border-dashed border-border">
          <Icon name="landmark" className="h-8 w-8 text-muted-foreground mb-3" />
          <p className="text-sm text-muted-foreground">Nenhuma conta cadastrada. Adicione sua primeira conta bancária.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {accounts.map((acc) => (
            <Card key={acc.id}>
              <CardHeader className="flex flex-row items-start justify-between">
                <div>
                  <CardTitle className="text-foreground text-base font-semibold">{acc.name}</CardTitle>
                  <p className="text-xs text-muted-foreground mt-0.5">{acc.bankName || "—"} · {TYPE_LABEL[acc.type]}</p>
                </div>
                {acc.isFamily && <Badge variant="secondary">Familiar</Badge>}
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-semibold tabular-nums">{formatMoney(acc.balance)}</p>
                <p className="text-xs text-muted-foreground mt-1">Titular: {acc.owner.name}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
