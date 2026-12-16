import User from '@/models/User';
import Category from '@/models/Category';
import Product from '@/models/Product';
import InventoryTransaction from '@/models/InventoryTransaction';

/**
 * Ensures an admin user exists so the default credentials always work immediately.
 */
export async function ensureAdminUser(): Promise<void> {
  try {
    const existingAdmin = await User.findOne({ email: 'admin@example.com' });
    if (!existingAdmin) {
      console.log('No admin found. Auto-bootstrapping default admin user...');
      const admin = await User.create({
        name: 'Admin User',
        email: 'admin@example.com',
        password: 'password123',
        role: 'admin',
        authProvider: 'local',
      });

      // If categories are also empty, auto-create initial sample data
      const catCount = await Category.countDocuments();
      if (catCount === 0) {
        console.log('Seeding initial categories and products...');
        const categories = await Category.insertMany([
          { name: 'Electronics', description: 'Hardware, devices and peripherals', createdBy: admin._id },
          { name: 'Office Supplies', description: 'Stationery and consumables', createdBy: admin._id },
          { name: 'Warehouse Tools', description: 'Storage and packaging equipment', createdBy: admin._id },
        ]);

        const sampleProducts = [
          { name: 'Wireless Ergonomic Mouse', sku: 'ELEC-101', category: categories[0]._id, quantity: 65, unitPrice: 1299, supplierName: 'LogiTech Distro', lowStockThreshold: 15, status: 'In Stock' },
          { name: 'USB-C Multiport Hub 7-in-1', sku: 'ELEC-102', category: categories[0]._id, quantity: 8, unitPrice: 2499, supplierName: 'Anker Logistics', lowStockThreshold: 10, status: 'Low Stock' },
          { name: 'Mechanical TKL Keyboard', sku: 'ELEC-103', category: categories[0]._id, quantity: 0, unitPrice: 4299, supplierName: 'Keychron Corp', lowStockThreshold: 10, status: 'Out of Stock' },
          { name: 'A4 Copier Paper (5 Reams)', sku: 'OFF-201', category: categories[1]._id, quantity: 180, unitPrice: 1350, supplierName: 'PaperWorld Supplies', lowStockThreshold: 30, status: 'In Stock' },
          { name: 'Heavy Duty Packing Tape', sku: 'WAR-301', category: categories[2]._id, quantity: 95, unitPrice: 450, supplierName: 'PackPro Direct', lowStockThreshold: 20, status: 'In Stock' },
        ];

        const products = await Product.create(
          sampleProducts.map((p) => ({
            ...p,
            createdBy: admin._id,
            description: `${p.name} - auto-seeded initial catalog entry`,
          }))
        );

        await InventoryTransaction.insertMany(
          products.map((p) => ({
            product: p._id,
            type: 'initial',
            quantityChanged: p.quantity,
            quantityBefore: 0,
            quantityAfter: p.quantity,
            reason: 'Auto-seed initial stock',
            performedBy: admin._id,
          }))
        );
      }
    }
  } catch (err) {
    console.warn('Auto-bootstrap admin check failed (DB might be connecting):', err);
  }
}
