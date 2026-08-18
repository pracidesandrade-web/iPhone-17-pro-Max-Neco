"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { updatePermissions, deactivateMember, activateMember } from "@/lib/actions/family";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";

const PERMISSION_LABELS: { key: string; label: string }[] = [
  { key: "canCreateExpense", label: "Pode lançar despesas" },
  { key: "canCreateIncome", label: "Pode lançar receitas" },
  { key: "canEdit", label: "Pode editar lançamentos" },
  { key: "canDelete", label: "Pode excluir lançamentos" },
  { key: "canViewFamilyFinance", label: "Vê o financeiro familiar" },
  { key: "canViewPatrimony", label: "Vê o patrimônio" },
  { key: "canManageFamily", label: "Gerencia a família" },
  { key: "canManageWhatsApp", label: "Gerencia o WhatsApp" },
];

export function PermissionsPanel({
  userId,
  active,
  isAdmin,
  permissions,
}: {
  userId: string;
  active: boolean;
  isAdmin: boolean;
  permissions: Record<string, boolean>;
}) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function toggle(key: string, value: boolean) {
    startTransition(async () => {
      await updatePermissions(userId, { [key]: value });
      router.refresh();
    });
  }

  if (isAdmin) {
    return <p className="text-xs text-muted-foreground">Administrador principal tem acesso completo a todas as áreas.</p>;
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2">
        {PERMISSION_LABELS.map((p) => (
          <div key={p.key} className="flex items-center justify-between text-sm py-1">
            <span>{p.label}</span>
            <Switch checked={Boolean(permissions[p.key])} disabled={pending} onCheckedChange={(v) => toggle(p.key, v)} />
          </div>
        ))}
      </div>
      <div className="pt-2">
        <Button
          variant="outline"
          size="sm"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              if (active) await deactivateMember(userId);
              else await activateMember(userId);
              router.refresh();
            })
          }
        >
          {active ? "Desativar acesso" : "Reativar acesso"}
        </Button>
      </div>
    </div>
  );
}
