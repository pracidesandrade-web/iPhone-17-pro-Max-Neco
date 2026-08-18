"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icon";
import { TransactionForm } from "@/components/forms/transaction-form";

type Option = { id: string; name: string };

export function TransactionDialog({
  users,
  categories,
  accounts,
  cards,
  defaultType,
  defaultScope,
  defaultStatus,
  currentUserId,
  triggerLabel = "Novo lançamento",
}: {
  users: Option[];
  categories: { id: string; name: string; type: string }[];
  accounts: Option[];
  cards: Option[];
  defaultType?: "EXPENSE" | "INCOME" | "TRANSFER";
  defaultScope?: "PERSONAL" | "FAMILY";
  defaultStatus?: "PAID" | "PENDING";
  currentUserId: string;
  triggerLabel?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Icon name="plus" className="h-4 w-4" />
          {triggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{triggerLabel}</DialogTitle>
        </DialogHeader>
        <TransactionForm
          users={users}
          categories={categories}
          accounts={accounts}
          cards={cards}
          defaultType={defaultType}
          defaultScope={defaultScope}
          defaultStatus={defaultStatus}
          currentUserId={currentUserId}
          onSuccess={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
