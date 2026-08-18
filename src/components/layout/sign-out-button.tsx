"use client";

import { signOut } from "next-auth/react";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Icon } from "@/components/icon";

export function SignOutButton() {
  return (
    <DropdownMenuItem onClick={() => signOut({ callbackUrl: "/login" })} className="text-danger">
      <Icon name="log-out" className="h-4 w-4 mr-2" />
      Sair
    </DropdownMenuItem>
  );
}
