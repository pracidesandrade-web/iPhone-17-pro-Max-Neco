"use client";

import { useTransition } from "react";
import { markTransactionPaid, deleteTransaction } from "@/lib/actions/transactions";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";

export function TransactionRowActions({ id, status }: { id: string; status: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8" disabled={pending}>
          <Icon name="more-horizontal" className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {status !== "PAID" && (
          <DropdownMenuItem onClick={() => startTransition(async () => { await markTransactionPaid(id); })}>
            <Icon name="check" className="h-4 w-4 mr-2" /> Marcar como pago
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          className="text-danger"
          onClick={() => {
            if (confirm("Excluir este lançamento? Esta ação fica registrada na auditoria.")) {
              startTransition(async () => { await deleteTransaction(id); });
            }
          }}
        >
          <Icon name="trash-2" className="h-4 w-4 mr-2" /> Excluir
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
