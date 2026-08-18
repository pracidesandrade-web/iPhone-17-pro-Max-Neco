"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import type { CategoryType } from "@prisma/client";

async function requireUser() {
  const session = await auth();
  if (!session?.user) throw new Error("Não autenticado");
  return session.user as any as { id: string };
}

export async function createCategory(input: { name: string; type: CategoryType; parentId?: string; icon?: string; color?: string }) {
  const user = await requireUser();
  const category = await prisma.category.create({
    data: { name: input.name, type: input.type, parentId: input.parentId || null, icon: input.icon, color: input.color },
  });
  await logAudit({ userId: user.id, channel: "WEB", action: "CREATE", entityType: "Category", entityId: category.id, after: input });
  revalidatePath("/categorias");
  return category;
}

export async function deleteCategory(id: string) {
  const user = await requireUser();
  const inUse = await prisma.transaction.count({ where: { categoryId: id } });
  if (inUse > 0) throw new Error("Categoria em uso por lançamentos e não pode ser excluída.");
  await prisma.category.delete({ where: { id } });
  await logAudit({ userId: user.id, channel: "WEB", action: "DELETE", entityType: "Category", entityId: id });
  revalidatePath("/categorias");
}
