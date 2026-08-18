import { prisma } from "@/lib/prisma";
import { getFormOptions } from "@/lib/form-options";
import { formatDateTime } from "@/lib/format";
import { ReviewResolveForm } from "@/components/forms/review-resolve-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Icon } from "@/components/icon";

export default async function RevisaoPage() {
  const { categories } = await getFormOptions();

  const reviewItems = await prisma.reviewItem.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: "desc" },
    include: { whatsappMessage: { include: { user: true } } },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Precisa de revisão</h1>
        <p className="text-sm text-muted-foreground">Mensagens do WhatsApp com informações incompletas — complete para lançar.</p>
      </div>

      {reviewItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center rounded-2xl border border-dashed border-border">
          <Icon name="check" className="h-8 w-8 text-success mb-3" />
          <p className="text-sm text-muted-foreground">Tudo revisado! Nenhuma pendência no momento.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {reviewItems.map((item) => {
            const missing = (item.missingFields as string[]) ?? [];
            return (
              <Card key={item.id}>
                <CardHeader>
                  <CardTitle className="text-foreground text-sm font-semibold flex items-center justify-between">
                    <span>{item.whatsappMessage.user?.name ?? item.whatsappMessage.phone}</span>
                    <Badge variant="warning">Aguardando</Badge>
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">{formatDateTime(item.createdAt)}</p>
                </CardHeader>
                <CardContent>
                  <p className="text-sm bg-muted rounded-lg px-3 py-2">&ldquo;{item.whatsappMessage.rawText}&rdquo;</p>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {missing.map((f) => (
                      <Badge key={f} variant="secondary">{f === "amount" ? "falta valor" : f === "category" ? "falta categoria" : "falta info"}</Badge>
                    ))}
                  </div>
                  <ReviewResolveForm
                    reviewItemId={item.id}
                    categories={categories}
                    defaultAmount={item.amountGuess ? Number(item.amountGuess) : undefined}
                    defaultDescription={item.descriptionGuess ?? undefined}
                    defaultDate={(item.dateGuess ?? new Date()).toISOString().slice(0, 10)}
                  />
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
