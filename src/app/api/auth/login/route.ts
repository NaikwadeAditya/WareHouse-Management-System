import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import User from '@/models/User';
import { generateToken } from '@/lib/auth';
import { ensureAdminUser } from '@/lib/bootstrap';
import { writeAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    // Auto-bootstrap admin user if this is the first run
    await ensureAdminUser();

    const body = await req.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { success: false, message: 'Please provide email and password' },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: cleanEmail }).select('+password');

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: `No account found with email "${cleanEmail}". Click Register to create an account, or use Demo credentials.`,
        },
        { status: 401 }
      );
    }

    if (user.authProvider === 'google' && !user.password) {
      return NextResponse.json(
        {
          success: false,
          message: 'This account was registered via Google. Please use "Continue with Google" to sign in.',
        },
        { status: 400 }
      );
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return NextResponse.json(
        { success: false, message: 'Invalid password. If using the demo admin, the password is: password123' },
        { status: 401 }
      );
    }

    await writeAuditLog({ actor: user, action: 'LOGIN', entity: 'Session', description: `${user.name} signed in successfully` });
    const token = generateToken(user._id.toString());
    const safeUser = user.toSafeObject();

    const response = NextResponse.json({
      success: true,
      data: {
        user: safeUser,
        token,
      },
    });

    response.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60,
    });

    return response;
  } catch (error: any) {
    console.error('Login error:', error);
    return NextResponse.json(
      {
        success: false,
        message:
          error.name === 'MongooseServerSelectionError'
            ? 'Cannot connect to MongoDB. Please ensure your MongoDB service is running.'
            : error.message || 'Internal server error during authentication',
      },
      { status: 500 }
    );
  }
}
