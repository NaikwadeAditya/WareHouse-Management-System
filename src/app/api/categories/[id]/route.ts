import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Category from '@/models/Category';
import Product from '@/models/Product';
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

    const category = await Category.findById(params.id);
    if (!category) {
      return NextResponse.json({ success: false, message: 'Category not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: category });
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
      return NextResponse.json({ success: false, message: 'Only admins can edit categories' }, { status: 403 });
    }

    const body = await req.json();
    const { name, description } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ success: false, message: 'Category name is required' }, { status: 400 });
    }

    const collision = await Category.findOne({
      name: name.trim(),
      _id: { $ne: params.id },
    });
    if (collision) {
      return NextResponse.json(
        { success: false, message: 'Category with this name already exists' },
        { status: 409 }
      );
    }

    const category = await Category.findByIdAndUpdate(
      params.id,
      {
        name: name.trim(),
        description: description !== undefined ? description.trim() : '',
      },
      { new: true, runValidators: true }
    );

    if (!category) {
      return NextResponse.json({ success: false, message: 'Category not found' }, { status: 404 });
    }

    await writeAuditLog({ actor: user, action: 'UPDATE', entity: 'Category', entityId: category._id, description: `Updated category ${category.name}` });
    return NextResponse.json({ success: true, data: category });
  } catch (error: any) {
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

    if (user.role !== 'admin') {
      return NextResponse.json(
        { success: false, message: 'Admin role required to delete categories' },
        { status: 403 }
      );
    }

    // Safety guard: prevent deleting category if products are assigned
    const inUse = await Product.countDocuments({ category: params.id });
    if (inUse > 0) {
      return NextResponse.json(
        {
          success: false,
          message: `Cannot delete category: ${inUse} product(s) are assigned to it. Please reassign or delete them first.`,
        },
        { status: 400 }
      );
    }

    const category = await Category.findByIdAndDelete(params.id);
    if (!category) {
      return NextResponse.json({ success: false, message: 'Category not found' }, { status: 404 });
    }

    await writeAuditLog({ actor: user, action: 'DELETE', entity: 'Category', entityId: category._id, description: `Deleted category ${category.name}` });
    return NextResponse.json({ success: true, message: 'Category deleted', data: {} });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
