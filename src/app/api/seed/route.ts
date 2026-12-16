import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { getUserFromRequest } from '@/lib/auth';
import Category from '@/models/Category';
import Product from '@/models/Product';
import InventoryTransaction from '@/models/InventoryTransaction';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    await connectDB();

    // Require authentication — only logged-in users can seed
    const currentUser = await getUserFromRequest(req);
    if (!currentUser) {
      return NextResponse.json(
        { success: false, message: 'You must be logged in to seed data' },
        { status: 401 }
      );
    }

    // Only admins can seed
    if (currentUser.role !== 'admin') {
      return NextResponse.json(
        { success: false, message: 'Only admin users can seed demo data' },
        { status: 403 }
      );
    }

    // Clear inventory data ONLY (preserve all user accounts!)
    await Promise.all([
      Category.deleteMany({}),
      Product.deleteMany({}),
      InventoryTransaction.deleteMany({}),
    ]);

    // Create categories
    const categoryDefs = [
      { name: 'Electronics', description: 'Electronic hardware, accessories and peripherals' },
      { name: 'Office Supplies', description: 'Stationery, paper and day-to-day office consumables' },
      { name: 'Warehouse Equipment', description: 'Storage racks, packaging materials and tools' },
      { name: 'Ergonomic Furniture', description: 'Ergonomic chairs, sit-stand desks and accessories' },
    ];

    const categories = await Category.insertMany(
      categoryDefs.map((c) => ({ ...c, createdBy: currentUser._id }))
    );

    // Create products with realistic stock levels
    const productDefs = [
      { name: 'Wireless Ergonomic Mouse', sku: 'ELEC-101', category: categories[0]._id, quantity: 65, unitPrice: 1299, supplierName: 'LogiTech Distro', lowStockThreshold: 15 },
      { name: 'USB-C Multiport Adapter 7-in-1', sku: 'ELEC-102', category: categories[0]._id, quantity: 8, unitPrice: 2499, supplierName: 'Anker Logistics', lowStockThreshold: 10 },
      { name: 'Mechanical TKL Keyboard', sku: 'ELEC-103', category: categories[0]._id, quantity: 0, unitPrice: 4299, supplierName: 'Keychron Corp', lowStockThreshold: 10 },
      { name: 'Heavy Duty Thermal Label Printer', sku: 'ELEC-104', category: categories[0]._id, quantity: 14, unitPrice: 12450, supplierName: 'Zebra Tech', lowStockThreshold: 5 },
      { name: 'Multipurpose A4 Copier Paper (5 Reams)', sku: 'OFF-201', category: categories[1]._id, quantity: 180, unitPrice: 1350, supplierName: 'PaperWorld Supplies', lowStockThreshold: 30 },
      { name: 'Permanent Industrial Markers (Box of 24)', sku: 'OFF-202', category: categories[1]._id, quantity: 4, unitPrice: 580, supplierName: 'PaperWorld Supplies', lowStockThreshold: 10 },
      { name: 'Heavy Duty Packing Tape (6 Rolls)', sku: 'WAR-301', category: categories[2]._id, quantity: 95, unitPrice: 450, supplierName: 'PackPro Direct', lowStockThreshold: 20 },
      { name: 'Industrial Hand Pallet Truck 2.5T', sku: 'WAR-302', category: categories[2]._id, quantity: 2, unitPrice: 28500, supplierName: 'HeavyHaul Equipment', lowStockThreshold: 2 },
      { name: 'Ergonomic High-Back Mesh Chair', sku: 'FURN-401', category: categories[3]._id, quantity: 18, unitPrice: 14999, supplierName: 'Featherlite Furnishings', lowStockThreshold: 5 },
      { name: 'Dual-Motor Electric Standing Desk', sku: 'FURN-402', category: categories[3]._id, quantity: 5, unitPrice: 27999, supplierName: 'ErgoLife Systems', lowStockThreshold: 5 },
    ];

    const products = await Product.create(
      productDefs.map((p) => ({
        ...p,
        createdBy: currentUser._id,
        description: `${p.name} - official stocked inventory SKU`,
      }))
    );

    // Create initial inventory transactions
    await InventoryTransaction.insertMany(
      products.map((p) => ({
        product: p._id,
        type: 'initial',
        quantityChanged: p.quantity,
        quantityBefore: 0,
        quantityAfter: p.quantity,
        reason: 'Initial seed stock',
        performedBy: currentUser._id,
      }))
    );

    return NextResponse.json({
      success: true,
      message: `Database seeded with ${products.length} products across ${categories.length} categories`,
      counts: {
        categories: categories.length,
        products: products.length,
      },
    });
  } catch (error: any) {
    console.error('Seed error:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
