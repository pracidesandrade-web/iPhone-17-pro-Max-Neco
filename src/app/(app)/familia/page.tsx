import { prisma } from "@/lib/prisma";
import { FamilyMemberDialog } from "@/components/forms/family-member-dialog";
import { PermissionsPanel } from "@/components/forms/permissions-panel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

const RELATION_LABEL: Record<string, string> = {
  ADMIN: "Administrador",
  SPOUSE: "Cônjuge",
  CHILD: "Filho(a)",
  OTHER: "Outro",
};

export default async function FamiliaPage() {
  const members = await prisma.user.findMany({
    include: { permissions: true },
    orderBy: [{ role: "asc" }, { createdAt: "asc" }],
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Família e usuários</h1>
          <p className="text-sm text-muted-foreground">Cada pessoa é identificada pelo número de telefone e tem permissões próprias.</p>
        </div>
        <FamilyMemberDialog />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {members.map((m) => {
          const initials = m.name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
          return (
            <Card key={m.id} className={!m.active ? "opacity-60" : ""}>
              <CardHeader className="flex flex-row items-center gap-3">
                <Avatar className="h-11 w-11">
                  <AvatarImage src={m.photoUrl ?? undefined} />
                  <AvatarFallback>{initials}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <CardTitle className="text-foreground text-base font-semibold">{m.name}</CardTitle>
                  <p className="text-xs text-muted-foreground">
                    {RELATION_LABEL[m.relation]} · {m.phone ?? "sem telefone cadastrado"}
                  </p>
                </div>
                {m.role === "ADMIN" ? <Badge>Admin</Badge> : !m.active && <Badge variant="secondary">Inativo</Badge>}
              </CardHeader>
              <CardContent>
                <PermissionsPanel
                  userId={m.id}
                  active={m.active}
                  isAdmin={m.role === "ADMIN"}
                  permissions={{
                    canCreateExpense: m.permissions?.canCreateExpense ?? true,
                    canCreateIncome: m.permissions?.canCreateIncome ?? true,
                    canEdit: m.permissions?.canEdit ?? true,
                    canDelete: m.permissions?.canDelete ?? false,
                    canViewFamilyFinance: m.permissions?.canViewFamilyFinance ?? true,
                    canViewPatrimony: m.permissions?.canViewPatrimony ?? false,
                    canManageFamily: m.permissions?.canManageFamily ?? false,
                    canManageWhatsApp: m.permissions?.canManageWhatsApp ?? false,
                  }}
                />
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
