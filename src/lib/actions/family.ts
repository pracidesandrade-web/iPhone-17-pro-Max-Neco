"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import type { FamilyRelation } from "@prisma/client";

async function requireAdmin() {
  const session = await auth();
  const user = session?.user as any;
  if (!user) throw new Error("Não autenticado");
  if (user.role !== "ADMIN" && !user.permissions?.canManageFamily) {
    throw new Error("Sem permissão para gerenciar a família");
  }
  return user as { id: string };
}

export async function createFamilyMember(input: {
  name: string;
  relation: FamilyRelation;
  email?: string;
  password?: string;
  phone?: string;
}) {
  const admin = await requireAdmin();

  const member = await prisma.user.create({
    data: {
      name: input.name,
      relation: input.relation,
      email: input.email || null,
      phone: input.phone || null,
      passwordHash: input.password ? await bcrypt.hash(input.password, 10) : null,
      role: "MEMBER",
      active: true,
      permissions: {
        create: {
          canCreateExpense: true,
          canCreateIncome: input.relation !== "CHILD",
          canEdit: input.relation !== "CHILD",
          canDelete: false,
          canViewFamilyFinance: true,
          canViewPatrimony: false,
          canManageFamily: false,
          canManageWhatsApp: false,
        },
      },
    },
  });

  await logAudit({ userId: admin.id, channel: "WEB", action: "CREATE", entityType: "User", entityId: member.id, after: { name: input.name, relation: input.relation } });
  revalidatePath("/familia");
  return member;
}

export async function updatePermissions(userId: string, input: Partial<{
  canCreateExpense: boolean;
  canCreateIncome: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canViewFamilyFinance: boolean;
  canViewPatrimony: boolean;
  canManageFamily: boolean;
  canManageWhatsApp: boolean;
  spendingLimit: number | null;
}>) {
  const admin = await requireAdmin();
  const permission = await prisma.userPermission.upsert({
    where: { userId },
    update: input,
    create: { userId, ...input },
  });
  await logAudit({ userId: admin.id, channel: "WEB", action: "UPDATE_PERMISSIONS", entityType: "User", entityId: userId, after: input });
  revalidatePath("/familia");
  return permission;
}

export async function deactivateMember(userId: string) {
  const admin = await requireAdmin();
  await prisma.user.update({ where: { id: userId }, data: { active: false } });
  await logAudit({ userId: admin.id, channel: "WEB", action: "DEACTIVATE", entityType: "User", entityId: userId });
  revalidatePath("/familia");
}

export async function activateMember(userId: string) {
  const admin = await requireAdmin();
  await prisma.user.update({ where: { id: userId }, data: { active: true } });
  await logAudit({ userId: admin.id, channel: "WEB", action: "ACTIVATE", entityType: "User", entityId: userId });
  revalidatePath("/familia");
}
