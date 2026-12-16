import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import Product, { computeProductStatus } from '@/models/Product';
import InventoryTransaction from '@/models/InventoryTransaction';
import { getUserFromRequest } from '@/lib/auth';
import { writeAuditLog } from '@/lib/audit';

export async function POST(
  req: NextRequest,
  { params }: { params: { productId: string } }
) {
  let session: mongoose.ClientSession | undefined;
  try {
    await connectDB();
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { type, quantity, reason } = body;
    const amount = Number(quantity);
    if (!['increase', 'reduce'].includes(type) || !Number.isSafeInteger(amount) || amount <= 0) {
      return NextResponse.json(
        { success: false, message: 'Choose increase or reduce and enter a positive whole-number quantity' },
        { status: 400 }
      );
    }

    session = await mongoose.startSession();
    let result: any;
    await session.withTransaction(async () => {
      const product = await Product.findById(params.productId).session(session!);
      if (!product) throw new Error('PRODUCT_NOT_FOUND');

      const quantityBefore = product.quantity;
      const quantityAfter = type === 'increase' ? quantityBefore + amount : quantityBefore - amount;
      if (quantityAfter < 0) throw new Error('INSUFFICIENT_STOCK');

      const update = await Product.updateOne(
        { _id: product._id, quantity: quantityBefore },
        { $set: { quantity: quantityAfter, status: computeProductStatus(quantityAfter, product.lowStockThreshold) } },
        { session }
      );
      if (update.modifiedCount !== 1) throw new Error('STOCK_CONFLICT');

      const [transaction] = await InventoryTransaction.create([{
        product: product._id,
        type,
        quantityChanged: amount,
        quantityBefore,
        quantityAfter,
        reason: String(reason || '').trim(),
        performedBy: user._id,
      }], { session });

      await writeAuditLog({
        actor: user,
        action: 'STOCK_ADJUSTMENT',
        entity: 'Product',
        entityId: product._id,
        description: `${type === 'increase' ? 'Increased' : 'Reduced'} ${product.name} stock by ${amount}`,
        metadata: { type, quantity: amount, quantityBefore, quantityAfter, reason: reason || '' },
        session,
      });
      result = { productId: product._id, transaction };
    });

    const updatedProduct = await Product.findById(result.productId).populate('category', 'name');
    return NextResponse.json({ success: true, data: { product: updatedProduct, transaction: result.transaction } });
  } catch (error: any) {
    console.error('Inventory adjustment error:', error);
    const message = error.message === 'PRODUCT_NOT_FOUND'
      ? 'Product not found'
      : error.message === 'INSUFFICIENT_STOCK'
      ? 'Cannot reduce stock below zero'
      : error.message === 'STOCK_CONFLICT'
      ? 'Stock changed during this adjustment. Please retry.'
      : 'Unable to adjust inventory';
    return NextResponse.json({ success: false, message }, { status: message === 'Product not found' ? 404 : 400 });
  } finally {
    if (session) await session.endSession();
  }
}
