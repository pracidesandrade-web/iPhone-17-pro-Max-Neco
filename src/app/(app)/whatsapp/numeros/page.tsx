import { prisma } from "@/lib/prisma";
import { NumberDialog } from "@/components/forms/number-dialog";
import { BlockNumberButton } from "@/components/forms/block-number-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function NumerosWhatsAppPage() {
  const [numbers, users] = await Promise.all([
    prisma.whatsAppNumber.findMany({ include: { user: true }, orderBy: { createdAt: "desc" } }),
    prisma.user.findMany({ select: { id: true, name: true } }),
  ]);

  const authorized = numbers.filter((n) => n.status === "AUTHORIZED");
  const others = numbers.filter((n) => n.status !== "AUTHORIZED");

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Números do WhatsApp</h1>
          <p className="text-sm text-muted-foreground">Somente números autorizados podem interagir com o assistente financeiro.</p>
        </div>
        <NumberDialog users={users} />
      </div>

      <Card>
        <CardHeader><CardTitle className="text-foreground text-base font-semibold">Autorizados</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {authorized.length === 0 && <p className="text-sm text-muted-foreground">Nenhum número autorizado ainda.</p>}
          {authorized.map((n) => (
            <div key={n.id} className="flex items-center justify-between text-sm border-b border-border/60 pb-2 last:border-0">
              <div>
                <p className="font-medium">{n.user?.name} <span className="text-muted-foreground font-normal">— {n.phone}</span></p>
                {n.label && <p className="text-xs text-muted-foreground">{n.label}</p>}
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="success">Autorizado</Badge>
                <BlockNumberButton phone={n.phone} />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-foreground text-base font-semibold">Bloqueados / pendentes</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {others.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma tentativa de número não autorizado.</p>}
          {others.map((n) => (
            <div key={n.id} className="flex items-center justify-between text-sm border-b border-border/60 pb-2 last:border-0">
              <p className="font-medium">{n.phone}</p>
              <Badge variant={n.status === "BLOCKED" ? "danger" : "secondary"}>{n.status === "BLOCKED" ? "Bloqueado" : "Pendente"}</Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
