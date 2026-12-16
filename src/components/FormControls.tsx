import React, { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { BiErrorCircle, BiPackage } from 'react-icons/bi';

interface FieldWrapperProps {
  label: string;
  error?: string;
  children: ReactNode;
  required?: boolean;
  helpText?: string;
}

export const FieldWrapper = ({ label, error, children, required, helpText }: FieldWrapperProps) => (
  <div className="mb-4">
    <div className="flex justify-between items-center mb-1.5">
      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
        {label}
        {required && <span className="text-rose-500 ml-1 font-bold">*</span>}
      </label>
      {helpText && <span className="text-[11px] text-slate-400">{helpText}</span>}
    </div>
    {children}
    {error && (
      <p className="flex items-center gap-1 text-xs text-rose-600 dark:text-rose-400 mt-1 font-medium">
        <BiErrorCircle className="text-sm shrink-0" /> {error}
      </p>
    )}
  </div>
);

const baseInputClass =
  'w-full px-3.5 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm transition-all focus:outline-none focus:ring-2 focus:ring-brand-600 focus:border-brand-600 dark:focus:ring-brand-500 placeholder:text-slate-400 shadow-sm disabled:opacity-60 disabled:bg-slate-50 dark:disabled:bg-slate-850';

export const TextInput = (props: InputHTMLAttributes<HTMLInputElement>) => (
  <input {...props} className={`${baseInputClass} ${props.className || ''}`} />
);

export const TextArea = (props: TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <textarea {...props} className={`${baseInputClass} ${props.className || ''}`} />
);

export const Select = (props: SelectHTMLAttributes<HTMLSelectElement>) => (
  <div className="relative">
    <select
      {...props}
      className={`${baseInputClass} appearance-none pr-8 cursor-pointer ${props.className || ''}`}
    >
      {props.children}
    </select>
    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-500">
      <svg className="h-4 w-4 fill-current" viewBox="0 0 20 20">
        <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
      </svg>
    </div>
  </div>
);

export const Spinner = ({ size = 24 }: { size?: number }) => (
  <div
    className="animate-spin rounded-full border-2 border-slate-200 dark:border-slate-700 border-t-brand-600 dark:border-t-brand-400"
    style={{ width: size, height: size }}
  />
);

export const EmptyState = ({
  title,
  message,
  action,
}: {
  title: string;
  message: string;
  action?: ReactNode;
}) => (
  <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
    <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-3">
      <BiPackage className="text-2xl" />
    </div>
    <p className="text-slate-800 dark:text-slate-200 font-semibold text-base">{title}</p>
    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mb-4 leading-relaxed">
      {message}
    </p>
    {action}
  </div>
);
