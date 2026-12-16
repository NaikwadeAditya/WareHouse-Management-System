import {NextRequest,NextResponse} from 'next/server';import {connectDB} from '@/lib/mongodb';import Product from '@/models/Product';import Purchase from '@/models/Purchase';import Sale from '@/models/Sale';import ActivityLog from '@/models/ActivityLog';import {requireAdmin} from '@/lib/operations';
export const dynamic='force-dynamic';
export async function GET(req:NextRequest){try{await connectDB();const auth=await requireAdmin(req);if(auth.response)return auth.response;const {searchParams}=new URL(req.url);const now=new Date();const start=searchParams.get('start')?new Date(searchParams.get('start')!):new Date(now.getFullYear(),now.getMonth(),1);const end=searchParams.get('end')?new Date(searchParams.get('end')!):new Date(now.getFullYear(),now.getMonth()+1,1);if(Number.isNaN(start.getTime())||Number.isNaN(end.getTime())||start>=end)return NextResponse.json({success:false,message:'Invalid report date range'},{status:400});const range={ $gte:start,$lt:end };
 const [stock,purchaseAgg,saleAgg,topProducts,recentActivity,lowStock,lowStockCount]=await Promise.all([
 Product.aggregate([{$group:{_id:null,skuCount:{$sum:1},units:{$sum:'$quantity'},inventoryValue:{$sum:{$multiply:['$quantity','$unitPrice']}}}}]),
 Purchase.aggregate([{$match:{status:'received',receivedAt:range}},{$group:{_id:null,orders:{$sum:1},spend:{$sum:'$subtotal'}}}]),
 Sale.aggregate([{$match:{status:'completed',soldAt:range}},{$unwind:'$items'},{$group:{_id:null,orders:{$addToSet:'$_id'},revenue:{$sum:'$items.lineTotal'},units:{$sum:'$items.quantity'}}},{$project:{_id:0,orders:{$size:'$orders'},revenue:1,units:1}}]),
 Sale.aggregate([{$match:{status:'completed',soldAt:range}},{$unwind:'$items'},{$group:{_id:'$items.product',name:{$first:'$items.productName'},sku:{$first:'$items.sku'},unitsSold:{$sum:'$items.quantity'},sales:{$sum:'$items.lineTotal'}}},{$sort:{unitsSold:-1}},{$limit:10}]),
 ActivityLog.find({createdAt:range}).populate('performedBy','name').sort({createdAt:-1}).limit(10).lean(),
 Product.find({status:{$in:['Low Stock','Out of Stock']}}).select('name sku quantity lowStockThreshold status').sort({quantity:1}).limit(10).lean(),
 Product.countDocuments({status:{$in:['Low Stock','Out of Stock']}})
 ]);
 return NextResponse.json({success:true,data:{period:{start,end},inventory:{skuCount:stock[0]?.skuCount||0,units:stock[0]?.units||0,value:stock[0]?.inventoryValue||0,lowStockCount},purchases:{orders:purchaseAgg[0]?.orders||0,spend:purchaseAgg[0]?.spend||0},sales:{orders:saleAgg[0]?.orders||0,revenue:saleAgg[0]?.revenue||0,units:saleAgg[0]?.units||0},topProducts,lowStock,recentActivity}});
 }catch(e){console.error(e);return NextResponse.json({success:false,message:'Unable to generate reports'},{status:500});}}
