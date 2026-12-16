import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Product from '@/models/Product';
import { getUserFromRequest } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    const products = await Product.find().populate('category', 'name').sort({ name: 1 });

    const header = [
      'Name',
      'SKU',
      'Category',
      'Description',
      'Quantity',
      'Unit Price',
      'Supplier',
      'Status',
      'Date Added',
      'Last Updated',
    ];

    const escapeCSV = (val: any) => `"${String(val ?? '').replace(/"/g, '""')}"`;

    const rows = products.map((p: any) =>
      [
        p.name,
        p.sku,
        p.category?.name || 'Uncategorized',
        p.description || '',
        p.quantity,
        p.unitPrice,
        p.supplierName || '',
        p.status,
        new Date(p.createdAt).toISOString(),
        new Date(p.updatedAt).toISOString(),
      ]
        .map(escapeCSV)
        .join(',')
    );

    const csv = [header.map(escapeCSV).join(','), ...rows].join('\n');

    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="inventory-export.csv"',
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
