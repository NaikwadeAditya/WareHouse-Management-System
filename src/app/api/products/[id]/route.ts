import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Product, { computeProductStatus } from '@/models/Product';
import InventoryTransaction from '@/models/InventoryTransaction';
import { getUserFromRequest } from '@/lib/auth';
import { writeAuditLog } from '@/lib/audit';

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectDB();
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    const product = await Product.findById(params.id).populate('category', 'name');
    if (!product) {
      return NextResponse.json({ success: false, message: 'Product not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: product });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectDB();
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    if (user.role !== 'admin') {
      return NextResponse.json({ success: false, message: 'Only admins can edit product details' }, { status: 403 });
    }

    const body = await req.json();
    const existing = await Product.findById(params.id);
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Product not found' }, { status: 404 });
    }

    // Check SKU collision if SKU changed
    if (body.sku && body.sku.toUpperCase() !== existing.sku) {
      const collision = await Product.findOne({
        sku: body.sku.toUpperCase(),
        _id: { $ne: params.id },
      });
      if (collision) {
        return NextResponse.json(
          { success: false, message: `Product with SKU "${body.sku.toUpperCase()}" already exists` },
          { status: 409 }
        );
      }
    }

    const quantityBefore = existing.quantity;

    if (body.name !== undefined) existing.name = body.name.trim();
    if (body.sku !== undefined) existing.sku = body.sku.trim().toUpperCase();
    if (body.category !== undefined) existing.category = body.category;
    if (body.description !== undefined) existing.description = body.description.trim();
    if (body.supplierName !== undefined) existing.supplierName = body.supplierName.trim();
    if (body.unitPrice !== undefined) existing.unitPrice = Number(body.unitPrice);
    if (body.lowStockThreshold !== undefined) existing.lowStockThreshold = Number(body.lowStockThreshold);

    if (body.quantity !== undefined) {
      existing.quantity = Math.max(0, Number(body.quantity));
    }

    // Recalculate status
    existing.status = computeProductStatus(existing.quantity, existing.lowStockThreshold);
    await existing.save();

    // Log transaction if quantity was modified directly
    if (body.quantity !== undefined && existing.quantity !== quantityBefore) {
      const diff = existing.quantity - quantityBefore;
      await InventoryTransaction.create({
        product: existing._id,
        type: diff >= 0 ? 'increase' : 'reduce',
        quantityChanged: Math.abs(diff),
        quantityBefore,
        quantityAfter: existing.quantity,
        reason: 'Manual edit via product update',
        performedBy: user._id,
      });
    }

    await writeAuditLog({ actor: user, action: 'UPDATE', entity: 'Product', entityId: existing._id, description: `Updated product ${existing.name}`, metadata: { sku: existing.sku } });
    const populated = await existing.populate('category', 'name');
    return NextResponse.json({ success: true, data: populated });
  } catch (error: any) {
    console.error('Update product error:', error);
    if (error.code === 11000) {
      return NextResponse.json(
        { success: false, message: 'Product with this SKU already exists' },
        { status: 409 }
      );
    }
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectDB();
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    // Product master data is restricted to admins
    if (user.role !== 'admin') {
      return NextResponse.json(
        { success: false, message: 'Admin role required to delete products' },
        { status: 403 }
      );
    }

    const product = await Product.findByIdAndDelete(params.id);
    if (!product) {
      return NextResponse.json({ success: false, message: 'Product not found' }, { status: 404 });
    }

    await writeAuditLog({ actor: user, action: 'DELETE', entity: 'Product', entityId: product._id, description: `Deleted product ${product.name}`, metadata: { sku: product.sku } });
    await InventoryTransaction.deleteMany({ product: product._id });
    return NextResponse.json({ success: true, message: 'Product deleted', data: {} });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
