import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { getUserFromRequest } from '@/lib/auth';
import { writeAuditLog } from '@/lib/audit';

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const user = await getUserFromRequest(req);
    if (user) await writeAuditLog({ actor: user, action: 'LOGOUT', entity: 'Session', description: `${user.name} signed out` });
  } catch (error) { console.error('Logout audit error:', error); }
  const response = NextResponse.json({ success: true, message: 'Logged out successfully' });
  response.cookies.set('token', '', { httpOnly: true, expires: new Date(0), path: '/' });
  return response;
}
