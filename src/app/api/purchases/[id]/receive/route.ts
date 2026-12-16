import { NextRequest, NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import Purchase from '@/models/Purchase';
import Product, { computeProductStatus } from '@/models/Product';
import InventoryTransaction from '@/models/InventoryTransaction';
import { requireUser, validObjectId } from '@/lib/operations';
import { writeAuditLog } from '@/lib/audit';
export async function POST(req:NextRequest,{params}:{params:{id:string}}){
 let session:mongoose.ClientSession|undefined;
 try{await connectDB();const auth=await requireUser(req);if(auth.response)return auth.response;if(!validObjectId(params.id))return NextResponse.json({success:false,message:'Invalid purchase id'},{status:400});
 session=await mongoose.startSession();let result:any;await session.withTransaction(async()=>{
  const purchase=await Purchase.findById(params.id).session(session!);if(!purchase)throw new Error('PURCHASE_NOT_FOUND');if(purchase.status!=='ordered')throw new Error('PURCHASE_NOT_RECEIVABLE');
  for(const item of purchase.items){const product=await Product.findById(item.product).session(session!);if(!product)throw new Error(`PRODUCT_MISSING:${item.productName}`);
   const before=product.quantity,after=before+item.quantity;const update=await Product.updateOne({_id:product._id,quantity:before},{$inc:{quantity:item.quantity},$set:{status:computeProductStatus(after,product.lowStockThreshold)}},{session});if(update.modifiedCount!==1)throw new Error('STOCK_CONFLICT');
   await InventoryTransaction.create([{product:product._id,type:'increase',quantityChanged:item.quantity,quantityBefore:before,quantityAfter:after,reason:`Purchase received: ${purchase.purchaseNumber}`,performedBy:auth.user!._id}],{session});
  }
  purchase.status='received';purchase.receivedAt=new Date();purchase.receivedBy=auth.user!._id;await purchase.save({session});
  await writeAuditLog({actor:auth.user!,action:'RECEIVE',entity:'Purchase',entityId:purchase._id,description:`Received purchase order ${purchase.purchaseNumber}`,metadata:{total:purchase.subtotal},session});result=purchase;
 });return NextResponse.json({success:true,data:result,message:'Purchase received and stock updated'});
 }catch(e:any){console.error(e);const msg=e.message==='PURCHASE_NOT_FOUND'?'Purchase not found':e.message==='PURCHASE_NOT_RECEIVABLE'?'Only ordered purchases can be received':e.message==='STOCK_CONFLICT'?'Stock changed during receipt. Please retry.':e.message?.startsWith('PRODUCT_MISSING:')?'A product on this purchase no longer exists':'Unable to receive purchase';return NextResponse.json({success:false,message:msg},{status:msg==='Purchase not found'?404:400});}finally{if(session)await session.endSession();}}
