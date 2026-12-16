'use client';

import React, { useEffect, useState, useTransition } from 'react';
import { useAuth } from '@/context/AuthContext';
import { ProductItem, CategoryItem } from '@/types';
import StatusBadge from '@/components/StatusBadge';
import Pagination from '@/components/Pagination';
import ProductFormModal from '@/components/ProductFormModal';
import StockAdjustModal from '@/components/StockAdjustModal';
import StockHistoryModal from '@/components/StockHistoryModal';
import ConfirmDialog from '@/components/ConfirmDialog';
import { Spinner, EmptyState, TextInput, Select } from '@/components/FormControls';
import toast from 'react-hot-toast';
import {
  FiSearch,
  FiPlus,
  FiDownload,
  FiEdit2,
  FiTrash2,
  FiClock,
  FiFilter,
  FiX,
  FiArrowUp,
  FiArrowDown,
  FiPackage,
} from 'react-icons/fi';
import { MdOutlineAddBox } from 'react-icons/md';

export default function ProductsPage() {
  const { user, token } = useAuth();
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters & Pagination State
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 10;

  // Modals state
  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);
  const [adjustTarget, setAdjustTarget] = useState<ProductItem | null>(null);
  const [historyTarget, setHistoryTarget] = useState<ProductItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProductItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Fetch Categories
  const fetchCategories = async () => {
    try {
      const res = await fetch('/api/categories', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      if (data.success) {
        setCategories(data.data || []);
      }
    } catch (err) {
      console.error('Error fetching categories:', err);
    }
  };

  // Fetch Products
  const fetchProducts = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        sortBy,
        order,
      });

      if (search.trim()) params.append('search', search.trim());
      if (categoryFilter) params.append('category', categoryFilter);
      if (statusFilter) params.append('status', statusFilter);

      const res = await fetch(`/api/products?${params.toString()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();

      if (data.success) {
        setProducts(data.data || []);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || 1);
      }
    } catch (err) {
      console.error('Error fetching products:', err);
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchCategories();
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      fetchProducts();
    }
  }, [token, page, sortBy, order, categoryFilter, statusFilter]);

  // Debounced search trigger
  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      if (token) fetchProducts();
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setOrder(order === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setOrder('asc');
    }
  };

  const handleExportCSV = async () => {
    try {
      const res = await fetch('/api/products/export/csv', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error('Export failed');

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `inventory-export-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      toast.success('Inventory exported to CSV successfully');
    } catch (err: any) {
      toast.error(err.message || 'Failed to export CSV');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/products/${deleteTarget._id}`, {
        method: 'DELETE',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Failed to delete product');
      }

      toast.success(`Product "${deleteTarget.name}" deleted`);
      setDeleteTarget(null);
      fetchProducts();
    } catch (err: any) {
      toast.error(err.message || 'Deletion failed');
    } finally {
      setDeleting(false);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setCategoryFilter('');
    setStatusFilter('');
    setPage(1);
  };

  const hasActiveFilters = Boolean(search || categoryFilter || statusFilter);

  return (
    <div>
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">
              Inventory
            </h1>
            <span className="text-xs font-mono font-semibold text-slate-500 bg-slate-200 dark:bg-slate-800 px-2 py-0.5 rounded">
              {total} Total Items
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Complete live stock adjustment, warehouse audit trail and automated status triggers designed for Managing the Product's.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-semibold text-[#475569] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shadow-xs"
          >
            <FiDownload className="text-sm" /> Export CSV
          </button>
          {user?.role === 'admin' && <button
            onClick={() => {
              setEditingProduct(null);
              setFormOpen(true);
            }}
            className="flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#1E3A8A] hover:bg-[#172F70] text-white text-xs font-semibold tracking-wide transition-colors"
          >
            <FiPlus className="text-base" /> Add Stock
          </button>}
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-3.5 mb-5 flex flex-col md:flex-row gap-3 items-stretch md:items-center">
        {/* Search Input */}
        <div className="relative flex-1">
          <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Product Name, SKU or description..."
            className="w-full pl-9 pr-4 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-850 text-[#0F172A] text-xs focus:outline-none focus:ring-2 focus:ring-brand-600 focus:bg-white dark:focus:bg-slate-900 placeholder:text-slate-400 transition-all"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <FiX className="text-xs" />
            </button>
          )}
        </div>

        {/* Category Filter */}
        <div className="w-full md:w-52">
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-850 text-[#0F172A] text-xs focus:outline-none focus:ring-2 focus:ring-brand-600 cursor-pointer"
          >
            <option value="">All Categories ({categories.length})</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-1">
          {[
            { label: 'All', value: '' },
            { label: 'In Stock', value: 'In Stock' },
            { label: 'Low Stock', value: 'Low Stock' },
            { label: 'Out', value: 'Out of Stock' },
          ].map((option) => (
            <button
              key={option.value || 'all'}
              type="button"
              onClick={() => { setStatusFilter(option.value); setPage(1); }}
              className={`rounded px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                statusFilter === option.value
                  ? 'bg-white text-[#1E3A8A] border border-[#E2E8F0]'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        {/* Reset Filters */}
        {hasActiveFilters && (
          <button
            onClick={resetFilters}
            className="flex items-center justify-center gap-1 px-3 py-2 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
          >
            <FiX className="text-sm" /> Reset
          </button>
        )}
      </div>

      {/* Products Data Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24">
            <Spinner size={32} />
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mt-3">
              Querying database records...
            </p>
          </div>
        ) : products.length === 0 ? (
          <EmptyState
            title="No inventory items found"
            message={
              hasActiveFilters
                ? 'No items matched your current filter or search criteria. Try resetting filters.'
                : 'Your inventory catalog is currently empty. Create your first item or use the sample seed.'
            }
            action={
              hasActiveFilters ? (
                <button
                  onClick={resetFilters}
                  className="px-4 py-2 rounded-md bg-slate-100 dark:bg-slate-800 text-xs font-bold uppercase text-[#475569] hover:bg-slate-200"
                >
                  Clear Filters
                </button>
              ) : user?.role === 'admin' ? (
                <button
                  onClick={() => {
                    setEditingProduct(null);
                    setFormOpen(true);
                  }}
                  className="px-4 py-2 rounded-md bg-brand-600 text-white text-xs font-bold uppercase hover:bg-brand-700"
                >
                  Add First Item
                </button>
              ) : null
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#475569] uppercase tracking-wider text-[11px] font-semibold select-none">
                <tr>
                  <th
                    className="px-4 py-4 cursor-pointer hover:text-[#1E3A8A] transition-colors"
                    onClick={() => handleSort('name')}
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Product Name</span>
                      {sortBy === 'name' && (
                        <span>{order === 'asc' ? <FiArrowUp /> : <FiArrowDown />}</span>
                      )}
                    </div>
                  </th>
                  <th className="px-4 py-4">SKU</th>
                  <th className="px-4 py-4">Category</th>
                  <th
                    className="px-4 py-4 cursor-pointer hover:text-[#1E3A8A] transition-colors"
                    onClick={() => handleSort('quantity')}
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Available Qty</span>
                      {sortBy === 'quantity' && (
                        <span>{order === 'asc' ? <FiArrowUp /> : <FiArrowDown />}</span>
                      )}
                    </div>
                  </th>
                  <th
                    className="px-4 py-4 cursor-pointer hover:text-[#1E3A8A] transition-colors"
                    onClick={() => handleSort('unitPrice')}
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Unit Price</span>
                      {sortBy === 'unitPrice' && (
                        <span>{order === 'asc' ? <FiArrowUp /> : <FiArrowDown />}</span>
                      )}
                    </div>
                  </th>
                  <th className="px-4 py-4">Stock Value</th>
                  <th className="px-4 py-4">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {products.map((item) => {
                  const valuation = item.quantity * item.unitPrice;
                  return (
                    <tr
                      key={item._id}
                      className="hover:bg-[#F8FAFC] transition-colors group"
                    >
                      {/* Name & Supplier */}
                      <td className="px-4 py-4">
                        <p className="font-bold text-[#0F172A] leading-tight">
                          {item.name}
                        </p>
                        {item.supplierName && (
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Supplier: {item.supplierName}
                          </p>
                        )}
                      </td>

                      {/* SKU */}
                      <td className="px-4 py-4 font-mono tabular-nums font-semibold text-[#475569]">
                        {item.sku}
                      </td>

                      {/* Category */}
                      <td className="px-4 py-3 text-[#475569]">
                        <span className="inline-block px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px] font-medium">
                          {typeof item.category === 'object' && item.category
                            ? item.category.name
                            : 'Uncategorized'}
                        </span>
                      </td>

                      {/* Quantity */}
                      <td className="px-4 py-4 font-mono tabular-nums">
                        <span
                          className={`font-bold ${
                            item.quantity === 0
                              ? 'text-rose-600'
                              : item.quantity <= item.lowStockThreshold
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-[#0F172A]'
                          }`}
                        >
                          {item.quantity}
                        </span>
                        <span className="text-[11px] text-slate-400 ml-1">
                          (min: {item.lowStockThreshold})
                        </span>
                      </td>

                      {/* Unit Price */}
                      <td className="px-4 py-4 font-mono tabular-nums text-[#475569] font-medium">
                        ₹{item.unitPrice.toLocaleString('en-IN')}
                      </td>

                      {/* Total Value */}
                      <td className="px-4 py-4 font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                        ₹{valuation.toLocaleString('en-IN')}
                      </td>

                      {/* Status */}
                      <td className="px-4 py-4">
                        <StatusBadge status={item.status} />
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {/* Adjust Stock Button */}
                          <button
                            onClick={() => setAdjustTarget(item)}
                            title="Adjust Stock (+ / -)"
                            className="p-1.5 rounded text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors"
                          >
                            <MdOutlineAddBox className="text-base" />
                          </button>

                          {/* Stock Audit History */}
                          <button
                            onClick={() => setHistoryTarget(item)}
                            title="View Stock Transaction History"
                            className="p-1.5 rounded text-slate-500 hover:text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-950/40 transition-colors"
                          >
                            <FiClock className="text-sm" />
                          </button>

                          {/* Product master data is admin-managed; employees use stock adjustment. */}
                          {user?.role === 'admin' && <button
                            onClick={() => {
                              setEditingProduct(item);
                              setFormOpen(true);
                            }}
                            title="Edit Item"
                            className="p-1.5 rounded text-slate-500 hover:text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-950/40 transition-colors"
                          >
                            <FiEdit2 className="text-sm" />
                          </button>}

                          {/* Delete Item (Admin Only) */}
                          {user?.role === 'admin' && (
                            <button
                              onClick={() => setDeleteTarget(item)}
                              title="Delete Item (Admin)"
                              className="p-1.5 rounded text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                            >
                              <FiTrash2 className="text-sm" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Bar */}
        <Pagination
          page={page}
          totalPages={totalPages}
          total={total}
          limit={limit}
          onPageChange={(p) => setPage(p)}
        />
      </div>

      {/* Add / Edit Product Modal */}
      <ProductFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        product={editingProduct}
        categories={categories}
        token={token}
        onSuccess={fetchProducts}
      />

      {/* Stock Quick Adjustment Modal */}
      <StockAdjustModal
        open={!!adjustTarget}
        onClose={() => setAdjustTarget(null)}
        product={adjustTarget}
        token={token}
        onSuccess={fetchProducts}
      />

      {/* Stock Transaction Audit Log History Modal */}
      <StockHistoryModal
        open={!!historyTarget}
        onClose={() => setHistoryTarget(null)}
        product={historyTarget}
        token={token}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Inventory SKU"
        message={`Are you sure you want to delete SKU "${deleteTarget?.sku}" (${deleteTarget?.name})? All logged transactions for this SKU will also be removed.`}
        confirmLabel={deleting ? 'Deleting...' : 'Delete SKU'}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        loading={deleting}
      />
    </div>
  );
}
