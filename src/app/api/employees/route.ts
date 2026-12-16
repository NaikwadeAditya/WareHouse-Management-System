import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { getUserFromRequest } from '@/lib/auth';
import User from '@/models/User';
import { writeAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

async function requireAdmin(req: NextRequest) {
  const user = await getUserFromRequest(req);
  if (!user) return { user: null, response: NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 }) };
  if (user.role !== 'admin') return { user: null, response: NextResponse.json({ success: false, message: 'Admin access required' }, { status: 403 }) };
  return { user, response: null };
}

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const auth = await requireAdmin(req);
    if (auth.response) return auth.response;
    const employees = await User.find({ role: { $in: ['employee', 'user'] } }).sort({ createdAt: -1 }).select('name email role authProvider createdAt');
    return NextResponse.json({ success: true, data: employees.map((employee) => ({ id: employee._id.toString(), name: employee.name, email: employee.email, role: 'employee', authProvider: employee.authProvider, createdAt: employee.createdAt })) });
  } catch (error: any) {
    console.error('Employees list error:', error);
    return NextResponse.json({ success: false, message: 'Unable to load employees' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const auth = await requireAdmin(req);
    if (auth.response) return auth.response;
    const { name, email, password } = await req.json();
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!cleanName || !/^\S+@\S+\.\S+$/.test(cleanEmail) || typeof password !== 'string' || password.length < 8) {
      return NextResponse.json({ success: false, message: 'Enter a valid name, email and password (minimum 8 characters)' }, { status: 400 });
    }
    if (await User.exists({ email: cleanEmail })) {
      return NextResponse.json({ success: false, message: 'An account with this email already exists' }, { status: 409 });
    }
    const employee = await User.create({ name: cleanName, email: cleanEmail, password, role: 'employee', authProvider: 'local' });
    await writeAuditLog({ actor: auth.user!, action: 'CREATE', entity: 'Employee', entityId: employee._id, description: `Created employee account for ${employee.name}` });
    return NextResponse.json({ success: true, data: employee.toSafeObject(), message: 'Employee account created successfully' }, { status: 201 });
  } catch (error: any) {
    console.error('Employee creation error:', error);
    return NextResponse.json({ success: false, message: 'Unable to create employee account' }, { status: 500 });
  }
}
