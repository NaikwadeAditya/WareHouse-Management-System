import { NextRequest } from 'next/server';
import jwt from 'jsonwebtoken';
import { getToken } from 'next-auth/jwt';
import { connectDB } from './mongodb';
import User, { IUser } from '@/models/User';

const JWT_SECRET =
  process.env.NEXTAUTH_SECRET ||
  process.env.JWT_SECRET ||
  'super_secret_stockpilot_jwt_key_2026_inventory_management';
const JWT_EXPIRES_IN = '7d';

export interface TokenPayload {
  id: string;
  role?: string;
}

export function generateToken(userId: string): string {
  return jwt.sign({ id: userId }, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  });
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as TokenPayload;
  } catch {
    return null;
  }
}

export async function getUserFromRequest(req: NextRequest | Request): Promise<IUser | null> {
  await connectDB();

  // 1. Check Authorization header: Bearer <token>
  const authHeader = req.headers.get('authorization') || req.headers.get('Authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    const payload = verifyToken(token);
    if (payload?.id) {
      const user = await User.findById(payload.id);
      if (user) return user;
    }
  }

  // 2. Check direct Cookie: token=<token>
  let directToken: string | undefined;
  if ('cookies' in req && typeof (req as NextRequest).cookies?.get === 'function') {
    directToken = (req as NextRequest).cookies.get('token')?.value;
  } else {
    const cookieHeader = req.headers.get('cookie') || '';
    const match = cookieHeader.match(/token=([^;]+)/);
    if (match) directToken = match[1];
  }

  if (directToken) {
    const payload = verifyToken(directToken);
    if (payload?.id) {
      const user = await User.findById(payload.id);
      if (user) return user;
    }
  }

  // 3. Check NextAuth session token via getToken
  try {
    const nextAuthToken = await getToken({
      req: req as any,
      secret: JWT_SECRET,
    });

    if (nextAuthToken) {
      if (nextAuthToken.id) {
        const user = await User.findById(nextAuthToken.id);
        if (user) return user;
      }
      if (nextAuthToken.email) {
        const user = await User.findOne({ email: (nextAuthToken.email as string).toLowerCase().trim() });
        if (user) return user;
      }
    }
  } catch (err) {
    // silently continue if next-auth token extraction fails
  }

  return null;
}

/** Use after getUserFromRequest; always checks the database-backed user role. */
export function isAdmin(user: IUser | null | undefined): boolean {
  return user?.role === 'admin';
}
