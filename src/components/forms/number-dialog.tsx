"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { authorizeNumber } from "@/lib/actions/whatsapp";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Icon } from "@/components/icon";

export function NumberDialog({ users }: { users: { id: string; name: string }[] }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    let phone = String(fd.get("phone") ?? "").replace(/[^\d+]/g, "");
    if (phone && !phone.startsWith("+")) phone = `+${phone}`;

    startTransition(async () => {
      try {
        await authorizeNumber({ phone, userId: String(fd.get("userId") ?? ""), label: String(fd.get("label") ?? "") });
        setOpen(false);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erro ao salvar.");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button><Icon name="plus" className="h-4 w-4" /> Autorizar número</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Autorizar número de WhatsApp</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="phone">Número (com DDI)</Label>
            <Input id="phone" name="phone" placeholder="+5511999999999" required />
          </div>
          <div className="space-y-1.5">
            <Label>Pertence a</Label>
            <Select name="userId" required>
              <SelectTrigger><SelectValue placeholder="Selecione a pessoa" /></SelectTrigger>
              <SelectContent>
                {users.map((u) => (
                  <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="label">Rótulo (opcional)</Label>
            <Input id="label" name="label" placeholder="Ex: Celular pessoal" />
          </div>
          {error && <p className="text-sm text-danger">{error}</p>}
          <Button type="submit" className="w-full" size="lg" disabled={pending}>
            {pending ? "Salvando..." : "Autorizar"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
