'use client';

import React, { useEffect, useState, FormEvent } from 'react';
import Modal from './Modal';
import { FieldWrapper, TextInput, TextArea, Select } from './FormControls';
import { ProductItem, ProductFormValues, CategoryItem } from '@/types';
import toast from 'react-hot-toast';

interface ProductFormModalProps {
  open: boolean;
  onClose: () => void;
  product?: ProductItem | null;
  categories: CategoryItem[];
  token: string | null;
  onSuccess: () => void;
}

const emptyForm: ProductFormValues = {
  name: '',
  sku: '',
  category: '',
  description: '',
  quantity: 0,
  unitPrice: 0,
  supplierName: '',
  lowStockThreshold: 10,
};

export const ProductFormModal: React.FC<ProductFormModalProps> = ({
  open,
  onClose,
  product,
  categories,
  token,
  onSuccess,
}) => {
  const [form, setForm] = useState<ProductFormValues>(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (product) {
      const catId = typeof product.category === 'string' ? product.category : product.category._id;
      setForm({
        name: product.name,
        sku: product.sku,
        category: catId || '',
        description: product.description || '',
        quantity: product.quantity,
        unitPrice: product.unitPrice,
        supplierName: product.supplierName || '',
        lowStockThreshold: product.lowStockThreshold || 10,
      });
    } else {
      setForm(emptyForm);
    }
    setErrors({});
  }, [product, open]);

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!form.name.trim()) next.name = 'Product name is required';
    if (!form.sku.trim()) next.sku = 'SKU is required';
    if (!form.category) next.category = 'Please select a category';
    if (form.quantity < 0) next.quantity = 'Quantity cannot be negative';
    if (form.unitPrice < 0) next.unitPrice = 'Unit price cannot be negative';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const url = product ? `/api/products/${product._id}` : '/api/products';
      const method = product ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(form),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to save product');
      }

      toast.success(product ? 'Product updated successfully' : 'Product created successfully');
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'Operation failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={product ? 'Edit Inventory Item' : 'Add New Inventory Item'}
      subtitle={product ? `Modifying SKU: ${product.sku}` : 'Enter product specification and initial stock'}
      open={open}
      onClose={onClose}
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
          <FieldWrapper label="Product Name" error={errors.name} required>
            <TextInput
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Wireless Ergonomic Mouse"
            />
          </FieldWrapper>

          <FieldWrapper label="SKU / Item Code" error={errors.sku} required helpText="Unique SKU identifier">
            <TextInput
              value={form.sku}
              onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })}
              placeholder="e.g. ELEC-101"
              className="font-mono uppercase"
            />
          </FieldWrapper>

          <FieldWrapper label="Category" error={errors.category} required>
            <Select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              <option value="">Select a category</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </FieldWrapper>

          <FieldWrapper label="Supplier Name">
            <TextInput
              value={form.supplierName}
              onChange={(e) => setForm({ ...form, supplierName: e.target.value })}
              placeholder="e.g. LogiTech Distro"
            />
          </FieldWrapper>

          <FieldWrapper label="Current Quantity" error={errors.quantity} required>
            <TextInput
              type="number"
              min={0}
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
            />
          </FieldWrapper>

          <FieldWrapper label="Unit Price (₹)" error={errors.unitPrice} required>
            <TextInput
              type="number"
              min={0}
              step="0.01"
              value={form.unitPrice}
              onChange={(e) => setForm({ ...form, unitPrice: Number(e.target.value) })}
            />
          </FieldWrapper>

          <FieldWrapper
            label="Low Stock Alert Threshold"
            helpText="Triggers warning when stock falls below"
          >
            <TextInput
              type="number"
              min={0}
              value={form.lowStockThreshold}
              onChange={(e) => setForm({ ...form, lowStockThreshold: Number(e.target.value) })}
            />
          </FieldWrapper>
        </div>

        <FieldWrapper label="Product Description / Specifications">
          <TextArea
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Detailed product specifications, shelf location, or notes"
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
            {submitting ? 'Saving...' : product ? 'Save Changes' : 'Create Product'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default ProductFormModal;
