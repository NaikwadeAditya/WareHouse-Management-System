'use client';

import React, { useEffect, useState } from 'react';
import Modal from './Modal';
import { ProductItem, InventoryTransactionItem } from '@/types';
import { Spinner, EmptyState } from './FormControls';
import { FiTrendingUp, FiTrendingDown, FiClock, FiUser, FiLayers } from 'react-icons/fi';

interface StockHistoryModalProps {
  open: boolean;
  onClose: () => void;
  product: ProductItem | null;
  token: string | null;
}

export const StockHistoryModal: React.FC<StockHistoryModalProps> = ({
  open,
  onClose,
  product,
  token,
}) => {
  const [history, setHistory] = useState<InventoryTransactionItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !product) return;

    setLoading(true);
    fetch(`/api/inventory/${product._id}/history`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setHistory(data.data || []);
        }
      })
      .catch((err) => console.error('History fetch error:', err))
      .finally(() => setLoading(false));
  }, [open, product, token]);

  if (!product) return null;

  return (
    <Modal
      title="Inventory Audit Log & History"
      subtitle={`SKU: ${product.sku} — ${product.name}`}
      open={open}
      onClose={onClose}
      maxWidth="max-w-xl"
    >
      {loading ? (
        <div className="flex justify-center py-12">
          <Spinner size={32} />
        </div>
      ) : history.length === 0 ? (
        <EmptyState
          title="No transactions logged"
          message="No stock adjustments or inventory logs have been recorded for this item yet."
        />
      ) : (
        <div className="space-y-3">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider mb-2">
            Recorded Stock Movements ({history.length})
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
            {history.map((tx) => {
              const isIncrease = tx.type === 'increase' || tx.type === 'initial';
              return (
                <div
                  key={tx._id}
                  className="p-3.5 bg-white dark:bg-slate-900 flex items-start justify-between gap-3 text-xs hover:bg-slate-50/60 dark:hover:bg-slate-850/40 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 border mt-0.5 ${
                        tx.type === 'initial'
                          ? 'bg-brand-50 border-brand-200 text-brand-600 dark:bg-brand-950/60 dark:border-brand-800'
                          : tx.type === 'increase'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-600 dark:bg-emerald-950/60 dark:border-emerald-800'
                          : 'bg-rose-50 border-rose-200 text-rose-600 dark:bg-rose-950/60 dark:border-rose-800'
                      }`}
                    >
                      {tx.type === 'initial' ? (
                        <FiLayers className="text-sm" />
                      ) : tx.type === 'increase' ? (
                        <FiTrendingUp className="text-sm" />
                      ) : (
                        <FiTrendingDown className="text-sm" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-bold capitalize ${
                            tx.type === 'reduce'
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {tx.type === 'initial' ? 'Initial Stock' : tx.type}
                        </span>
                        <span className="font-mono text-slate-700 dark:text-slate-300">
                          {tx.quantityBefore} → {tx.quantityAfter} units
                        </span>
                      </div>
                      {tx.reason && (
                        <p className="text-slate-600 dark:text-slate-400 mt-1 italic font-sans">
                          "{tx.reason}"
                        </p>
                      )}
                      <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-1.5">
                        <span className="flex items-center gap-1">
                          <FiClock className="text-[10px]" />
                          {new Date(tx.createdAt).toLocaleString('en-US', {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })}
                        </span>
                        {tx.performedBy && (
                          <span className="flex items-center gap-1">
                            <FiUser className="text-[10px]" /> {tx.performedBy.name}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span
                      className={`inline-block font-mono font-bold text-sm px-2 py-0.5 rounded ${
                        isIncrease
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                          : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400'
                      }`}
                    >
                      {isIncrease ? `+${tx.quantityChanged}` : `-${tx.quantityChanged}`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex justify-end mt-6 pt-3 border-t border-slate-100 dark:border-slate-800">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-md text-xs font-semibold uppercase tracking-wider text-slate-700 bg-slate-100 hover:bg-slate-200 dark:text-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors"
        >
          Close
        </button>
      </div>
    </Modal>
  );
};

export default StockHistoryModal;
