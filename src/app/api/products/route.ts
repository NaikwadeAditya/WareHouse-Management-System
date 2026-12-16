import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Product from '@/models/Product';
import InventoryTransaction from '@/models/InventoryTransaction';
import { getUserFromRequest } from '@/lib/auth';
import { writeAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search');
    const category = searchParams.get('category');
    const status = searchParams.get('status');
    const sortBy = searchParams.get('sortBy') || 'createdAt';
    const order = searchParams.get('order') || 'desc';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '10', 10)));
    const skip = (page - 1) * limit;

    const query: any = {};
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { sku: { $regex: search, $options: 'i' } },
      ];
    }
    if (category) {
      query.category = category;
    }
    if (status) {
      query.status = status;
    }

    const allowedSortFields = ['name', 'quantity', 'unitPrice', 'createdAt', 'updatedAt'];
    const sortField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
    const sortOrder = order === 'asc' ? 1 : -1;

    const [products, total] = await Promise.all([
      Product.find(query)
        .populate('category', 'name')
        .sort({ [sortField]: sortOrder })
        .skip(skip)
        .limit(limit)
        .lean(),
      Product.countDocuments(query),
    ]);

    return NextResponse.json({
      success: true,
      count: products.length,
      total,
      page,
      totalPages: Math.ceil(total / limit) || 1,
      data: products,
    });
  } catch (error: any) {
    console.error('Get products error:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    if (user.role !== 'admin') {
      return NextResponse.json({ success: false, message: 'Only admins can create products' }, { status: 403 });
    }

    const body = await req.json();
    const { name, sku, category, quantity, unitPrice, description, supplierName, lowStockThreshold } = body;

    if (!name || !sku || !category || quantity === undefined || unitPrice === undefined) {
      return NextResponse.json(
        { success: false, message: 'Name, SKU, category, quantity and unit price are required' },
        { status: 400 }
      );
    }

    // Check duplicate SKU
    const existingSku = await Product.findOne({ sku: sku.trim().toUpperCase() });
    if (existingSku) {
      return NextResponse.json(
        { success: false, message: `Product with SKU "${sku.trim().toUpperCase()}" already exists` },
        { status: 409 }
      );
    }

    const product = await Product.create({
      name: name.trim(),
      sku: sku.trim().toUpperCase(),
      category,
      description: description?.trim() || '',
      quantity: Number(quantity),
      unitPrice: Number(unitPrice),
      supplierName: supplierName?.trim() || '',
      lowStockThreshold: lowStockThreshold !== undefined ? Number(lowStockThreshold) : 10,
      createdBy: user._id,
    });

    if (product.quantity > 0) {
      await InventoryTransaction.create({
        product: product._id,
        type: 'initial',
        quantityChanged: product.quantity,
        quantityBefore: 0,
        quantityAfter: product.quantity,
        reason: 'Initial stock on product creation',
        performedBy: user._id,
      });
    }

    await writeAuditLog({ actor: user, action: 'CREATE', entity: 'Product', entityId: product._id, description: `Created product ${product.name}`, metadata: { sku: product.sku, initialQuantity: product.quantity } });

    const populated = await product.populate('category', 'name');

    return NextResponse.json({ success: true, data: populated }, { status: 201 });
  } catch (error: any) {
    console.error('Create product error:', error);
    if (error.code === 11000) {
      return NextResponse.json(
        { success: false, message: 'Product with this SKU already exists' },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to create product' },
      { status: 500 }
    );
  }
}
