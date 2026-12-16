import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/inventory_management';

async function seed() {
  console.log('Connecting to MongoDB at:', MONGO_URI);
  await mongoose.connect(MONGO_URI);

  const db = mongoose.connection.db;
  console.log('Clearing existing collections...');
  await db.collection('users').deleteMany({});
  await db.collection('categories').deleteMany({});
  await db.collection('products').deleteMany({});
  await db.collection('inventorytransactions').deleteMany({});

  console.log('Creating admin user...');
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash('password123', salt);
  const now = new Date();

  const adminResult = await db.collection('users').insertOne({
    name: 'Admin User',
    email: 'admin@example.com',
    password: hashedPassword,
    role: 'admin',
    createdAt: now,
    updatedAt: now,
  });
  const adminId = adminResult.insertedId;

  console.log('Inserting categories...');
  const catDefs = [
    { name: 'Electronics', description: 'Electronic hardware, accessories and peripherals' },
    { name: 'Office Supplies', description: 'Stationery, paper and day-to-day office consumables' },
    { name: 'Warehouse Equipment', description: 'Storage racks, packaging materials and tools' },
    { name: 'Ergonomic Furniture', description: 'Ergonomic chairs, sit-stand desks and accessories' },
  ];

  const catDocs = await Promise.all(
    catDefs.map(async (c) => {
      const res = await db.collection('categories').insertOne({
        ...c,
        createdBy: adminId,
        createdAt: now,
        updatedAt: now,
      });
      return { _id: res.insertedId, name: c.name };
    })
  );

  console.log('Inserting products...');
  const productDefs = [
    { name: 'Wireless Ergonomic Mouse', sku: 'ELEC-101', catIdx: 0, quantity: 65, unitPrice: 1299, supplierName: 'LogiTech Distro', status: 'In Stock', threshold: 15 },
    { name: 'USB-C Multiport Adapter 7-in-1', sku: 'ELEC-102', catIdx: 0, quantity: 8, unitPrice: 2499, supplierName: 'Anker Logistics', status: 'Low Stock', threshold: 10 },
    { name: 'Mechanical TKL Keyboard', sku: 'ELEC-103', catIdx: 0, quantity: 0, unitPrice: 4299, supplierName: 'Keychron Corp', status: 'Out of Stock', threshold: 10 },
    { name: 'Heavy Duty Thermal Label Printer', sku: 'ELEC-104', catIdx: 0, quantity: 14, unitPrice: 12450, supplierName: 'Zebra Tech', status: 'In Stock', threshold: 5 },
    { name: 'Multipurpose A4 Copier Paper (5 Reams)', sku: 'OFF-201', catIdx: 1, quantity: 180, unitPrice: 1350, supplierName: 'PaperWorld Supplies', status: 'In Stock', threshold: 30 },
    { name: 'Permanent Industrial Markers (Box of 24)', sku: 'OFF-202', catIdx: 1, quantity: 4, unitPrice: 580, supplierName: 'PaperWorld Supplies', status: 'Low Stock', threshold: 10 },
    { name: 'Heavy Duty Packing Tape (6 Rolls)', sku: 'WAR-301', catIdx: 2, quantity: 95, unitPrice: 450, supplierName: 'PackPro Direct', status: 'In Stock', threshold: 20 },
    { name: 'Industrial Hand Pallet Truck 2.5T', sku: 'WAR-302', catIdx: 2, quantity: 2, unitPrice: 28500, supplierName: 'HeavyHaul Equipment', status: 'Low Stock', threshold: 2 },
    { name: 'Ergonomic High-Back Mesh Chair', sku: 'FURN-401', catIdx: 3, quantity: 18, unitPrice: 14999, supplierName: 'Featherlite Furnishings', status: 'In Stock', threshold: 5 },
    { name: 'Dual-Motor Electric Standing Desk', sku: 'FURN-402', catIdx: 3, quantity: 5, unitPrice: 27999, supplierName: 'ErgoLife Systems', status: 'Low Stock', threshold: 5 },
  ];

  for (const p of productDefs) {
    const prodRes = await db.collection('products').insertOne({
      name: p.name,
      sku: p.sku,
      category: catDocs[p.catIdx]._id,
      description: `${p.name} - official stocked inventory SKU`,
      quantity: p.quantity,
      unitPrice: p.unitPrice,
      supplierName: p.supplierName,
      status: p.status,
      lowStockThreshold: p.threshold,
      createdBy: adminId,
      createdAt: now,
      updatedAt: now,
    });

    if (p.quantity > 0) {
      await db.collection('inventorytransactions').insertOne({
        product: prodRes.insertedId,
        type: 'initial',
        quantityChanged: p.quantity,
        quantityBefore: 0,
        quantityAfter: p.quantity,
        reason: 'Initial seed stock',
        performedBy: adminId,
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  console.log('Database seeded successfully!');
  console.log('Login credentials:');
  console.log('  Email: admin@example.com');
  console.log('  Password: password123');
  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
