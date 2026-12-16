import mongoose, { Schema, Document, Model } from 'mongoose';

const DEFAULT_LOW_STOCK_THRESHOLD = Number(process.env.LOW_STOCK_THRESHOLD) || 10;

export type ProductStatus = 'In Stock' | 'Low Stock' | 'Out of Stock';

export interface IProduct extends Document {
  name: string;
  sku: string;
  category: mongoose.Types.ObjectId;
  description: string;
  quantity: number;
  unitPrice: number;
  supplierName: string;
  supplier?: mongoose.Types.ObjectId;
  status: ProductStatus;
  lowStockThreshold: number;
  createdBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ProductSchema = new Schema<IProduct>(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: 150,
    },
    sku: {
      type: String,
      required: [true, 'SKU is required'],
      unique: true,
      trim: true,
      uppercase: true,
      maxlength: 50,
    },
    category: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [0, 'Quantity cannot be negative'],
      default: 0,
    },
    unitPrice: {
      type: Number,
      required: [true, 'Unit price is required'],
      min: [0, 'Unit price cannot be negative'],
    },
    supplier: { type: Schema.Types.ObjectId, ref: 'Supplier', default: null },
    supplierName: {
      type: String,
      trim: true,
      maxlength: 150,
      default: '',
    },
    status: {
      type: String,
      enum: ['In Stock', 'Low Stock', 'Out of Stock'],
      default: 'In Stock',
    },
    lowStockThreshold: {
      type: Number,
      default: DEFAULT_LOW_STOCK_THRESHOLD,
      min: 0,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

export function computeProductStatus(quantity: number, threshold: number): ProductStatus {
  if (quantity <= 0) return 'Out of Stock';
  if (quantity <= threshold) return 'Low Stock';
  return 'In Stock';
}

// Auto-compute status whenever document is saved
ProductSchema.pre('save', function (next) {
  const threshold = this.lowStockThreshold ?? DEFAULT_LOW_STOCK_THRESHOLD;
  this.status = computeProductStatus(this.quantity, threshold);
  next();
});

ProductSchema.index({ name: 'text', sku: 'text' });

export const Product: Model<IProduct> =
  mongoose.models.Product || mongoose.model<IProduct>('Product', ProductSchema);
export default Product;
