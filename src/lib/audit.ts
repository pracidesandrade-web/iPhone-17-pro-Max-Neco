import { prisma } from "@/lib/prisma";
import type { AuditChannel } from "@prisma/client";

export async function logAudit(params: {
  userId?: string | null;
  channel: AuditChannel;
  action: string;
  entityType: string;
  entityId?: string | null;
  before?: unknown;
  after?: unknown;
}) {
  await prisma.auditLog.create({
    data: {
      userId: params.userId ?? null,
      channel: params.channel,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId ?? null,
      before: params.before === undefined ? undefined : (params.before as any),
      after: params.after === undefined ? undefined : (params.after as any),
    },
  });
}
