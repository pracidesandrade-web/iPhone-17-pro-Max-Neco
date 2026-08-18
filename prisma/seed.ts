import { PrismaClient, FamilyRelation } from "@prisma/client";
import bcrypt from "bcryptjs";
import { DEFAULT_EXPENSE_CATEGORIES, DEFAULT_INCOME_CATEGORIES } from "../src/lib/default-categories";

const prisma = new PrismaClient();

async function upsertCategories() {
  for (const cat of DEFAULT_EXPENSE_CATEGORIES) {
    let parent = await prisma.category.findFirst({ where: { name: cat.name, type: "EXPENSE", parentId: null } });
    if (!parent) {
      parent = await prisma.category.create({ data: { name: cat.name, type: "EXPENSE", icon: cat.icon } });
    }

    for (const childName of cat.children) {
      const existingChild = await prisma.category.findFirst({
        where: { name: childName, type: "EXPENSE", parentId: parent.id },
      });
      if (!existingChild) {
        await prisma.category.create({
          data: { name: childName, type: "EXPENSE", parentId: parent.id },
        });
      }
    }
  }

  for (const cat of DEFAULT_INCOME_CATEGORIES) {
    const existing = await prisma.category.findFirst({ where: { name: cat.name, type: "INCOME", parentId: null } });
    if (!existing) {
      await prisma.category.create({ data: { name: cat.name, type: "INCOME", icon: cat.icon } });
    }
  }
}

async function main() {
  console.log("Seed: criando administrador principal...");

  const adminEmail = "pracidesandrade@hotmail.com";
  const adminPasswordEnv = process.env.SEED_ADMIN_PASSWORD || "TrocarSenha123!";
  const passwordHash = await bcrypt.hash(adminPasswordEnv, 10);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      name: "Pracides",
      email: adminEmail,
      passwordHash,
      relation: FamilyRelation.ADMIN,
      role: "ADMIN",
      permissions: {
        create: {
          canCreateExpense: true,
          canCreateIncome: true,
          canEdit: true,
          canDelete: true,
          canViewFamilyFinance: true,
          canViewPatrimony: true,
          canManageFamily: true,
          canManageWhatsApp: true,
          isFinancialAdmin: true,
        },
      },
    },
  });

  const spouse = await prisma.user.findFirst({ where: { name: "Esposa" } });
  if (!spouse) {
    await prisma.user.create({
      data: {
        name: "Esposa",
        relation: FamilyRelation.SPOUSE,
        role: "MEMBER",
        active: false,
        permissions: {
          create: {
            canCreateExpense: true,
            canCreateIncome: true,
            canEdit: true,
            canDelete: false,
            canViewFamilyFinance: true,
            canViewPatrimony: false,
            canManageFamily: false,
            canManageWhatsApp: false,
          },
        },
      },
    });
  }

  const child = await prisma.user.findFirst({ where: { name: "Filho" } });
  if (!child) {
    await prisma.user.create({
      data: {
        name: "Filho",
        relation: FamilyRelation.CHILD,
        role: "MEMBER",
        active: false,
        permissions: {
          create: {
            canCreateExpense: true,
            canCreateIncome: false,
            canEdit: false,
            canDelete: false,
            canViewFamilyFinance: false,
            canViewPatrimony: false,
            canManageFamily: false,
            canManageWhatsApp: false,
          },
        },
      },
    });
  }

  console.log("Seed: criando categorias padrão...");
  await upsertCategories();

  console.log("Seed concluído.");
  console.log(`Admin: ${adminEmail} / senha inicial: ${adminPasswordEnv} (troque após o primeiro login)`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
