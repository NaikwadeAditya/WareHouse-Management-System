import mongoose from 'mongoose';
import ActivityLog from '@/models/ActivityLog';
import { IUser } from '@/models/User';

export async function writeAuditLog(input: {
  actor: IUser; action: string; entity: string; entityId?: mongoose.Types.ObjectId | string;
  description: string; metadata?: Record<string, any>; session?: mongoose.ClientSession;
}) {
  const entry = new ActivityLog({
    action: input.action, entity: input.entity, entityId: input.entityId,
    description: input.description, metadata: input.metadata || {},
    performedBy: input.actor._id, role: input.actor.role,
  });
  await entry.save(input.session ? { session: input.session } : undefined);
  return entry;
}
