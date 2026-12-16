import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Purchase from '@/models/Purchase';
import Supplier from '@/models/Supplier';
import Product from '@/models/Product';
import { requireUser, positiveInteger, validObjectId } from '@/lib/operations';
import { writeAuditLog } from '@/lib/audit';
export const dynamic='force-dynamic';
export async function GET(req:NextRequest){try{await connectDB();const auth=await requireUser(req);if(auth.response)return auth.response;
 const rows=await Purchase.find().populate('supplier','name companyName').populate('createdBy','name email').populate('receivedBy','name').sort({createdAt:-1}).limit(200).lean();return NextResponse.json({success:true,data:rows});
}catch(e){console.error(e);return NextResponse.json({success:false,message:'Unable to load purchases'},{status:500});}}
export async function POST(req:NextRequest){try{await connectDB();const auth=await requireUser(req);if(auth.response)return auth.response;const body=await req.json();
 const {supplierId,productId,quantity,unitCost,notes}=body;
 if(!validObjectId(supplierId)||!validObjectId(productId)||!positiveInteger(quantity)||!Number.isFinite(Number(unitCost))||Number(unitCost)<0)return NextResponse.json({success:false,message:'Select a supplier and product, and enter a positive quantity and valid unit cost'},{status:400});
 const [supplier,product]=await Promise.all([Supplier.findOne({_id:supplierId,isActive:true}),Product.findById(productId)]);if(!supplier||!product)return NextResponse.json({success:false,message:'Supplier or product not found/active'},{status:404});
 const count=await Purchase.countDocuments();const purchaseNumber=`PO-${new Date().getFullYear()}-${String(count+1).padStart(5,'0')}-${Date.now().toString().slice(-4)}`;
 const qty=Number(quantity),cost=Number(unitCost);const purchase=await Purchase.create({purchaseNumber,supplier:supplier._id,items:[{product:product._id,productName:product.name,sku:product.sku,quantity:qty,unitCost:cost,lineTotal:qty*cost}],subtotal:qty*cost,status:'ordered',notes:notes||'',createdBy:auth.user!._id});
 await writeAuditLog({actor:auth.user!,action:'CREATE',entity:'Purchase',entityId:purchase._id,description:`Created purchase order ${purchase.purchaseNumber}`,metadata:{supplier:supplier.name,total:purchase.subtotal}});
 return NextResponse.json({success:true,data:purchase,message:'Purchase order created. Receive it to add stock.'},{status:201});
}catch(e){console.error(e);return NextResponse.json({success:false,message:'Unable to create purchase order'},{status:500});}}
