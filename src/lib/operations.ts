import { NextRequest, NextResponse } from 'next/server';
import { getUserFromRequest, isAdmin } from '@/lib/auth';
export async function requireUser(req: NextRequest) {
  const user = await getUserFromRequest(req);
  if (!user) return { user: null, response: NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 }) };
  return { user, response: null };
}
export async function requireAdmin(req: NextRequest) {
  const auth = await requireUser(req);
  if (auth.response) return auth;
  if (!isAdmin(auth.user)) return { user: null, response: NextResponse.json({ success: false, message: 'Admin access required' }, { status: 403 }) };
  return auth;
}
export function validObjectId(value: string) {
  return /^[0-9a-fA-F]{24}$/.test(value);
}
export function positiveInteger(value: unknown) {
  return Number.isSafeInteger(Number(value)) && Number(value) > 0;
}
