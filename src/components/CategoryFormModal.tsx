'use client';

import React, { useEffect, useState, FormEvent } from 'react';
import Modal from './Modal';
import { FieldWrapper, TextInput, TextArea } from './FormControls';
import { CategoryItem } from '@/types';
import toast from 'react-hot-toast';

interface CategoryFormModalProps {
  open: boolean;
  onClose: () => void;
  category?: CategoryItem | null;
  token: string | null;
  onSuccess: () => void;
}

export const CategoryFormModal: React.FC<CategoryFormModalProps> = ({
  open,
  onClose,
  category,
  token,
  onSuccess,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (category) {
      setName(category.name);
      setDescription(category.description || '');
    } else {
      setName('');
      setDescription('');
    }
    setError('');
  }, [category, open]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Category name is required');
      return;
    }

    setSubmitting(true);
    try {
      const url = category ? `/api/categories/${category._id}` : '/api/categories';
      const method = category ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ name: name.trim(), description: description.trim() }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to save category');
      }

      toast.success(category ? 'Category updated' : 'Category created');
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Operation failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={category ? 'Edit Category' : 'Create Inventory Category'}
      subtitle="Organize items by type, department or classification"
      open={open}
      onClose={onClose}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit}>
        <FieldWrapper label="Category Name" error={error} required>
          <TextInput
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError('');
            }}
            placeholder="e.g. Electrical Components"
          />
        </FieldWrapper>

        <FieldWrapper label="Description">
          <TextArea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief scope of items grouped in this category"
          />
        </FieldWrapper>

        <div className="flex justify-end gap-2.5 mt-6 pt-4 border-t border-slate-100 dark:border-slate-800">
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
            className="px-5 py-2 rounded-md text-xs font-semibold uppercase tracking-wider text-white bg-brand-600 hover:bg-brand-700 transition-colors shadow-sm disabled:opacity-60"
          >
            {submitting ? 'Saving...' : category ? 'Save Changes' : 'Create Category'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default CategoryFormModal;
