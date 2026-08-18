import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { formatMoney, toNumber } from "@/lib/format";
import { CardDialog } from "@/components/forms/card-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Icon } from "@/components/icon";

export default async function CartoesPage() {
  const session = await auth();
  const [cards, users] = await Promise.all([
    prisma.card.findMany({
      where: { active: true },
      include: { owner: true, transactions: { where: { status: { in: ["PENDING", "OVERDUE"] } } } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.user.findMany({ where: { active: true }, select: { id: true, name: true } }),
  ]);

  const now = new Date();
  const in30 = new Date(now);
  in30.setDate(in30.getDate() + 30);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Cartões</h1>
          <p className="text-sm text-muted-foreground">Faturas, limites e parcelamentos.</p>
        </div>
        <CardDialog users={users} currentUserId={(session!.user as any).id} />
      </div>

      {cards.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center rounded-2xl border border-dashed border-border">
          <Icon name="credit-card" className="h-8 w-8 text-muted-foreground mb-3" />
          <p className="text-sm text-muted-foreground">Nenhum cartão cadastrado ainda.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => {
            const usedLimit = card.transactions.reduce((s, t) => s + toNumber(t.amount), 0);
            const availableLimit = Math.max(toNumber(card.limitAmount) - usedLimit, 0);
            const usagePct = toNumber(card.limitAmount) > 0 ? Math.min((usedLimit / toNumber(card.limitAmount)) * 100, 100) : 0;
            const faturaAtual = card.transactions
              .filter((t) => t.dueDate && t.dueDate <= in30)
              .reduce((s, t) => s + toNumber(t.amount), 0);
            const faturaFutura = usedLimit - faturaAtual;

            return (
              <Card key={card.id}>
                <CardHeader className="flex flex-row items-start justify-between">
                  <div>
                    <CardTitle className="text-foreground text-base font-semibold">{card.name}</CardTitle>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {card.bankName || "—"} · fecha dia {card.closingDay} · vence dia {card.dueDay}
                    </p>
                  </div>
                  {card.isFamily && <Badge variant="secondary">Familiar</Badge>}
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <p className="text-xs text-muted-foreground">Fatura atual (próx. 30 dias)</p>
                    <p className="text-xl font-semibold tabular-nums">{formatMoney(faturaAtual)}</p>
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Fatura futura</span>
                    <span className="font-medium text-foreground tabular-nums">{formatMoney(Math.max(faturaFutura, 0))}</span>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">Limite utilizado</span>
                      <span className="font-medium tabular-nums">{formatMoney(usedLimit)} / {formatMoney(card.limitAmount)}</span>
                    </div>
                    <Progress value={usagePct} indicatorClassName={usagePct > 90 ? "bg-danger" : usagePct > 70 ? "bg-warning" : "bg-primary"} />
                    <p className="text-xs text-muted-foreground">Disponível: {formatMoney(availableLimit)}</p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
