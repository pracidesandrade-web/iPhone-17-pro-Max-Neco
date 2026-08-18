import { prisma } from "@/lib/prisma";
import { getNetWorth } from "@/lib/finance";
import { formatMoney } from "@/lib/format";
import { AssetDialog, LiabilityDialog } from "@/components/forms/asset-liability-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/dashboard/stat-card";
import { Icon } from "@/components/icon";

const ASSET_LABEL: Record<string, string> = {
  IMOVEL: "Imóvel", VEICULO: "Veículo", EMPRESA: "Empresa", INVESTIMENTO: "Investimento",
  DINHEIRO: "Dinheiro", CONTA: "Conta", PARTICIPACAO: "Participação societária", OUTRO: "Outro",
};
const LIABILITY_LABEL: Record<string, string> = {
  FINANCIAMENTO: "Financiamento", EMPRESTIMO: "Empréstimo", CARTAO: "Cartão", DIVIDA: "Dívida", OBRIGACAO: "Obrigação",
};

export default async function PatrimonioPage() {
  const [assets, liabilities, netWorth, accounts] = await Promise.all([
    prisma.asset.findMany({ orderBy: { value: "desc" } }),
    prisma.liability.findMany({ orderBy: { value: "desc" } }),
    getNetWorth(),
    prisma.account.findMany({ where: { active: true } }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Patrimônio</h1>
          <p className="text-sm text-muted-foreground">Patrimônio líquido = ativos − passivos.</p>
        </div>
        <div className="flex gap-2">
          <AssetDialog />
          <LiabilityDialog />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <StatCard label="Ativos totais" value={formatMoney(netWorth.assetsTotal)} icon="building-2" tone="success" />
        <StatCard label="Passivos totais" value={formatMoney(netWorth.liabilitiesTotal)} icon="alert-triangle" tone="danger" />
        <StatCard label="Patrimônio líquido" value={formatMoney(netWorth.netWorth)} icon="landmark" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-foreground text-base font-semibold">Ativos</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {accounts.map((a) => (
              <div key={a.id} className="flex items-center justify-between text-sm">
                <span>{a.name} <span className="text-muted-foreground text-xs">(Conta)</span></span>
                <span className="tabular-nums font-medium">{formatMoney(a.balance)}</span>
              </div>
            ))}
            {assets.map((a) => (
              <div key={a.id} className="flex items-center justify-between text-sm">
                <span>{a.name} <span className="text-muted-foreground text-xs">({ASSET_LABEL[a.category]})</span></span>
                <span className="tabular-nums font-medium">{formatMoney(a.value)}</span>
              </div>
            ))}
            {assets.length === 0 && accounts.length === 0 && (
              <p className="text-sm text-muted-foreground flex items-center gap-2"><Icon name="building-2" className="h-4 w-4" /> Nenhum ativo cadastrado.</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-foreground text-base font-semibold">Passivos</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {liabilities.map((l) => (
              <div key={l.id} className="flex items-center justify-between text-sm">
                <span>{l.name} <span className="text-muted-foreground text-xs">({LIABILITY_LABEL[l.category]})</span></span>
                <span className="tabular-nums font-medium text-danger">{formatMoney(l.value)}</span>
              </div>
            ))}
            {liabilities.length === 0 && (
              <p className="text-sm text-muted-foreground flex items-center gap-2"><Icon name="alert-triangle" className="h-4 w-4" /> Nenhum passivo cadastrado.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
