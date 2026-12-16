export type UserRole = 'admin' | 'employee';

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  authProvider?: 'local' | 'google';
  createdAt: string;
}

export interface CategoryItem {
  _id: string;
  name: string;
  description: string;
  productCount?: number;
  createdAt: string;
  updatedAt: string;
}

export type ProductStatus = 'In Stock' | 'Low Stock' | 'Out of Stock';

export interface ProductItem {
  _id: string;
  name: string;
  sku: string;
  category: CategoryItem | string;
  description: string;
  quantity: number;
  unitPrice: number;
  supplierName: string;
  status: ProductStatus;
  lowStockThreshold: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProductFormValues {
  name: string;
  sku: string;
  category: string;
  description: string;
  quantity: number;
  unitPrice: number;
  supplierName: string;
  lowStockThreshold: number;
}

export interface DashboardSummary {
  totalProducts: number;
  totalCategories: number;
  totalStockQuantity: number;
  totalStockValue: number;
  lowStockItems: number;
  outOfStockItems: number;
  inStockItems: number;
  byCategory: { categoryName: string; count: number; quantity: number }[];
}

export interface InventoryTransactionItem {
  _id: string;
  product: string | { _id: string; name: string; sku: string };
  type: 'increase' | 'reduce' | 'initial';
  quantityChanged: number;
  quantityBefore: number;
  quantityAfter: number;
  reason: string;
  performedBy?: { name: string; email: string };
  createdAt: string;
}

export interface PaginatedProductsResponse {
  success: boolean;
  count: number;
  total: number;
  page: number;
  totalPages: number;
  data: ProductItem[];
}
