'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { FiUsers, FiUserPlus, FiMail, FiShield } from 'react-icons/fi';
import toast from 'react-hot-toast';

type Employee = { id: string; name: string; email: string; role: 'employee'; authProvider: string; createdAt: string };

export default function EmployeesPage() {
  const { user, token, loading } = useAuth();
  const router = useRouter();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [fetching, setFetching] = useState(true);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const loadEmployees = async () => {
    setFetching(true);
    try {
      const response = await fetch('/api/employees', { headers: token ? { Authorization: `Bearer ${token}` } : {} });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Unable to load employees');
      setEmployees(result.data || []);
    } catch (error: any) {
      toast.error(error.message || 'Unable to load employees');
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    if (!loading && user?.role !== 'admin') router.replace('/');
  }, [loading, user, router]);

  useEffect(() => {
    if (token && user?.role === 'admin') loadEmployees();
  }, [token, user?.role]);

  const createEmployee = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await fetch('/api/employees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ name, email, password }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Could not create employee');
      toast.success('Employee account created');
      setName(''); setEmail(''); setPassword('');
      await loadEmployees();
    } catch (error: any) {
      toast.error(error.message || 'Could not create employee');
    } finally {
      setSaving(false);
    }
  };

  if (loading || user?.role !== 'admin') return null;

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">Employee Management</h1>
          <span className="rounded bg-slate-200 px-2 py-0.5 text-xs font-mono font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">{employees.length} Employees</span>
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Create employee login accounts and review who has access to StockPilot.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <form onSubmit={createEmployee} className="h-fit space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-2 flex items-center gap-2"><FiUserPlus className="text-brand-600" /><h2 className="text-sm font-bold text-slate-900 dark:text-white">Add New Employee</h2></div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Full name<input required value={name} onChange={e => setName(e.target.value)} className="mt-1.5 w-full rounded-md border border-slate-300 bg-transparent px-3 py-2.5 text-sm outline-none focus:border-brand-600 dark:border-slate-700" placeholder="Employee name" /></label>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Email address<input required type="email" value={email} onChange={e => setEmail(e.target.value)} className="mt-1.5 w-full rounded-md border border-slate-300 bg-transparent px-3 py-2.5 text-sm outline-none focus:border-brand-600 dark:border-slate-700" placeholder="employee@company.com" /></label>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">Temporary password<input required minLength={8} type="password" value={password} onChange={e => setPassword(e.target.value)} className="mt-1.5 w-full rounded-md border border-slate-300 bg-transparent px-3 py-2.5 text-sm outline-none focus:border-brand-600 dark:border-slate-700" placeholder="At least 8 characters" /></label>
          <div className="flex items-start gap-2 rounded-md bg-blue-50 p-3 text-[11px] leading-relaxed text-blue-800 dark:bg-blue-950/30 dark:text-blue-300"><FiShield className="mt-0.5 shrink-0" /> New accounts are always assigned the Employee role. Share the temporary password securely and ask the employee to change it after their first sign-in.</div>
          <button disabled={saving} className="flex w-full items-center justify-center gap-2 rounded-md bg-brand-600 px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-white transition hover:bg-brand-700 disabled:opacity-60"> <FiUserPlus /> {saving ? 'Creating...' : 'Create Employee Account'}</button>
        </form>

        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800"><div className="flex items-center gap-2"><FiUsers className="text-brand-600" /><h2 className="text-sm font-bold text-slate-900 dark:text-white">Registered Employees</h2></div><button onClick={loadEmployees} className="text-xs font-semibold text-brand-600 hover:underline">Refresh</button></div>
          {fetching ? <p className="p-8 text-center text-xs text-slate-500">Loading employees...</p> : employees.length === 0 ? <p className="p-8 text-center text-xs text-slate-500">No employee accounts found. Create the first employee using the form.</p> : <div className="divide-y divide-slate-100 dark:divide-slate-800">{employees.map(employee => <div key={employee.id} className="flex items-center justify-between gap-3 px-5 py-4"><div className="flex min-w-0 items-center gap-3"><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-bold uppercase text-brand-700 dark:bg-brand-950/50 dark:text-brand-300">{employee.name[0]}</div><div className="min-w-0"><p className="truncate text-xs font-bold text-slate-900 dark:text-white">{employee.name}</p><p className="mt-1 flex items-center gap-1 truncate text-[11px] text-slate-500"><FiMail />{employee.email}</p></div></div><span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-slate-600 dark:bg-slate-800 dark:text-slate-300">Employee</span></div>)}</div>}
        </section>
      </div>
    </div>
  );
}
