import { formatDate, formatMoney } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Icon } from "@/components/icon";
import { TransactionRowActions } from "@/components/forms/transaction-row-actions";

type Tx = {
  id: string;
  type: string;
  amount: any;
  description: string;
  date: Date;
  status: string;
  scope: string;
  establishment?: string | null;
  user: { name: string };
  category: { name: string } | null;
  account: { name: string } | null;
  card: { name: string } | null;
  source: string;
};

const STATUS_LABEL: Record<string, { label: string; variant: "success" | "warning" | "danger" | "secondary" }> = {
  PAID: { label: "Pago", variant: "success" },
  PENDING: { label: "Pendente", variant: "warning" },
  OVERDUE: { label: "Atrasado", variant: "danger" },
  CANCELED: { label: "Cancelado", variant: "secondary" },
};

export function TransactionTable({ transactions, emptyMessage }: { transactions: Tx[]; emptyMessage?: string }) {
  if (transactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <Icon name="list" className="h-8 w-8 text-muted-foreground mb-3" />
        <p className="text-sm text-muted-foreground">{emptyMessage ?? "Nenhum lançamento encontrado."}</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-muted-foreground border-b border-border">
            <th className="py-2 pr-3 font-medium">Descrição</th>
            <th className="py-2 pr-3 font-medium">Categoria</th>
            <th className="py-2 pr-3 font-medium">Pessoa</th>
            <th className="py-2 pr-3 font-medium">Data</th>
            <th className="py-2 pr-3 font-medium">Status</th>
            <th className="py-2 pr-3 font-medium">Escopo</th>
            <th className="py-2 pr-3 font-medium text-right">Valor</th>
            <th className="py-2 pl-3 font-medium" />
          </tr>
        </thead>
        <tbody>
          {transactions.map((tx) => {
            const status = STATUS_LABEL[tx.status] ?? STATUS_LABEL.PAID;
            return (
              <tr key={tx.id} className="border-b border-border/60 hover:bg-muted/40">
                <td className="py-2.5 pr-3">
                  <p className="font-medium">{tx.description}</p>
                  {tx.establishment && <p className="text-xs text-muted-foreground">{tx.establishment}</p>}
                </td>
                <td className="py-2.5 pr-3 text-muted-foreground">{tx.category?.name ?? "—"}</td>
                <td className="py-2.5 pr-3 text-muted-foreground">{tx.user.name}</td>
                <td className="py-2.5 pr-3 text-muted-foreground whitespace-nowrap">{formatDate(tx.date)}</td>
                <td className="py-2.5 pr-3">
                  <Badge variant={status.variant}>{status.label}</Badge>
                </td>
                <td className="py-2.5 pr-3 text-muted-foreground">{tx.scope === "FAMILY" ? "Familiar" : "Pessoal"}</td>
                <td className={`py-2.5 pr-3 text-right font-medium tabular-nums whitespace-nowrap ${tx.type === "EXPENSE" ? "text-danger" : "text-success"}`}>
                  {tx.type === "EXPENSE" ? "-" : "+"}
                  {formatMoney(tx.amount)}
                </td>
                <td className="py-2.5 pl-3">
                  <TransactionRowActions id={tx.id} status={tx.status} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
