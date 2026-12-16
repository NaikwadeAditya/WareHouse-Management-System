'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { DashboardSummary, ProductItem } from '@/types';
import StatCard from '@/components/StatCard';
import StatusBadge from '@/components/StatusBadge';
import StockAdjustModal from '@/components/StockAdjustModal';
import { Spinner, EmptyState } from '@/components/FormControls';
import {
  FiPackage,
  FiTag,
  FiLayers,
  FiAlertTriangle,
  FiXCircle,
  FiArrowRight,
  FiPlus,
  FiRefreshCw,
} from 'react-icons/fi';
import { FaIndianRupeeSign } from 'react-icons/fa6';
import { MdOutlineAddBox, MdOutlineInventory2 } from 'react-icons/md';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';

// Real industrial status colors: Emerald (In Stock), Amber (Low Stock), Rose (Out of Stock)
const PIE_COLORS = ['#059669', '#d97706', '#dc2626'];

export default function DashboardPage() {
  const { user, token } = useAuth();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [recentAlerts, setRecentAlerts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [adjustTarget, setAdjustTarget] = useState<ProductItem | null>(null);
  const [pendingOrders, setPendingOrders] = useState(0);

  const fetchSummary = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/dashboard/summary', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      if (data.success && data.data) {
        setSummary(data.data);
        setRecentAlerts(data.data.recentAlerts || []);
      }
    } catch (err) {
      console.error('Failed to load dashboard summary:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchSummary();
      fetch('/api/purchases', { headers: { Authorization: `Bearer ${token}` } })
        .then((res) => res.json())
        .then((data) => {
          if (data.success && Array.isArray(data.data)) {
            setPendingOrders(data.data.filter((order: any) => order.status === 'ordered' || order.status === 'pending').length);
          }
        })
        .catch((err) => console.error('Failed to load pending purchase orders:', err));
    }
  }, [token]);

  if (loading && !summary) {
    return (
      <div className="flex flex-col items-center justify-center py-28">
        <Spinner size={36} />
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mt-4">
          Loading Inventory Telemetry...
        </p>
      </div>
    );
  }

  const pieData = [
    { name: 'In Stock', value: summary?.inStockItems || 0 },
    { name: 'Low Stock', value: summary?.lowStockItems || 0 },
    { name: 'Out of Stock', value: summary?.outOfStockItems || 0 },
  ];

  return (
    <div>
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">
              Warehouse & Stock Operations
            </h1>
            <span className="bg-[#E0E7FF] text-[#3730A3] text-[10px] font-mono uppercase px-2 py-0.5 rounded border border-[#E0E7FF]">
              Live
            </span>
          </div>
          <p className="text-sm text-[#475569] mt-1">
            Real-time stock levels, inventory valuation and procurement alerts for{' '}
            <span className="font-semibold text-[#0F172A]">{user?.name}</span>.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchSummary}
            className="flex items-center gap-1.5 px-3 py-2 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-semibold text-[#0F172A] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shadow-xs"
          >
            <FiRefreshCw className="text-sm" /> Refresh
          </button>
          <Link
            href="/products"
            className="flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#1E3A8A] hover:bg-[#172F70] text-white text-xs font-semibold tracking-wide transition-colors"
          >
            <MdOutlineInventory2 className="text-base" /> Manage All Items
          </Link>
        </div>
      </div>

      {/* Four primary inventory KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-7">
        <StatCard label="Total SKUs" value={summary?.totalProducts ?? 0} icon={FiPackage} subtitle="Products in the active catalogue" />
        <StatCard label="Total Inventory Value" value={`₹${(summary?.totalStockValue ?? 0).toLocaleString('en-IN')}`} icon={FaIndianRupeeSign} subtitle="Current quantity × unit price" />
        <StatCard label="Low Stock Alerts" value={summary?.lowStockItems ?? 0} icon={FiAlertTriangle} tone="warning" subtitle="Items at or below reorder level" />
        <StatCard label="Pending Orders" value={pendingOrders} icon={FiLayers} subtitle="Purchase orders awaiting receipt" />
      </div>

      {/* Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 mb-8">
        {/* Category Breakdown Bar Chart */}
        <div className="lg:col-span-3 bg-white border border-[#E2E8F0] rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Products by Category
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Catalog distribution across categories
              </p>
            </div>
            <span className="text-[11px] font-mono text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
              Bar Chart
            </span>
          </div>

          <div className="h-[270px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary?.byCategory || []} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="currentColor"
                  className="text-slate-200 dark:text-slate-800"
                />
                <XAxis
                  dataKey="categoryName"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  angle={-15}
                  textAnchor="end"
                  interval={0}
                />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '6px',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                  itemStyle={{ color: '#93c5fd' }}
                />
                <Bar
                  dataKey="count"
                  name="Unique SKUs"
                  fill="#27659a"
                  radius={[3, 3, 0, 0]}
                  barSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Stock Status Donut Chart */}
        <div className="lg:col-span-2 bg-white border border-[#E2E8F0] rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Stock Health Split
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Stock levels vs reorder thresholds
                </p>
              </div>
              {/* <span className="text-[11px] font-mono text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                Donut
              </span> */}
            </div>

            <div className="h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {pieData.map((_, idx) => (
                      <Cell key={`cell-${idx}`} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      borderRadius: '6px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }}
                    formatter={(val) => <span className="text-[#0F172A] font-medium">{val}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
            <span>In-stock health index</span>
            <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
              {summary?.totalProducts
                ? `${Math.round(((summary.inStockItems || 0) / summary.totalProducts) * 100)}% Optimal`
                : '0%'}
            </span>
          </div>
        </div>
      </div>

      {/* Critical Stock Alerts Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <FiAlertTriangle className="text-amber-500 text-base" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
              Priority Restock Alerts (Need Attention)
            </h3>
          </div>
          <Link
            href="/products?status=Low+Stock"
            className="flex items-center gap-1 text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline"
          >
            View all alerts <FiArrowRight className="text-xs" />
          </Link>
        </div>

        {recentAlerts.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No critical stock alerts right now. All inventory is above safety thresholds!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-850/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase tracking-wider text-[11px] font-semibold">
                <tr>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Item Name</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Stock Units</th>
                  <th className="px-4 py-3">Threshold</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Procure / Restock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {recentAlerts.map((prod) => (
                  <tr
                    key={prod._id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="px-4 py-3 font-mono font-semibold text-[#0F172A]">
                      {prod.sku}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                      {prod.name}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                      {typeof prod.category === 'object' ? prod.category?.name : 'General'}
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-rose-600 dark:text-rose-400">
                      {prod.quantity}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-500">
                      {prod.lowStockThreshold}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={prod.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setAdjustTarget(prod)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold bg-brand-50 text-brand-700 hover:bg-brand-100 dark:bg-brand-950/60 dark:text-brand-300 dark:hover:bg-brand-900/60 border border-brand-200 dark:border-brand-800 transition-colors"
                      >
                        <MdOutlineAddBox className="text-sm" /> Add Stock
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quick Adjust Modal from Dashboard */}
      <StockAdjustModal
        open={!!adjustTarget}
        onClose={() => setAdjustTarget(null)}
        product={adjustTarget}
        token={token}
        onSuccess={fetchSummary}
      />
    </div>
  );
}
