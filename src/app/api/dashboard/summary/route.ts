import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Product from '@/models/Product';
import Category from '@/models/Category';
import { getUserFromRequest } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    const [
      totalProducts,
      totalCategories,
      stockAgg,
      lowStockCount,
      outOfStockCount,
      byCategory,
      recentAlerts,
    ] = await Promise.all([
      Product.countDocuments(),
      Category.countDocuments(),
      Product.aggregate([
        {
          $group: {
            _id: null,
            totalQuantity: { $sum: '$quantity' },
            totalValue: { $sum: { $multiply: ['$quantity', '$unitPrice'] } },
          },
        },
      ]),
      Product.countDocuments({ status: 'Low Stock' }),
      Product.countDocuments({ status: 'Out of Stock' }),
      Product.aggregate([
        {
          $group: {
            _id: '$category',
            count: { $sum: 1 },
            quantity: { $sum: '$quantity' },
          },
        },
        {
          $lookup: {
            from: 'categories',
            localField: '_id',
            foreignField: '_id',
            as: 'category',
          },
        },
        {
          $unwind: {
            path: '$category',
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $project: {
            _id: 0,
            categoryName: { $ifNull: ['$category.name', 'Uncategorized'] },
            count: 1,
            quantity: 1,
          },
        },
        { $sort: { count: -1 } },
      ]),
      // 5 most urgent low or out of stock items for quick dashboard alerts
      Product.find({ status: { $in: ['Low Stock', 'Out of Stock'] } })
        .populate('category', 'name')
        .sort({ quantity: 1 })
        .limit(5)
        .lean(),
    ]);

    const totalStockQuantity = stockAgg[0]?.totalQuantity || 0;
    const totalStockValue = stockAgg[0]?.totalValue || 0;
    const inStockItems = Math.max(0, totalProducts - lowStockCount - outOfStockCount);

    return NextResponse.json({
      success: true,
      data: {
        totalProducts,
        totalCategories,
        totalStockQuantity,
        totalStockValue,
        lowStockItems: lowStockCount,
        outOfStockItems: outOfStockCount,
        inStockItems,
        byCategory,
        recentAlerts,
      },
    });
  } catch (error: any) {
    console.error('Dashboard summary error:', error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
