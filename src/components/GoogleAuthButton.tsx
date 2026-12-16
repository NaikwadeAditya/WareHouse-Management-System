'use client';

import React, { useState } from 'react';
import { signIn } from 'next-auth/react';
import { FcGoogle } from 'react-icons/fc';

interface GoogleAuthButtonProps {
  label?: string;
  callbackUrl?: string;
}

/**
 * Production Google OAuth 2.0 Button
 * Strictly adheres to Google Branding Guidelines (Neutral border, official G logo)
 * Immediately triggers real Google OAuth redirect with zero modals.
 */
export const GoogleAuthButton: React.FC<GoogleAuthButtonProps> = ({
  label = 'Continue with Google',
  callbackUrl = '/',
}) => {
  const [loading, setLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    try {
      setLoading(true);
      await signIn('google', { callbackUrl });
    } catch (err) {
      console.error('Google sign in error:', err);
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleGoogleSignIn}
      disabled={loading}
      className="w-full h-11 flex items-center justify-center gap-3 px-4 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 text-slate-700 dark:text-slate-200 text-sm font-medium tracking-normal transition-all duration-150 shadow-xs hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
    >
      <FcGoogle className="text-xl shrink-0" />
      <span>{loading ? 'Redirecting to Google...' : label}</span>
    </button>
  );
};

export default GoogleAuthButton;
