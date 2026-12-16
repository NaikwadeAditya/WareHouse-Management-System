'use client';

import React, { useState, useEffect, Suspense, FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { FieldWrapper, TextInput } from '@/components/FormControls';
import GoogleAuthButton from '@/components/GoogleAuthButton';
import { MdOutlineWarehouse } from 'react-icons/md';
import { FiMail, FiLock, FiArrowRight, FiShield, FiAlertCircle } from 'react-icons/fi';
import toast from 'react-hot-toast';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();
  const [email, setEmail] = useState('admin@example.com');
  const [password, setPassword] = useState('password123');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const errorParam = searchParams.get('error');

    if (errorParam) {
      const errorMessages: Record<string, string> = {
        OAuthSignin: 'Could not start Google sign-in. Check your OAuth configuration.',
        OAuthCallback: 'Google sign-in callback failed. Please try again.',
        OAuthCreateAccount: 'Could not create account from Google profile.',
        OAuthAccountNotLinked: 'This email is already registered with a different sign-in method.',
        Callback: 'Authentication callback error. Please try again.',
        CredentialsSignin: 'Invalid email or password.',
        Default: 'An authentication error occurred. Please try again.',
      };
      setError(errorMessages[errorParam] || `Authentication error: ${errorParam}`);
    }
  }, [searchParams]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const res = await login(email, password);
      if (res.success) {
        toast.success('Authenticated successfully');
        router.push('/');
      } else {
        setError(res.message || 'Invalid email or password');
      }
    } catch (err: any) {
      setError(err.message || 'Authentication error');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoCreds = () => {
    setEmail('admin@example.com');
    setPassword('password123');
    setError('');
  };

  return (
    <div className="w-full max-w-md">
      {/* Brand Header */}
      <div className="flex flex-col items-center mb-8 text-center">
        <div className="w-12 h-12 rounded-xl bg-brand-600 text-white flex items-center justify-center shadow-md mb-3">
          <MdOutlineWarehouse className="text-2xl" />
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          WareHouse Management System
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs">
          Warehouse Stock Control, Logistics Telemetry & Audit Management
        </p>
      </div>

      {/* Login Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 shadow-sm">
        <div className="mb-6 pb-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Sign In</h2>
            <p className="text-xs text-slate-400 mt-0.5">Signin to Your Account</p>
          </div>
          <span className="text-[10px] font-mono uppercase bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-2 py-0.5 rounded font-semibold">
            
          </span>
        </div>

        {/* 1. Google Login Option */}
        {/* <div className="mb-5">
          <GoogleAuthButton label="Continue with Google" />
        </div> */}

        {/* Divider */}
        {/* <div className="relative flex py-2 items-center mb-5">
          <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
          <span className="flex-shrink mx-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            or sign in with password
          </span>
          <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
        </div> */}

        {/* Error notification */}
        {/* {error && (
          <div className="flex items-start gap-2 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-400 text-xs rounded-md p-3 mb-4 font-medium leading-relaxed">
            <FiAlertCircle className="text-base shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )} */}

        {/* Email/Password Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <FieldWrapper label="Work Email" required>
            <div className="relative">
              <FiMail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="admin@example.com"
                className="w-full pl-9 pr-3.5 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-850 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
            </div>
          </FieldWrapper>

          <FieldWrapper label="Password" required>
            <div className="relative">
              <FiLock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••••••••"
                className="w-full pl-9 pr-3.5 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-850 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-brand-600"
              />
            </div>
          </FieldWrapper>

          <button
            type="submit"
            disabled={submitting}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-md bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold uppercase tracking-wider transition-colors shadow-sm disabled:opacity-60"
          >
            {submitting ? 'Verifying...' : 'Sign In to Console'}{' '}
            <FiArrowRight className="text-sm" />
          </button>
        </form>

        {/* Quick Demo Helper Box */}
        <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-850/60 -mx-6 sm:-mx-8 -mb-6 sm:-mb-8 p-4 rounded-b-xl flex items-center justify-between text-xs">
          {/* <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
            <FiShield className="text-brand-600 text-sm" />
            <span>
              Demo Admin: <code className="font-mono font-bold text-slate-700 dark:text-slate-300">admin@example.com</code>
            </span>
          </div> */}
          <button
            type="button"
            onClick={fillDemoCreds}
            className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline"
          >
            Autofill
          </button>
        </div>
      </div>

      {/* Add a New Functionality, that Sends Request to the Admin to Create the Employee Account. */}
      {/* <p className="text-center text-xs text-slate-500 dark:text-slate-400 mt-6">
        Need a new operator account?{' '}
        <Link
          href="/register"
          className="text-brand-600 dark:text-brand-400 font-bold hover:underline"
        >
          Register Here
        </Link>
      </p> */}
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 dark:bg-slate-950 px-4 py-12">
      <Suspense fallback={<div className="text-xs text-slate-400">Loading Console...</div>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
