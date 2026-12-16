import { NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import CredentialsProvider from 'next-auth/providers/credentials';
import { connectDB } from './mongodb';
import User from '@/models/User';
import { ensureAdminUser } from './bootstrap';
import { generateToken } from './auth';

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    }),
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;
        await connectDB();
        await ensureAdminUser();

        const cleanEmail = credentials.email.toLowerCase().trim();
        const user = await User.findOne({ email: cleanEmail }).select('+password');
        if (!user || !user.password) return null;

        const isMatch = await user.comparePassword(credentials.password);
        if (!isMatch) return null;

        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role === 'admin' ? 'admin' : 'employee',
          image: user.avatar,
        };
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider === 'google') {
        try {
          await connectDB();
          const email = user.email?.toLowerCase().trim();
          if (!email) return false;

          let dbUser = await User.findOne({ email });
          if (!dbUser) {
            dbUser = await User.create({
              name: user.name || email.split('@')[0],
              email,
              googleId: account.providerAccountId,
              avatar: user.image || (profile as any)?.picture || '',
              authProvider: 'google',
              role: 'employee',
            });
          } else {
            // Update Google info if not set
            if (account.providerAccountId && !dbUser.googleId) {
              dbUser.googleId = account.providerAccountId;
            }
            if (user.image && !dbUser.avatar) {
              dbUser.avatar = user.image;
            }
            if (!dbUser.authProvider) {
              dbUser.authProvider = 'google';
            }
            await dbUser.save();
          }
        } catch (err) {
          console.error('Error saving Google user to MongoDB:', err);
          return false;
        }
      }
      return true;
    },
    async jwt({ token, user, account }) {
      if (user) {
        await connectDB();
        const dbUser = await User.findOne({ email: user.email?.toLowerCase().trim() });
        if (dbUser) {
          token.id = dbUser._id.toString();
          token.role = dbUser.role === 'admin' ? 'admin' : 'employee';
          token.avatar = dbUser.avatar;
          token.jwtToken = generateToken(dbUser._id.toString());
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.id;
        (session.user as any).role = token.role;
        (session.user as any).avatar = token.avatar;
        (session.user as any).jwtToken = token.jwtToken;
      }
      return session;
    },
  },
  session: {
    strategy: 'jwt',
  },
  secret:
    process.env.NEXTAUTH_SECRET ||
    process.env.JWT_SECRET ||
    'super_secret_stockpilot_jwt_key_2026_inventory_management',
  pages: {
    signIn: '/login',
    error: '/login',
  },
};
