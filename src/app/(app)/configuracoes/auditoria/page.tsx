import { prisma } from "@/lib/prisma";
import { formatDateTime } from "@/lib/format";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const CHANNEL_LABEL: Record<string, string> = { WEB: "Painel Web", WHATSAPP: "WhatsApp", SYSTEM: "Sistema" };

export default async function AuditoriaPage() {
  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { user: true },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Auditoria</h1>
        <p className="text-sm text-muted-foreground">Toda alteração financeira fica registrada: quem, quando, onde e o que mudou.</p>
      </div>

      <Card>
        <CardContent className="pt-5">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-muted-foreground border-b border-border">
                  <th className="py-2 pr-3 font-medium">Data/Hora</th>
                  <th className="py-2 pr-3 font-medium">Usuário</th>
                  <th className="py-2 pr-3 font-medium">Canal</th>
                  <th className="py-2 pr-3 font-medium">Ação</th>
                  <th className="py-2 pr-3 font-medium">Item</th>
                  <th className="py-2 pl-3 font-medium">Alteração</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id} className="border-b border-border/60">
                    <td className="py-2.5 pr-3 whitespace-nowrap text-muted-foreground">{formatDateTime(log.createdAt)}</td>
                    <td className="py-2.5 pr-3">{log.user?.name ?? "Sistema"}</td>
                    <td className="py-2.5 pr-3"><Badge variant="secondary">{CHANNEL_LABEL[log.channel]}</Badge></td>
                    <td className="py-2.5 pr-3">{log.action}</td>
                    <td className="py-2.5 pr-3 text-muted-foreground">{log.entityType}</td>
                    <td className="py-2.5 pl-3 text-xs text-muted-foreground max-w-xs">
                      {log.before ? <span className="line-through mr-1">{JSON.stringify(log.before)}</span> : null}
                      {log.after ? <span>{JSON.stringify(log.after)}</span> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {logs.length === 0 && <p className="text-sm text-muted-foreground py-8 text-center">Nenhuma ação registrada ainda.</p>}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
