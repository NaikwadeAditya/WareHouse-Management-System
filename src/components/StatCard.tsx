import React from 'react';
import { IconType } from 'react-icons';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: IconType;
  tone?: 'default' | 'warning' | 'danger' | 'success';
  subtitle?: string;
}

const toneStyles: Record<
  string,
  { iconBox: string; iconColor: string; valueColor: string; borderAccent: string }
> = {
  default: {
    iconBox: 'bg-slate-50',
    iconColor: 'text-[#1E3A8A]',
    valueColor: 'text-[#0F172A]',
    borderAccent: 'border-l-[#1E3A8A]',
  },
  success: {
    iconBox: 'bg-[#DCFCE7]',
    iconColor: 'text-[#166534]',
    valueColor: 'text-[#0F172A]',
    borderAccent: 'border-l-emerald-600',
  },
  warning: {
    iconBox: 'bg-[#FEF3C7]',
    iconColor: 'text-[#92400E]',
    valueColor: 'text-[#92400E]',
    borderAccent: 'border-l-amber-500',
  },
  danger: {
    iconBox: 'bg-[#FEE2E2]',
    iconColor: 'text-[#991B1B]',
    valueColor: 'text-[#991B1B]',
    borderAccent: 'border-l-rose-600',
  },
};

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  icon: Icon,
  tone = 'default',
  subtitle,
}) => {
  const current = toneStyles[tone] || toneStyles.default;

  return (
    <div
      className={`bg-white border border-[#E2E8F0] rounded-lg p-5 flex items-start justify-between border-l-4 ${current.borderAccent}`}
    >
      <div className="min-w-0 pr-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#475569] truncate">
          {label}
        </p>
        <p className={`text-2xl font-bold mt-1.5 tracking-tight tabular-nums ${current.valueColor}`}>{value}</p>
        {subtitle && (
          <p className="text-xs text-[#64748B] mt-1 truncate">{subtitle}</p>
        )}
      </div>
      <div
        className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 border border-[#E2E8F0] ${current.iconBox} ${current.iconColor}`}
      >
        <Icon className="text-xl" />
      </div>
    </div>
  );
};

export default StatCard;
