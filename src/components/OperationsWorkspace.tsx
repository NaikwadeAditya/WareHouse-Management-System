"use client";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import toast from "react-hot-toast";

type Kind = "suppliers" | "purchases" | "sales" | "activity" | "reports";
const input =
  "w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-brand-500";
const btn =
  "rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50";
const panel =
  "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm";
const money = (n: number) =>
  `₹${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
export default function OperationsWorkspace({ kind }: { kind: Kind }) {
  const { token, user } = useAuth();
  const [rows, setRows] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<any>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [report, setReport] = useState<any>(null);
  const [start, setStart] = useState(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString()
      .slice(0, 10),
  );
  const [end, setEnd] = useState(new Date().toISOString().slice(0, 10));
  const headers = useMemo<HeadersInit>(() => {
    return {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      "Content-Type": "application/json",
    };
  }, [token]);
  const load = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const endpoint =
        kind === "activity"
          ? "/api/activity-logs"
          : kind === "reports"
            ? `/api/reports?start=${start}&end=${new Date(end + "T23:59:59").toISOString()}`
            : `/api/${kind}`;
      const res = await fetch(endpoint, { headers });
      const json = await res.json();
      if (!res.ok || !json.success)
        throw new Error(json.message || "Unable to load data");
      if (kind === "reports") setReport(json.data);
      else setRows(json.data || []);
      if (kind === "purchases" || kind === "sales") {
        const p = await fetch("/api/products?limit=100", { headers });
        const pj = await p.json();
        setProducts(pj.data || []);
        if (kind === "purchases") {
          const s = await fetch("/api/suppliers", { headers });
          const sj = await s.json();
          setSuppliers((sj.data || []).filter((x: any) => x.isActive));
        }
      }
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    load();
  }, [token, kind, start, end]);
  const set = (key: string, value: any) =>
    setForm((old: any) => ({ ...old, [key]: value }));
  const submit = async (e: any) => {
    e.preventDefault();
    setBusy(true);
    try {
      let endpoint = `/api/${kind}`,
        method = "POST",
        payload: any = form;
      if (kind === "suppliers" && editingId) {
        endpoint = `/api/suppliers/${editingId}`;
        method = "PATCH";
      }
      if (kind === "purchases")
        payload = {
          ...form,
          quantity: Number(form.quantity),
          unitCost: Number(form.unitCost),
        };
      if (kind === "sales")
        payload = {
          ...form,
          quantity: Number(form.quantity),
          unitPrice: Number(form.unitPrice),
        };
      const res = await fetch(endpoint, {
        method,
        headers,
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.success)
        throw new Error(json.message || "Request failed");
      toast.success(json.message || "Saved successfully");
      setForm({});
      setEditingId(null);
      await load();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };
  const action = async (url: string, label: string, method = "POST") => {
    if (!confirm(`${label}?`)) return;
    try {
      const res = await fetch(url, { method, headers });
      const json = await res.json();
      if (!res.ok || !json.success)
        throw new Error(json.message || "Action failed");
      toast.success(json.message || `${label} successful`);
      await load();
    } catch (e: any) {
      toast.error(e.message);
    }
  };
  const title = {
    suppliers: "Supplier Management",
    purchases: "Purchase Management",
    sales: "Sales Management",
    activity: "Activity Logs",
    reports: "Advanced Reports",
  }[kind];
  const subtitle = {
    suppliers: "Maintain supplier contacts and their active status.",
    purchases: "Create purchase orders and receive goods into stock.",
    sales: "Record completed sales and deduct stock automatically.",
    activity:
      user?.role === "admin"
        ? "Review activity across all users."
        : "Review your own activity history.",
    reports:
      "Review inventory valuation, procurement spend and sales performance.",
  }[kind];
  const field = (
    label: string,
    key: string,
    type = "text",
    required = false,
  ) => (
    <label className="block space-y-1">
      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
        {label}
      </span>
      <input
        className={input}
        type={type}
        required={required}
        value={form[key] ?? ""}
        onChange={(e) => set(key, e.target.value)}
      />
    </label>
  );
  const select = (
    label: string,
    key: string,
    options: any[],
    required = true,
  ) => (
    <label className="block space-y-1">
      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
        {label}
      </span>
      <select
        className={input}
        required={required}
        value={form[key] ?? ""}
        onChange={(e) => set(key, e.target.value)}
      >
        <option value="">Select {label.toLowerCase()}</option>
        {options.map((o: any) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
  const table = (headers: string[], body: any[][]) => (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 dark:border-slate-700">
            {headers.map((h) => (
              <th
                key={h}
                className="px-3 py-3 text-xs uppercase tracking-wide text-slate-500"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {body.length ? (
            body.map((r, i) => (
              <tr
                key={i}
                className="border-b border-slate-100 dark:border-slate-800"
              >
                {r.map((v, j) => (
                  <td
                    key={j}
                    className="px-3 py-3 text-slate-700 dark:text-slate-300"
                  >
                    {v}
                  </td>
                ))}
              </tr>
            ))
          ) : (
            <tr>
              <td
                colSpan={headers.length}
                className="px-3 py-8 text-center text-slate-500"
              >
                No records found
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {title}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {subtitle}
        </p>
      </div>
      {kind === "suppliers" && (
        <>
          {user?.role === "admin" && (
            <form
              onSubmit={submit}
              className={`${panel} grid gap-3 md:grid-cols-2 xl:grid-cols-3`}
            >
              {field("Supplier name", "name", "text", true)}
              {field("Company name", "companyName")}
              {field("Email", "email", "email")}
              {field("Phone", "phone", "tel")}
              {field("Address", "address")}
              {field("Notes", "notes")}
              <div className="md:col-span-2 xl:col-span-3">
                <button className={btn} disabled={busy}>
                  {busy
                    ? "Saving..."
                    : editingId
                      ? "Update Supplier"
                      : "Add Supplier"}
                </button>
                {editingId && (
                  <button
                    type="button"
                    className="ml-2 rounded-md border px-4 py-2 text-sm"
                    onClick={() => {
                      setEditingId(null);
                      setForm({});
                    }}
                  >
                    Cancel edit
                  </button>
                )}
              </div>
            </form>
          )}
          {panel && (
            <div className={panel}>
              {loading ? (
                <p className="text-sm text-slate-500">Loading suppliers...</p>
              ) : (
                table(
                  [
                    "Supplier",
                    "Company",
                    "Email",
                    "Phone",
                    "Status",
                    ...(user?.role === "admin" ? ["Actions"] : []),
                  ],
                  rows.map((x) => [
                    <span className="font-semibold">{x.name}</span>,
                    x.companyName || "—",
                    x.email || "—",
                    x.phone || "—",
                    <span
                      className={
                        x.isActive ? "text-emerald-600" : "text-slate-400"
                      }
                    >
                      {x.isActive ? "Active" : "Inactive"}
                    </span>,
                    ...(user?.role === "admin"
                      ? [
                          <div className="flex gap-3">
                            <button
                              className="text-xs font-semibold text-brand-600"
                              onClick={() => {
                                setEditingId(x._id);
                                setForm({
                                  name: x.name,
                                  companyName: x.companyName,
                                  email: x.email,
                                  phone: x.phone,
                                  address: x.address,
                                  notes: x.notes,
                                });
                                window.scrollTo({ top: 0, behavior: "smooth" });
                              }}
                            >
                              Edit
                            </button>
                            {x.isActive && (
                              <button
                                className="text-xs font-semibold text-rose-600"
                                onClick={() =>
                                  action(
                                    `/api/suppliers/${x._id}`,
                                    "Deactivate supplier",
                                    "DELETE",
                                  )
                                }
                              >
                                Deactivate
                              </button>
                            )}
                          </div>,
                        ]
                      : []),
                  ]),
                )
              )}
            </div>
          )}
        </>
      )}
      {kind === "purchases" && (
        <>
          <form
            onSubmit={submit}
            className={`${panel} grid gap-3 md:grid-cols-2 xl:grid-cols-3`}
          >
            {select(
              "Supplier",
              "supplierId",
              suppliers.map((x) => ({ value: x._id, label: x.name })),
            )}
            {select(
              "Product",
              "productId",
              products.map((x) => ({
                value: x._id,
                label: `${x.name} (${x.sku})`,
              })),
            )}
            {field("Quantity", "quantity", "number", true)}
            {field("Unit purchase cost (₹)", "unitCost", "number", true)}
            {field("Notes", "notes")}
            <div className="md:col-span-2 xl:col-span-3">
              <button className={btn} disabled={busy}>
                {busy ? "Creating..." : "Create Purchase Order"}
              </button>
              <p className="mt-2 text-xs text-slate-500">
                Creating an order does not change stock. Use Receive when the
                goods physically arrive.
              </p>
            </div>
          </form>
          <div className={panel}>
            {loading ? (
              <p>Loading purchases...</p>
            ) : (
              table(
                ["Order", "Supplier", "Items", "Total", "Status", "Action"],
                rows.map((x) => [
                  x.purchaseNumber,
                  x.supplier?.name || "—",
                  x.items
                    ?.map((i: any) => `${i.productName} × ${i.quantity}`)
                    .join(", "),
                  money(x.subtotal),
                  x.status,
                  <div className="flex gap-2">
                    {x.status === "ordered" && (
                      <button
                        className="text-xs font-semibold text-emerald-600"
                        onClick={() =>
                          action(
                            `/api/purchases/${x._id}/receive`,
                            "Receive this purchase",
                          )
                        }
                      >
                        Receive
                      </button>
                    )}
                    {x.status === "ordered" && user?.role === "admin" && (
                      <button
                        className="text-xs font-semibold text-rose-600"
                        onClick={() =>
                          action(
                            `/api/purchases/${x._id}/cancel`,
                            "Cancel this purchase",
                          )
                        }
                      >
                        Cancel
                      </button>
                    )}
                  </div>,
                ]),
              )
            )}
          </div>
        </>
      )}
      {kind === "sales" && (
        <>
          <form
            onSubmit={submit}
            className={`${panel} grid gap-3 md:grid-cols-2 xl:grid-cols-3`}
          >
            {select(
              "Product",
              "productId",
              products.map((x) => ({
                value: x._id,
                label: `${x.name} (${x.sku}) — ${x.quantity} available`,
              })),
            )}
            {field("Quantity", "quantity", "number", true)}
            {field("Selling price per unit (₹)", "unitPrice", "number", true)}
            {field("Customer name", "customerName")}
            {field("Customer phone", "customerPhone", "tel")}
            {select(
              "Payment method",
              "paymentMethod",
              ["cash", "card", "upi", "bank_transfer", "other"].map((x) => ({
                value: x,
                label: x.replace("_", " "),
              })),
            )}
            {select("Payment status", "paymentStatus", [
              { value: "paid", label: "Paid" },
              { value: "pending", label: "Pending" },
            ])}
            {field("Notes", "notes")}
            <div className="md:col-span-2 xl:col-span-3">
              <button className={btn} disabled={busy}>
                {busy ? "Recording..." : "Record Sale"}
              </button>
              <p className="mt-2 text-xs text-slate-500">
                Recording a sale immediately reduces available stock. Check
                product and quantity before submitting.
              </p>
            </div>
          </form>
          <div className={panel}>
            {loading ? (
              <p>Loading sales...</p>
            ) : (
              table(
                [
                  "Sale",
                  "Customer",
                  "Items",
                  "Total",
                  "Payment",
                  "Created by",
                  "Date",
                ],
                rows.map((x) => [
                  x.saleNumber,
                  x.customerName,
                  x.items
                    ?.map((i: any) => `${i.productName} × ${i.quantity}`)
                    .join(", "),
                  money(x.subtotal),
                  x.paymentStatus,
                  x.createdBy?.name || "—",
                  new Date(x.soldAt).toLocaleDateString(),
                ]),
              )
            )}
          </div>
        </>
      )}
      {kind === "activity" && (
        <div className={panel}>
          {loading ? (
            <p>Loading activity...</p>
          ) : (
            table(
              ["When", "User", "Role", "Action", "Module", "Description"],
              rows.map((x) => [
                new Date(x.createdAt).toLocaleString(),
                x.performedBy?.name || "Unknown",
                x.role,
                x.action,
                x.entity,
                x.description,
              ]),
            )
          )}
        </div>
      )}
      {kind === "reports" && (
        <>
          <div className={`${panel} flex flex-wrap items-end gap-3`}>
            <label className="space-y-1">
              <span className="block text-xs font-semibold">Start date</span>
              <input
                className={input}
                type="date"
                value={start}
                onChange={(e) => setStart(e.target.value)}
              />
            </label>
            <label className="space-y-1">
              <span className="block text-xs font-semibold">End date</span>
              <input
                className={input}
                type="date"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
              />
            </label>
            <button className={btn} onClick={load}>
              Refresh report
            </button>
          </div>
          {report && (
            <>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  ["Inventory value", money(report.inventory.value)],
                  [
                    "Units in stock",
                    report.inventory.units.toLocaleString("en-IN"),
                  ],
                  ["Purchase spend", money(report.purchases.spend)],
                  ["Sales revenue", money(report.sales.revenue)],
                  ["Purchase orders", report.purchases.orders],
                  ["Sales orders", report.sales.orders],
                  ["Units sold", report.sales.units],
                  ["Low-stock SKUs", report.inventory.lowStockCount],
                ].map(([k, v]) => (
                  <div className={panel} key={k}>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {k}
                    </p>
                    <p className="mt-2 text-2xl font-extrabold text-slate-900 dark:text-white">
                      {v}
                    </p>
                  </div>
                ))}
              </div>
              <div className={panel}>
                <h2 className="mb-3 font-bold">Top selling products</h2>
                {table(
                  ["Product", "SKU", "Units sold", "Sales"],
                  report.topProducts.map((x: any) => [
                    x.name,
                    x.sku,
                    x.unitsSold,
                    money(x.sales),
                  ]),
                )}
              </div>
              <div className={panel}>
                <h2 className="mb-3 font-bold">Low-stock products</h2>
                {table(
                  ["Product", "SKU", "Available", "Threshold", "Status"],
                  report.lowStock.map((x: any) => [
                    x.name,
                    x.sku,
                    x.quantity,
                    x.lowStockThreshold,
                    x.status,
                  ]),
                )}
              </div>
              <div className={panel}>
                <h2 className="mb-3 font-bold">
                  Recent activity in selected period
                </h2>
                {table(
                  ["Date", "User", "Action", "Description"],
                  report.recentActivity.map((x: any) => [
                    new Date(x.createdAt).toLocaleString(),
                    x.performedBy?.name || "—",
                    x.action,
                    x.description,
                  ]),
                )}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
