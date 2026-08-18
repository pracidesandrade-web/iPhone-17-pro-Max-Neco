import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { getFormOptions } from "@/lib/form-options";
import { RecurrenceDialog } from "@/components/forms/recurrence-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatMoney } from "@/lib/format";
import { Icon } from "@/components/icon";
import { RecurrenceToggle } from "@/components/forms/recurrence-toggle";

const FREQ_LABEL: Record<string, string> = { WEEKLY: "Semanal", MONTHLY: "Mensal", YEARLY: "Anual" };

export default async function AssinaturasPage() {
  const session = await auth();
  const { users, categories } = await getFormOptions();

  const recurrences = await prisma.recurrence.findMany({
    orderBy: { createdAt: "desc" },
    include: { user: true, category: true },
  });

  const monthlyTotal = recurrences
    .filter((r) => r.active && r.type === "EXPENSE")
    .reduce((s, r) => s + (r.frequency === "MONTHLY" ? Number(r.amount) : r.frequency === "YEARLY" ? Number(r.amount) / 12 : Number(r.amount) * 4.33), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Assinaturas e recorrências</h1>
          <p className="text-sm text-muted-foreground">
            Gasto recorrente estimado por mês: <span className="font-semibold text-foreground">{formatMoney(monthlyTotal)}</span>
          </p>
        </div>
        <RecurrenceDialog users={users} categories={categories} currentUserId={(session!.user as any).id} />
      </div>

      {recurrences.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center rounded-2xl border border-dashed border-border">
          <Icon name="repeat" className="h-8 w-8 text-muted-foreground mb-3" />
          <p className="text-sm text-muted-foreground">Nenhuma assinatura ou despesa recorrente cadastrada.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {recurrences.map((r) => (
            <Card key={r.id} className={!r.active ? "opacity-60" : ""}>
              <CardHeader className="flex flex-row items-start justify-between">
                <div>
                  <CardTitle className="text-foreground text-base font-semibold">{r.description}</CardTitle>
                  <p className="text-xs text-muted-foreground mt-0.5">{r.category?.name ?? "Sem categoria"} · {r.user.name}</p>
                </div>
                <Badge variant={r.type === "EXPENSE" ? "danger" : "success"}>{FREQ_LABEL[r.frequency]}</Badge>
              </CardHeader>
              <CardContent className="flex items-center justify-between">
                <p className="text-xl font-semibold tabular-nums">{formatMoney(r.amount)}</p>
                <RecurrenceToggle id={r.id} active={r.active} />
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
