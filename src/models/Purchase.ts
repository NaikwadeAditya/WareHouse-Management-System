import mongoose, { Schema, Document, Model } from "mongoose";

export type PurchaseStatus = "ordered" | "received" | "cancelled";
const PurchaseItemSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    productName: { type: String, required: true },
    sku: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitCost: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

export interface IPurchase extends Document {
  purchaseNumber: string;
  supplier: mongoose.Types.ObjectId;
  items: any[];
  subtotal: number;
  status: PurchaseStatus;
  notes: string;
  orderedAt: Date;
  receivedAt?: Date;
  createdBy: mongoose.Types.ObjectId;
  receivedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}
const PurchaseSchema = new Schema<IPurchase>(
  {
    purchaseNumber: { type: String, required: true, unique: true, trim: true },
    supplier: { type: Schema.Types.ObjectId, ref: "Supplier", required: true },
    items: {
      type: [PurchaseItemSchema],
      validate: [(v: any[]) => v.length > 0, "At least one item is required"],
    } as any,
    subtotal: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ["ordered", "received", "cancelled"],
      default: "ordered",
    },
    notes: { type: String, trim: true, maxlength: 1000, default: "" },
    orderedAt: { type: Date, default: Date.now },
    receivedAt: Date,
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    receivedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);
PurchaseSchema.index({ createdAt: -1 });
PurchaseSchema.index({ supplier: 1, status: 1 });
export const Purchase: Model<IPurchase> =
  mongoose.models.Purchase ||
  mongoose.model<IPurchase>("Purchase", PurchaseSchema);
export default Purchase;
