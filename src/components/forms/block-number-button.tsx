"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { blockNumber } from "@/lib/actions/whatsapp";
import { Button } from "@/components/ui/button";

export function BlockNumberButton({ phone }: { phone: string }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  return (
    <Button
      variant="outline"
      size="sm"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await blockNumber(phone);
          router.refresh();
        })
      }
    >
      {pending ? "..." : "Bloquear"}
    </Button>
  );
}
