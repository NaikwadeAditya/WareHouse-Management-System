import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Supplier from '@/models/Supplier';
import Product from '@/models/Product';
import { requireAdmin, validObjectId } from '@/lib/operations';
import { writeAuditLog } from '@/lib/audit';
export async function PATCH(req: NextRequest, { params }: { params:{id:string} }) {
  try { await connectDB(); const auth=await requireAdmin(req); if(auth.response)return auth.response;
    if(!validObjectId(params.id)) return NextResponse.json({success:false,message:'Invalid supplier id'},{status:400});
    const body=await req.json(); const allowed=['name','companyName','email','phone','address','notes','isActive']; const update:any={};
    for(const key of allowed) if(body[key]!==undefined) update[key]=body[key];
    if(update.name!==undefined && !String(update.name).trim()) return NextResponse.json({success:false,message:'Supplier name is required'},{status:400});
    const supplier=await Supplier.findByIdAndUpdate(params.id,update,{new:true,runValidators:true});
    if(!supplier)return NextResponse.json({success:false,message:'Supplier not found'},{status:404});
    await writeAuditLog({actor:auth.user!,action:'UPDATE',entity:'Supplier',entityId:supplier._id,description:`Updated supplier ${supplier.name}`});
    return NextResponse.json({success:true,data:supplier});
  } catch(e){console.error(e);return NextResponse.json({success:false,message:'Unable to update supplier'},{status:500});}
}
export async function DELETE(req:NextRequest,{params}:{params:{id:string}}){
  try{await connectDB();const auth=await requireAdmin(req);if(auth.response)return auth.response;
    if(!validObjectId(params.id))return NextResponse.json({success:false,message:'Invalid supplier id'},{status:400});
    const supplier=await Supplier.findById(params.id);if(!supplier)return NextResponse.json({success:false,message:'Supplier not found'},{status:404});
    const linked=await Product.exists({supplier:supplier._id});if(linked)return NextResponse.json({success:false,message:'Supplier is linked to products. Deactivate it instead of deleting.'},{status:409});
    supplier.isActive=false;await supplier.save();
    await writeAuditLog({actor:auth.user!,action:'DEACTIVATE',entity:'Supplier',entityId:supplier._id,description:`Deactivated supplier ${supplier.name}`});
    return NextResponse.json({success:true,message:'Supplier deactivated'});
  }catch(e){console.error(e);return NextResponse.json({success:false,message:'Unable to deactivate supplier'},{status:500});}
}
