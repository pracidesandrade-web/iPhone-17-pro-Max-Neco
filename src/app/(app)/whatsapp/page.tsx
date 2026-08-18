import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatDateTime } from "@/lib/format";
import { getWhatsAppProvider } from "@/lib/whatsapp/provider";
import { WhatsAppSimulator } from "@/components/forms/whatsapp-simulator";
import { StatCard } from "@/components/dashboard/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function WhatsAppPage() {
  const provider = getWhatsAppProvider();
  const isMock = provider.name === "mock";

  const [processed, needsReview, errors, authorizedNumbers, recentMessages, blockedAttempts] = await Promise.all([
    prisma.whatsAppMessage.count({ where: { status: "PROCESSED" } }),
    prisma.reviewItem.count({ where: { status: "PENDING" } }),
    prisma.whatsAppMessage.count({ where: { status: "ERROR" } }),
    prisma.whatsAppNumber.findMany({ where: { status: "AUTHORIZED" }, include: { user: true } }),
    prisma.whatsAppMessage.findMany({ orderBy: { createdAt: "desc" }, take: 10, include: { user: true } }),
    prisma.whatsAppMessage.count({ where: { status: "BLOCKED" } }),
  ]);

  const webhookUrl = `${process.env.NEXTAUTH_URL ?? "https://SEU-DOMINIO"}/api/whatsapp/webhook`;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">WhatsApp</h1>
          <p className="text-sm text-muted-foreground">Central financeira via WhatsApp Business.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/whatsapp/numeros"><span className="inline-flex h-10 items-center rounded-[10px] border border-border bg-card px-4 text-sm font-medium hover:bg-muted">Números</span></Link>
          <Link href="/whatsapp/revisao"><span className="inline-flex h-10 items-center rounded-[10px] border border-border bg-card px-4 text-sm font-medium hover:bg-muted">Precisa de revisão {needsReview > 0 && `(${needsReview})`}</span></Link>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-foreground text-base font-semibold">Status da conexão</CardTitle>
          <Badge variant={isMock ? "warning" : "success"}>{isMock ? "Modo simulação (mock)" : "Conectado — Meta Cloud API"}</Badge>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p><span className="text-muted-foreground">Número central:</span> <span className="font-medium">+55 11 98922-6359</span></p>
          <p><span className="text-muted-foreground">Webhook:</span> <code className="text-xs bg-muted px-1.5 py-0.5 rounded">{webhookUrl}</code></p>
          {isMock && (
            <p className="text-warning text-xs mt-2">
              A conta WhatsApp Business oficial (Meta Cloud API) ainda não foi conectada com credenciais reais.
              Para ativar: crie um app em developers.facebook.com, configure o produto WhatsApp, gere um token
              permanente e o Phone Number ID, e informe WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID,
              WHATSAPP_APP_SECRET e WHATSAPP_VERIFY_TOKEN nas variáveis de ambiente. Depois, cadastre o webhook
              acima no painel da Meta. Até lá, use o simulador abaixo — toda a lógica de interpretação e
              gravação no banco já funciona de ponta a ponta.
            </p>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard label="Mensagens processadas" value={String(processed)} icon="message-circle" tone="success" />
        <StatCard label="Precisam de revisão" value={String(needsReview)} icon="triangle-alert" tone="warning" />
        <StatCard label="Erros" value={String(errors)} icon="shield-alert" tone="danger" />
        <StatCard label="Tentativas bloqueadas" value={String(blockedAttempts)} icon="shield-check" />
      </div>

      <Card>
        <CardHeader><CardTitle className="text-foreground text-base font-semibold">Simulador de mensagens</CardTitle></CardHeader>
        <CardContent>
          <WhatsAppSimulator numbers={authorizedNumbers.map((n) => ({ phone: n.phone, label: `${n.user?.name} (${n.phone})` }))} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-foreground text-base font-semibold">Últimos eventos</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {recentMessages.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma mensagem recebida ainda.</p>}
          {recentMessages.map((m) => (
            <div key={m.id} className="flex items-center justify-between text-sm border-b border-border/60 pb-2 last:border-0">
              <div>
                <p className="font-medium">{m.user?.name ?? m.phone}</p>
                <p className="text-xs text-muted-foreground">{m.rawText || `[${m.messageType}]`}</p>
              </div>
              <div className="text-right">
                <Badge variant={m.status === "PROCESSED" ? "success" : m.status === "NEEDS_REVIEW" ? "warning" : m.status === "ERROR" || m.status === "BLOCKED" ? "danger" : "secondary"}>
                  {m.status}
                </Badge>
                <p className="text-xs text-muted-foreground mt-0.5">{formatDateTime(m.createdAt)}</p>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
