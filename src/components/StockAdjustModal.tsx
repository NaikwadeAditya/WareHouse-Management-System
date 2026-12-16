'use client';

import React, { useState, FormEvent } from 'react';
import Modal from './Modal';
import { FieldWrapper, TextInput, TextArea } from './FormControls';
import { ProductItem } from '@/types';
import toast from 'react-hot-toast';
import { FiPlus, FiMinus } from 'react-icons/fi';

interface StockAdjustModalProps {
  open: boolean;
  onClose: () => void;
  product: ProductItem | null;
  token: string | null;
  onSuccess: () => void;
}

export const StockAdjustModal: React.FC<StockAdjustModalProps> = ({
  open,
  onClose,
  product,
  token,
  onSuccess,
}) => {
  const [type, setType] = useState<'increase' | 'reduce'>('increase');
  const [quantity, setQuantity] = useState(1);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!product) return null;

  const resultingQty =
    type === 'increase' ? product.quantity + quantity : product.quantity - quantity;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (quantity <= 0) {
      setError('Adjustment quantity must be greater than zero');
      return;
    }
    if (type === 'reduce' && quantity > product.quantity) {
      setError(`Cannot reduce more than current stock quantity (${product.quantity})`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/inventory/${product._id}/adjust`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ type, quantity, reason }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to adjust stock');
      }

      toast.success(
        `Stock ${type === 'increase' ? 'replenished' : 'reduced'} successfully (+/- ${quantity})`
      );
      setQuantity(1);
      setReason('');
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Stock adjustment failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title="Adjust Inventory Stock"
      subtitle={`SKU: ${product.sku} — ${product.name}`}
      open={open}
      onClose={onClose}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit}>
        <div className="bg-slate-50 dark:bg-slate-800/60 rounded-md p-3 mb-4 border border-slate-200 dark:border-slate-700/80 flex justify-between items-center text-xs">
          <span className="text-slate-500 dark:text-slate-400 font-medium uppercase tracking-wider">
            Current In-Warehouse Stock
          </span>
          <span className="font-mono text-base font-bold text-slate-900 dark:text-white">
            {product.quantity} units
          </span>
        </div>

        {/* Operation Selection */}
        <div className="grid grid-cols-2 gap-2.5 mb-4">
          <button
            type="button"
            onClick={() => setType('increase')}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-md text-xs font-semibold uppercase tracking-wider border transition-all ${
              type === 'increase'
                ? 'bg-emerald-500/10 border-emerald-500 text-emerald-600 dark:text-emerald-400 shadow-xs'
                : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <FiPlus className="text-base" /> Stock In (+ Receive)
          </button>
          <button
            type="button"
            onClick={() => setType('reduce')}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-md text-xs font-semibold uppercase tracking-wider border transition-all ${
              type === 'reduce'
                ? 'bg-rose-500/10 border-rose-500 text-rose-600 dark:text-rose-400 shadow-xs'
                : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <FiMinus className="text-base" /> Stock Out (- Dispatch)
          </button>
        </div>

        <FieldWrapper label="Units to Adjust" required>
          <TextInput
            type="number"
            min={1}
            value={quantity}
            onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value, 10) || 1))}
          />
        </FieldWrapper>

        <FieldWrapper label="Adjustment Reason / Note" helpText="Logged for inventory audit trail">
          <TextArea
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Purchase order PO-4482 received / Damaged goods written off"
          />
        </FieldWrapper>

        {error && (
          <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-400 text-xs rounded-md p-2.5 mb-4 font-medium">
            {error}
          </div>
        )}

        <div className="bg-slate-50 dark:bg-slate-800/40 rounded-md p-3 mb-5 border border-slate-200 dark:border-slate-700/60 flex items-center justify-between text-xs">
          <span className="text-slate-500 dark:text-slate-400 font-medium">
            Projected Resulting Stock:
          </span>
          <span
            className={`font-mono text-base font-bold ${
              resultingQty < 0
                ? 'text-rose-600'
                : resultingQty <= (product.lowStockThreshold || 10)
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {resultingQty} units
          </span>
        </div>

        <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-md text-xs font-semibold uppercase tracking-wider text-slate-700 bg-slate-100 hover:bg-slate-200 dark:text-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className={`px-5 py-2 rounded-md text-xs font-semibold uppercase tracking-wider text-white shadow-sm transition-colors disabled:opacity-60 ${
              type === 'increase'
                ? 'bg-emerald-600 hover:bg-emerald-700'
                : 'bg-rose-600 hover:bg-rose-700'
            }`}
          >
            {submitting ? 'Applying...' : 'Confirm Stock Adjustment'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default StockAdjustModal;
