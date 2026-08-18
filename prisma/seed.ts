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
  // Este seed roda a cada deploy (para manter as categorias padrão atualizadas),
  // mas a criação da família inicial só pode acontecer uma vez — do contrário,
  // renomear "Esposa"/"Filho" depois faria o próximo deploy recriá-los.
  const userCount = await prisma.user.count();

  if (userCount === 0) {
    console.log("Seed: primeira execução — criando administrador principal e família...");

    const adminEmail = "pracidesandrade@hotmail.com";
    const adminPasswordEnv = process.env.SEED_ADMIN_PASSWORD || "TrocarSenha123!";
    const passwordHash = await bcrypt.hash(adminPasswordEnv, 10);

    await prisma.user.create({
      data: {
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

    console.log(`Admin: ${adminEmail} / senha inicial: ${adminPasswordEnv} (troque após o primeiro login)`);
  } else {
    console.log("Seed: família já existe, pulando criação de usuários.");
  }

  console.log("Seed: garantindo categorias padrão...");
  await upsertCategories();
  console.log("Seed concluído.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
