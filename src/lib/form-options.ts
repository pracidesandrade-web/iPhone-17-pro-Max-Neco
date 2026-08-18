import { prisma } from "@/lib/prisma";

export async function getFormOptions() {
  const [users, categories, accounts, cards] = await Promise.all([
    prisma.user.findMany({ where: { active: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.category.findMany({ select: { id: true, name: true, type: true, parentId: true }, orderBy: { name: "asc" } }),
    prisma.account.findMany({ where: { active: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.card.findMany({ where: { active: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  return { users, categories, accounts, cards };
}
