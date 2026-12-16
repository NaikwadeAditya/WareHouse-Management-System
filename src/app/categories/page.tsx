'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { CategoryItem } from '@/types';
import CategoryFormModal from '@/components/CategoryFormModal';
import ConfirmDialog from '@/components/ConfirmDialog';
import { Spinner, EmptyState } from '@/components/FormControls';
import toast from 'react-hot-toast';
import { FiPlus, FiTag, FiEdit2, FiTrash2, FiPackage, FiLayers } from 'react-icons/fi';

export default function CategoriesPage() {
  const { user, token } = useAuth();
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CategoryItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/categories', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      if (data.success) {
        setCategories(data.data || []);
      }
    } catch (err) {
      console.error('Failed to load categories:', err);
      toast.error('Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchCategories();
    }
  }, [token]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/categories/${deleteTarget._id}`, {
        method: 'DELETE',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to delete category');
      }

      toast.success(`Category "${deleteTarget.name}" deleted successfully`);
      setDeleteTarget(null);
      fetchCategories();
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete category');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Product Categories
            </h1>
            <span className="text-xs font-mono font-semibold text-slate-500 bg-slate-200 dark:bg-slate-800 px-2 py-0.5 rounded">
              {categories.length} Total
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Group inventory by classification, department or warehouse section. Categories with assigned items cannot be deleted.
          </p>
        </div>

        {user?.role === 'admin' && <button
          onClick={() => {
            setEditingCategory(null);
            setFormOpen(true);
          }}
          className="flex items-center gap-1.5 px-4 py-2 rounded-md bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold uppercase tracking-wider transition-colors shadow-sm self-start sm:self-auto"
        >
          <FiPlus className="text-base" /> New Category
        </button>}
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-24">
          <Spinner size={32} />
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mt-3">
            Loading categories...
          </p>
        </div>
      ) : categories.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
          <EmptyState
            title="No categories defined"
            message="Organize your inventory by creating the first category (e.g. Electronics, Raw Materials)."
            action={user?.role === 'admin' ? <button
              onClick={() => {
                setEditingCategory(null);
                setFormOpen(true);
              }}
              className="px-4 py-2 rounded-md bg-brand-600 text-white text-xs font-bold uppercase hover:bg-brand-700"
            >Create Category</button> : undefined}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {categories.map((cat) => (
            <div
              key={cat._id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="w-10 h-10 rounded-lg bg-brand-50 border border-brand-200 text-brand-600 dark:bg-brand-950/60 dark:border-brand-800 dark:text-brand-400 flex items-center justify-center shadow-xs">
                    <FiTag className="text-lg" />
                  </div>
                  <div className="flex items-center gap-1">
                    {user?.role === 'admin' && <button
                      onClick={() => {
                        setEditingCategory(cat);
                        setFormOpen(true);
                      }}
                      title="Edit Category"
                      className="p-1.5 rounded text-slate-400 hover:text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-950/40 transition-colors"
                    >
                      <FiEdit2 className="text-sm" />
                    </button>}
                    {user?.role === 'admin' && (
                      <button
                        onClick={() => setDeleteTarget(cat)}
                        title="Delete Category (Admin)"
                        className="p-1.5 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                      >
                        <FiTrash2 className="text-sm" />
                      </button>
                    )}
                  </div>
                </div>

                <h3 className="font-bold text-slate-900 dark:text-white text-base mt-3.5 tracking-tight">
                  {cat.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                  {cat.description || 'No description provided for this classification.'}
                </p>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-medium">
                  <FiLayers className="text-xs" /> Assigned Items:
                </span>
                <span
                  className={`font-mono font-bold px-2 py-0.5 rounded text-[11px] ${
                    (cat.productCount ?? 0) > 0
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                      : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400'
                  }`}
                >
                  {cat.productCount ?? 0} {cat.productCount === 1 ? 'item' : 'items'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Category Modal */}
      {user?.role === 'admin' && <CategoryFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        category={editingCategory}
        token={token}
        onSuccess={fetchCategories}
      />}

      {/* Delete Confirmation Modal */}
      {user?.role === 'admin' && <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Category"
        message={`Are you sure you want to delete category "${deleteTarget?.name}"? You cannot delete a category if items are currently assigned to it.`}
        confirmLabel={deleting ? 'Deleting...' : 'Delete Category'}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />}
    </div>
  );
}
