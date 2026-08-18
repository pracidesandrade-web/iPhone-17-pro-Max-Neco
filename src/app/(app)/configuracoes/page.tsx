import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Card, CardContent } from "@/components/ui/card";
import { Icon } from "@/components/icon";
import { formatDateTime } from "@/lib/format";

const SETTINGS_LINKS = [
  { href: "/familia", icon: "users", title: "Família e usuários", desc: "Membros, permissões e acesso a contas/cartões" },
  { href: "/whatsapp", icon: "message-circle", title: "WhatsApp", desc: "Conexão, status e mensagens processadas" },
  { href: "/whatsapp/numeros", icon: "shield-check", title: "Números autorizados", desc: "Quem pode falar com o assistente financeiro" },
  { href: "/configuracoes/auditoria", icon: "file-text", title: "Auditoria", desc: "Histórico de todas as alterações do sistema" },
  { href: "/configuracoes/notificacoes", icon: "bell", title: "Notificações", desc: "Alertas de vencimento, orçamento e cartões" },
];

export default async function ConfiguracoesPage() {
  const [userCount, cardCount] = await Promise.all([
    prisma.user.count({ where: { active: true } }),
    prisma.card.count({ where: { active: true } }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Configurações</h1>
        <p className="text-sm text-muted-foreground">Gerencie família, WhatsApp, segurança e preferências da plataforma.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SETTINGS_LINKS.map((link) => (
          <Link key={link.href} href={link.href}>
            <Card className="hover:border-primary/40 hover:shadow-sm transition-all h-full">
              <CardContent className="pt-5 flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Icon name={link.icon} className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-medium text-sm">{link.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{link.desc}</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
