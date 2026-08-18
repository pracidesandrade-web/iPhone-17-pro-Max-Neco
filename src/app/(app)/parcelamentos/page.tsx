import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { getFormOptions } from "@/lib/form-options";
import { InstallmentDialog } from "@/components/forms/installment-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { formatMoney, formatDate, toNumber } from "@/lib/format";
import { Icon } from "@/components/icon";

export default async function ParcelamentosPage() {
  const session = await auth();
  const { users, categories, cards } = await getFormOptions();

  const groups = await prisma.installmentGroup.findMany({
    orderBy: { createdAt: "desc" },
    include: { user: true, card: true, installments: { orderBy: { installmentNumber: "asc" } } },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Parcelamentos</h1>
          <p className="text-sm text-muted-foreground">Compras parceladas e o andamento de cada parcela.</p>
        </div>
        <InstallmentDialog users={users} cards={cards} categories={categories} currentUserId={(session!.user as any).id} />
      </div>

      {groups.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center rounded-2xl border border-dashed border-border">
          <Icon name="layers" className="h-8 w-8 text-muted-foreground mb-3" />
          <p className="text-sm text-muted-foreground">Nenhum parcelamento cadastrado ainda.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((g) => {
            const paid = g.installments.filter((i) => i.status === "PAID").length;
            const pct = (paid / g.installmentsCount) * 100;
            const nextDue = g.installments.find((i) => i.status !== "PAID");
            return (
              <Card key={g.id}>
                <CardHeader>
                  <CardTitle className="text-foreground text-base font-semibold">{g.description}</CardTitle>
                  <p className="text-xs text-muted-foreground">{g.card?.name ?? "Sem cartão"} · {g.user.name}</p>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-xl font-semibold tabular-nums">{formatMoney(g.totalAmount)}</p>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{paid} de {g.installmentsCount} parcelas pagas</span>
                      <span>{formatMoney(toNumber(g.totalAmount) / g.installmentsCount)}/parcela</span>
                    </div>
                    <Progress value={pct} />
                  </div>
                  {nextDue && (
                    <Badge variant="warning">Próxima em {nextDue.dueDate ? formatDate(nextDue.dueDate) : "-"}</Badge>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
