import mongoose, { Schema, Document, Model } from "mongoose";
const SaleItemSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    productName: { type: String, required: true },
    sku: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);
export interface ISale extends Document {
  saleNumber: string;
  items: any[];
  subtotal: number;
  customerName: string;
  customerPhone: string;
  paymentMethod: "cash" | "card" | "upi" | "bank_transfer" | "other";
  paymentStatus: "paid" | "pending";
  status: "completed" | "voided";
  notes: string;
  soldAt: Date;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}
const SaleSchema = new Schema<ISale>(
  {
    saleNumber: { type: String, required: true, unique: true, trim: true },
    items: {
      type: [SaleItemSchema],
      validate: [(v: any[]) => v.length > 0, "At least one item is required"],
    }as any,
    subtotal: { type: Number, required: true, min: 0 },
    customerName: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "Walk-in customer",
    },
    customerPhone: { type: String, trim: true, maxlength: 30, default: "" },
    paymentMethod: {
      type: String,
      enum: ["cash", "card", "upi", "bank_transfer", "other"],
      default: "cash",
    },
    paymentStatus: { type: String, enum: ["paid", "pending"], default: "paid" },
    status: {
      type: String,
      enum: ["completed", "voided"],
      default: "completed",
    },
    notes: { type: String, trim: true, maxlength: 1000, default: "" },
    soldAt: { type: Date, default: Date.now },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);
SaleSchema.index({ soldAt: -1 });
SaleSchema.index({ status: 1, paymentStatus: 1 });
export const Sale: Model<ISale> =
  mongoose.models.Sale || mongoose.model<ISale>("Sale", SaleSchema);
export default Sale;
