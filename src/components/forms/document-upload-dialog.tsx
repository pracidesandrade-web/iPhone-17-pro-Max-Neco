"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icon";
import { DocumentUploadForm } from "@/components/forms/document-upload-form";

export function DocumentUploadDialog({ transactions }: { transactions: { id: string; description: string }[] }) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button><Icon name="plus" className="h-4 w-4" /> Enviar documento</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Enviar documento</DialogTitle></DialogHeader>
        <DocumentUploadForm transactions={transactions} onSuccess={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
