import mongoose, { Schema, Document, Model } from 'mongoose';
export interface IActivityLog extends Document {
  action: string; entity: string; entityId?: mongoose.Types.ObjectId; description: string;
  metadata?: Record<string, any>; performedBy: mongoose.Types.ObjectId; role: 'admin' | 'employee' | 'user';
  createdAt: Date; updatedAt: Date;
}
const ActivityLogSchema = new Schema<IActivityLog>({
  action: { type: String, required: true, trim: true, maxlength: 80 },
  entity: { type: String, required: true, trim: true, maxlength: 80 },
  entityId: { type: Schema.Types.ObjectId },
  description: { type: String, required: true, trim: true, maxlength: 500 },
  metadata: { type: Schema.Types.Mixed, default: {} },
  performedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  role: { type: String, enum: ['admin', 'employee', 'user'], required: true },
}, { timestamps: true });
ActivityLogSchema.index({ createdAt: -1 });
ActivityLogSchema.index({ performedBy: 1, createdAt: -1 });
export const ActivityLog: Model<IActivityLog> = mongoose.models.ActivityLog || mongoose.model<IActivityLog>('ActivityLog', ActivityLogSchema);
export default ActivityLog;
