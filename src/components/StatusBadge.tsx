import React from 'react';
import { ProductStatus } from '@/types';

interface StatusBadgeProps {
  status: ProductStatus;
  size?: 'sm' | 'md';
}

const styles: Record<ProductStatus, { bg: string; text: string; border: string; dot: string }> = {
  'In Stock': {
    bg: 'bg-[#DCFCE7]',
    text: 'text-[#166534]',
    border: 'border-[#DCFCE7]',
    dot: 'bg-emerald-500',
  },
  'Low Stock': {
    bg: 'bg-[#FEF3C7]',
    text: 'text-[#92400E]',
    border: 'border-[#FEF3C7]',
    dot: 'bg-amber-500',
  },
  'Out of Stock': {
    bg: 'bg-[#FEE2E2]',
    text: 'text-[#991B1B]',
    border: 'border-[#FEE2E2]',
    dot: 'bg-rose-500',
  },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'sm' }) => {
  const current = styles[status] || styles['In Stock'];

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium rounded-full border ${current.bg} ${current.text} ${current.border} ${
        size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-sm'
      }`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${current.dot}`} />
      {status}
    </span>
  );
};

export default StatusBadge;
