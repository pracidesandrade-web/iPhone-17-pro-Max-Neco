import type { Session } from "next-auth";

export type SessionUser = {
  id: string;
  role: "ADMIN" | "MEMBER";
  relation: string;
  permissions?: {
    canCreateExpense: boolean;
    canCreateIncome: boolean;
    canEdit: boolean;
    canDelete: boolean;
    canViewFamilyFinance: boolean;
    canViewPatrimony: boolean;
    canManageFamily: boolean;
    canManageWhatsApp: boolean;
    isFinancialAdmin: boolean;
  } | null;
};

export function getSessionUser(session: Session | null): SessionUser | null {
  if (!session?.user) return null;
  return session.user as unknown as SessionUser;
}

export function isAdmin(user: SessionUser | null): boolean {
  return user?.role === "ADMIN";
}

export function can(user: SessionUser | null, permission: keyof NonNullable<SessionUser["permissions"]>): boolean {
  if (!user) return false;
  if (isAdmin(user)) return true;
  return Boolean(user.permissions?.[permission]);
}
