import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Supplier from '@/models/Supplier';
import Product from '@/models/Product';
import { requireUser, requireAdmin } from '@/lib/operations';
import { writeAuditLog } from '@/lib/audit';
export const dynamic = 'force-dynamic';
export async function GET(req: NextRequest) {
  try { await connectDB(); const auth = await requireUser(req); if (auth.response) return auth.response;
    const rows = await Supplier.find(auth.user!.role === 'admin' ? {} : { isActive: true }).sort({ name: 1 }).lean();
    return NextResponse.json({ success: true, data: rows });
  } catch (e) { console.error(e); return NextResponse.json({ success:false, message:'Unable to load suppliers' }, { status:500 }); }
}
export async function POST(req: NextRequest) {
  try { await connectDB(); const auth = await requireAdmin(req); if (auth.response) return auth.response;
    const body = await req.json(); const name = String(body.name || '').trim();
    if (!name) return NextResponse.json({ success:false, message:'Supplier name is required' }, { status:400 });
    const supplier = await Supplier.create({ name, companyName: body.companyName || '', email: body.email || '', phone: body.phone || '', address: body.address || '', notes: body.notes || '', createdBy: auth.user!._id });
    await writeAuditLog({ actor:auth.user!, action:'CREATE', entity:'Supplier', entityId:supplier._id, description:`Created supplier ${supplier.name}` });
    return NextResponse.json({ success:true, data:supplier }, { status:201 });
  } catch (e:any) { if (e.code===11000) return NextResponse.json({success:false,message:'Supplier already exists'}, {status:409}); console.error(e); return NextResponse.json({success:false,message:'Unable to create supplier'}, {status:500}); }
}
