import { prisma } from "@/lib/prisma";
import { formatDateTime } from "@/lib/format";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Icon } from "@/components/icon";

const TYPE_LABEL: Record<string, string> = {
  DUE_SOON: "Vencimento próximo",
  CARD_LIMIT: "Fatura próxima do limite",
  BUDGET_EXCEEDED: "Orçamento extrapolado",
  UNUSUAL_EXPENSE: "Despesa fora do padrão",
  LOW_PROJECTED_BALANCE: "Saldo projetado baixo",
  OVERDUE_BILL: "Conta atrasada",
  SUBSCRIPTION_INCREASE: "Assinatura aumentou de preço",
  DUPLICATE_SUSPECT: "Cobrança duplicada suspeita",
};

export default async function NotificacoesPage() {
  const notifications = await prisma.notification.findMany({ orderBy: { createdAt: "desc" }, take: 100 });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Notificações</h1>
        <p className="text-sm text-muted-foreground">Alertas inteligentes sobre vencimentos, orçamento, cartões e saldo.</p>
      </div>

      {notifications.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center rounded-2xl border border-dashed border-border">
          <Icon name="bell" className="h-8 w-8 text-muted-foreground mb-3" />
          <p className="text-sm text-muted-foreground">Nenhuma notificação no momento. Tudo em dia!</p>
        </div>
      ) : (
        <Card>
          <CardContent className="pt-5 space-y-2">
            {notifications.map((n) => (
              <div key={n.id} className="flex items-start justify-between border-b border-border/60 pb-2 last:border-0">
                <div>
                  <Badge variant="warning">{TYPE_LABEL[n.type]}</Badge>
                  <p className="text-sm font-medium mt-1">{n.title}</p>
                  <p className="text-xs text-muted-foreground">{n.message}</p>
                </div>
                <p className="text-xs text-muted-foreground whitespace-nowrap">{formatDateTime(n.createdAt)}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
