import React, { useEffect, useMemo, useState } from 'react';
import {
  X, Shield, Package, ShoppingBag, Plus, Edit3, Trash2, Search,
  Upload, TrendingUp, AlertTriangle, CheckCircle2, Truck, RefreshCw
} from 'lucide-react';
import {
  adjustComponentStock, deleteComponent, fetchOrders, formatRs,
  updateOrder, uploadComponentImage, upsertComponent
} from '../storeApi';
import ComponentImage from './ComponentImage';

const ORDER_STATUSES = ['PENDING', 'CONFIRMED', 'PACKED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
const CATEGORIES = [
  'Microcontrollers', 'Resistors', 'Capacitors', 'Power & Regulators',
  'Sensors', 'Displays', 'Connectors', 'Diodes & Transistors', 'Modules', 'Tools & Hardware'
];

const EMPTY_COMP = {
  name: '',
  sku: '',
  mpn: '',
  category: 'Microcontrollers',
  manufacturer: '',
  package_type: '',
  bin_location: '',
  unit: 'pcs',
  cost_price: '',
  sell_price: '',
  tax_rate: 18,
  stock_qty: 0,
  min_stock: 5,
  image_url: '',
  notes: ''
};

export default function AdminPanel({ open, onClose, components, onRefreshStore, currency = '₹', settings = {} }) {
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState('');
  const [pinErr, setPinErr] = useState('');

  const [tab, setTab] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState('ALL');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [trackingDraft, setTrackingDraft] = useState('');

  const [invSearch, setInvSearch] = useState('');
  const [editingComp, setEditingComp] = useState(null);
  const [compForm, setCompForm] = useState(EMPTY_COMP);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [savingComp, setSavingComp] = useState(false);
  const [adminMsg, setAdminMsg] = useState('');

  const expectedPin = settings.admin_pin || 'admin123';

  const loadOrders = async () => {
    setLoadingOrders(true);
    try {
      const data = await fetchOrders();
      setOrders(data);
    } finally {
      setLoadingOrders(false);
    }
  };

  useEffect(() => {
    if (open && unlocked) {
      loadOrders();
    }
  }, [open, unlocked]);

  const financials = useMemo(() => {
    const costById = new Map(components.map((c) => [c.id, Number(c.cost_price) || 0]));
    let grossRevenue = 0;
    let collected = 0;
    let gstCollected = 0;
    let cogs = 0;
    let pendingCount = 0;

    for (const o of orders) {
      const st = o.order_status || 'PENDING';
      if (st === 'PENDING' || st === 'CONFIRMED' || st === 'PACKED') pendingCount++;
      if (st === 'CANCELLED') continue;
      grossRevenue += Number(o.total_amount) || 0;
      collected += Number(o.paid_amount) || 0;
      gstCollected += Number(o.tax_amount) || 0;
      for (const it of o.invoice_items || []) {
        cogs += (costById.get(it.component_id) || 0) * (Number(it.qty) || 0);
      }
    }
    const receivables = Math.max(0, grossRevenue - collected);
    const estProfit = Math.max(0, grossRevenue - gstCollected - cogs);
    const lowStock = components.filter((c) => Number(c.stock_qty) <= Number(c.min_stock)).length;

    return { grossRevenue, collected, receivables, gstCollected, estProfit, pendingCount, lowStock };
  }, [orders, components]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      const st = o.order_status || 'PENDING';
      if (orderFilter !== 'ALL' && st !== orderFilter) return false;
      if (!q) return true;
      return (
        (o.invoice_no || '').toLowerCase().includes(q) ||
        (o.customer_name || '').toLowerCase().includes(q) ||
        (o.customer_phone || '').toLowerCase().includes(q) ||
        (o.customer_email || '').toLowerCase().includes(q)
      );
    });
  }, [orders, orderSearch, orderFilter]);

  const filteredComponents = useMemo(() => {
    const q = invSearch.trim().toLowerCase();
    return components.filter((c) => {
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.sku.toLowerCase().includes(q) ||
        (c.mpn || '').toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
      );
    });
  }, [components, invSearch]);

  if (!open) return null;

  const handleUnlock = (e) => {
    e.preventDefault();
    if (pin === expectedPin) {
      setUnlocked(true);
      setPinErr('');
    } else {
      setPinErr('Incorrect Admin PIN. (Default: admin123)');
    }
  };

  const handleOrderUpdate = async (order, patch) => {
    const updated = await updateOrder(order.id, patch);
    setOrders((prev) => prev.map((o) => (o.id === order.id ? updated : o)));
    if (selectedOrder?.id === order.id) setSelectedOrder(updated);
    setAdminMsg(`Updated ${order.invoice_no}`);
    setTimeout(() => setAdminMsg(''), 2500);
  };

  const openCompForm = (comp = null) => {
    if (comp) {
      setEditingComp(comp);
      setCompForm({
        name: comp.name || '',
        sku: comp.sku || '',
        mpn: comp.mpn || '',
        category: comp.category || 'Microcontrollers',
        manufacturer: comp.manufacturer || '',
        package_type: comp.package_type || '',
        bin_location: comp.bin_location || '',
        unit: comp.unit || 'pcs',
        cost_price: comp.cost_price ?? '',
        sell_price: comp.sell_price ?? '',
        tax_rate: comp.tax_rate ?? 18,
        stock_qty: comp.stock_qty ?? 0,
        min_stock: comp.min_stock ?? 5,
        image_url: comp.image_url || '',
        notes: comp.notes || ''
      });
    } else {
      setEditingComp({ isNew: true });
      setCompForm(EMPTY_COMP);
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const url = await uploadComponentImage(file);
      setCompForm((f) => ({ ...f, image_url: url }));
    } catch (err) {
      alert(`Image upload failed: ${err.message}`);
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSaveComp = async (e) => {
    e.preventDefault();
    setSavingComp(true);
    try {
      await upsertComponent(compForm, editingComp?.id || null);
      setEditingComp(null);
      await onRefreshStore();
      setAdminMsg(editingComp?.id ? 'Component updated!' : 'New component added to store!');
      setTimeout(() => setAdminMsg(''), 3000);
    } catch (err) {
      alert(err.message);
    } finally {
      setSavingComp(false);
    }
  };

  const handleQuickStock = async (comp, delta) => {
    try {
      await adjustComponentStock(comp, Math.max(0, Number(comp.stock_qty) + delta));
      await onRefreshStore();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteComp = async (comp) => {
    if (!window.confirm(`Delete "${comp.name}" (${comp.sku}) from catalog?`)) return;
    try {
      await deleteComponent(comp.id);
      await onRefreshStore();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-5">
      <div className="bg-slate-50 rounded-2xl shadow-2xl w-full max-w-6xl h-[92vh] border border-slate-200 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Shield className="w-5 h-5 text-amber-400" />
            <div>
              <div className="font-bold text-base leading-tight">Store Admin Console</div>
              <div className="text-[11px] text-slate-400">Orders, Financials, Inventory & Component Catalog</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {adminMsg && (
              <span className="text-xs font-semibold bg-emerald-500/20 text-emerald-300 px-3 py-1 rounded-full">
                {adminMsg}
              </span>
            )}
            <button onClick={onClose} className="p-1.5 text-slate-300 hover:text-white cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {!unlocked ? (
          <div className="flex-1 flex items-center justify-center p-6">
            <form onSubmit={handleUnlock} className="bg-white border border-slate-200 rounded-2xl p-6 w-full max-w-sm space-y-4 shadow-sm">
              <div className="text-center space-y-1">
                <Shield className="w-10 h-10 text-slate-800 mx-auto" />
                <h2 className="text-lg font-bold text-slate-900">Admin Access</h2>
                <p className="text-xs text-slate-500">Enter Admin PIN to manage orders & inventory</p>
              </div>
              {pinErr && <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 p-2 rounded-lg">{pinErr}</div>}
              <input
                type="password"
                autoFocus
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Enter PIN (default: admin123)"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
              />
              <button type="submit" className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm rounded-xl cursor-pointer">
                Unlock Admin Console
              </button>
            </form>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {/* Financial & Ops KPIs */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { label: 'Gross Revenue', val: formatRs(financials.grossRevenue, currency), color: 'text-slate-900' },
                { label: 'Collected', val: formatRs(financials.collected, currency), color: 'text-emerald-700' },
                { label: 'Receivables (COD)', val: formatRs(financials.receivables, currency), color: 'text-amber-700' },
                { label: 'GST Collected', val: formatRs(financials.gstCollected, currency), color: 'text-sky-700' },
                { label: 'Est. Gross Profit', val: formatRs(financials.estProfit, currency), color: 'text-indigo-700' },
                { label: 'Pending / Low Stock', val: `${financials.pendingCount} / ${financials.lowStock}`, color: 'text-rose-700' }
              ].map((k) => (
                <div key={k.label} className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs">
                  <div className="text-[11px] font-medium text-slate-500">{k.label}</div>
                  <div className={`text-base font-bold mt-1 ${k.color}`}>{k.val}</div>
                </div>
              ))}
            </div>

            {/* Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div className="flex gap-2">
                <button
                  onClick={() => setTab('orders')}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer ${
                    tab === 'orders' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700'
                  }`}
                >
                  <ShoppingBag className="w-4 h-4" /> Customer Orders ({orders.length})
                </button>
                <button
                  onClick={() => setTab('inventory')}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer ${
                    tab === 'inventory' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700'
                  }`}
                >
                  <Package className="w-4 h-4" /> Inventory & Components ({components.length})
                </button>
              </div>

              {tab === 'orders' ? (
                <button
                  onClick={loadOrders}
                  className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingOrders ? 'animate-spin' : ''}`} /> Refresh Orders
                </button>
              ) : (
                <button
                  onClick={() => openCompForm(null)}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add Component
                </button>
              )}
            </div>

            {/* TAB 1: ORDERS */}
            {tab === 'orders' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <div className="lg:col-span-7 space-y-3">
                  <div className="flex flex-wrap gap-2">
                    <div className="relative flex-1 min-w-48">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                        placeholder="Search invoice, customer, phone..."
                        className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                      />
                    </div>
                    <select
                      value={orderFilter}
                      onChange={(e) => setOrderFilter(e.target.value)}
                      className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                    >
                      <option value="ALL">All Statuses</option>
                      {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
                    {filteredOrders.length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-400">No orders match your filter.</div>
                    ) : (
                      filteredOrders.map((o) => (
                        <div
                          key={o.id}
                          onClick={() => {
                            setSelectedOrder(o);
                            setTrackingDraft(o.tracking_number || '');
                          }}
                          className={`p-3.5 cursor-pointer hover:bg-slate-50 transition flex items-center justify-between gap-3 ${
                            selectedOrder?.id === o.id ? 'bg-sky-50/70 border-l-4 border-sky-600' : ''
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-xs text-slate-900">{o.invoice_no}</span>
                              <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-slate-100 text-slate-700">
                                {o.order_status || 'PENDING'}
                              </span>
                              <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${o.status === 'PAID' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                                {o.status}
                              </span>
                            </div>
                            <div className="text-xs font-semibold text-slate-800 mt-1 truncate">
                              {o.customer_name} • {o.customer_phone}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {new Date(o.created_at).toLocaleString('en-IN')} • {(o.invoice_items || []).length} item(s)
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-sm font-bold text-slate-900">{formatRs(o.total_amount, currency)}</div>
                            <div className="text-[10px] text-slate-500">{o.payment_method || 'UPI'}</div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Order Inspector */}
                <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-4 space-y-4">
                  {!selectedOrder ? (
                    <div className="py-16 text-center text-xs text-slate-400">
                      Select an order from the list to inspect items, customer address, and update status or tracking.
                    </div>
                  ) : (
                    <div className="space-y-4 text-xs">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                        <div>
                          <div className="font-mono font-bold text-sm text-slate-900">{selectedOrder.invoice_no}</div>
                          <div className="text-slate-500">{new Date(selectedOrder.created_at).toLocaleString('en-IN')}</div>
                        </div>
                        <div className="text-right font-bold text-sm text-emerald-700">
                          {formatRs(selectedOrder.total_amount, currency)}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                        <div>
                          <div className="font-bold text-slate-700 mb-0.5">Customer</div>
                          <div className="font-semibold text-slate-900">{selectedOrder.customer_name}</div>
                          <div>{selectedOrder.customer_phone}</div>
                          {selectedOrder.customer_email && <div className="truncate">{selectedOrder.customer_email}</div>}
                          {selectedOrder.customer_gstin && <div className="font-mono">GSTIN: {selectedOrder.customer_gstin}</div>}
                        </div>
                        <div>
                          <div className="font-bold text-slate-700 mb-0.5">Shipping</div>
                          <div className="font-semibold text-slate-900">{selectedOrder.shipping_method || 'Standard Courier'}</div>
                          {selectedOrder.shipping_address ? (
                            <div>
                              {selectedOrder.shipping_address}, {selectedOrder.shipping_city}, {selectedOrder.shipping_state} {selectedOrder.shipping_pincode}
                            </div>
                          ) : (
                            <div className="text-slate-400">See order notes</div>
                          )}
                        </div>
                      </div>

                      {/* Controls */}
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">Order Status</label>
                          <select
                            value={selectedOrder.order_status || 'PENDING'}
                            onChange={(e) => handleOrderUpdate(selectedOrder, { order_status: e.target.value })}
                            className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white font-semibold"
                          >
                            {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">Payment Status</label>
                          <select
                            value={selectedOrder.status}
                            onChange={(e) =>
                              handleOrderUpdate(selectedOrder, {
                                status: e.target.value,
                                paid_amount: e.target.value === 'PAID' ? selectedOrder.total_amount : e.target.value === 'UNPAID' ? 0 : selectedOrder.paid_amount
                              })
                            }
                            className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white font-semibold"
                          >
                            <option value="PAID">PAID</option>
                            <option value="PARTIAL">PARTIAL</option>
                            <option value="UNPAID">UNPAID</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Courier Tracking Number</label>
                        <div className="flex gap-2">
                          <input
                            value={trackingDraft}
                            onChange={(e) => setTrackingDraft(e.target.value)}
                            placeholder="AWB / Tracking ID"
                            className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg font-mono"
                          />
                          <button
                            type="button"
                            onClick={() => handleOrderUpdate(selectedOrder, { tracking_number: trackingDraft.trim() })}
                            className="px-3 py-1.5 bg-slate-900 text-white rounded-lg font-semibold cursor-pointer inline-flex items-center gap-1"
                          >
                            <Truck className="w-3.5 h-3.5" /> Save
                          </button>
                        </div>
                      </div>

                      {/* Items */}
                      <div className="space-y-1.5 border-t border-slate-200 pt-2.5">
                        <div className="font-bold text-slate-700">Ordered Items</div>
                        {(selectedOrder.invoice_items || []).map((it) => (
                          <div key={it.id} className="flex justify-between py-1 border-b border-slate-100">
                            <div>
                              <span className="font-semibold text-slate-900">{it.name}</span>
                              <span className="text-slate-500 ml-1">× {it.qty}</span>
                            </div>
                            <span className="font-medium">{formatRs(it.line_total, currency)}</span>
                          </div>
                        ))}
                      </div>

                      <div className="space-y-1 text-slate-600 pt-1">
                        <div className="flex justify-between"><span>Subtotal</span><span>{formatRs(selectedOrder.subtotal, currency)}</span></div>
                        <div className="flex justify-between"><span>GST</span><span>{formatRs(selectedOrder.tax_amount, currency)}</span></div>
                        <div className="flex justify-between"><span>Shipping</span><span>{formatRs(selectedOrder.shipping_charge || 0, currency)}</span></div>
                        {Number(selectedOrder.discount_amount) > 0 && (
                          <div className="flex justify-between text-emerald-700"><span>Discount</span><span>-{formatRs(selectedOrder.discount_amount, currency)}</span></div>
                        )}
                        <div className="flex justify-between font-bold text-slate-900 pt-1 border-t border-slate-200">
                          <span>Grand Total</span>
                          <span>{formatRs(selectedOrder.total_amount, currency)}</span>
                        </div>
                      </div>
                      {selectedOrder.notes && (
                        <div className="bg-amber-50 border border-amber-200 rounded-lg p-2.5 text-amber-900">
                          <b>Notes:</b> {selectedOrder.notes}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: INVENTORY */}
            {tab === 'inventory' && (
              <div className="space-y-3">
                <div className="relative max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    value={invSearch}
                    onChange={(e) => setInvSearch(e.target.value)}
                    placeholder="Search SKU, MPN, component name, category..."
                    className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                  />
                </div>

                <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 text-slate-600 uppercase text-[11px]">
                      <tr>
                        <th className="px-3 py-2.5">Component</th>
                        <th className="px-3 py-2.5">Category</th>
                        <th className="px-3 py-2.5">Cost</th>
                        <th className="px-3 py-2.5">Sell Price</th>
                        <th className="px-3 py-2.5">Stock</th>
                        <th className="px-3 py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredComponents.map((c) => {
                        const isLow = Number(c.stock_qty) <= Number(c.min_stock);
                        return (
                          <tr key={c.id} className="hover:bg-slate-50">
                            <td className="px-3 py-2.5">
                              <div className="flex items-center gap-2.5">
                                <div className="w-10 h-10 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center p-1 shrink-0 overflow-hidden">
                                  <ComponentImage src={c.image_url} alt={c.name} iconClassName="w-5 h-5 text-slate-400" />
                                </div>
                                <div>
                                  <div className="font-semibold text-slate-900">{c.name}</div>
                                  <div className="text-[11px] font-mono text-slate-500">{c.sku} {c.mpn ? `• ${c.mpn}` : ''}</div>
                                </div>
                              </div>
                            </td>
                            <td className="px-3 py-2.5 text-slate-600">{c.category}</td>
                            <td className="px-3 py-2.5 text-slate-600">{formatRs(c.cost_price, currency)}</td>
                            <td className="px-3 py-2.5 font-semibold text-slate-900">{formatRs(c.sell_price, currency)}</td>
                            <td className="px-3 py-2.5">
                              <div className="flex items-center gap-1.5">
                                <button
                                  onClick={() => handleQuickStock(c, -1)}
                                  className="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 font-bold cursor-pointer"
                                >
                                  -
                                </button>
                                <span className={`font-bold px-1.5 ${isLow ? 'text-rose-600' : 'text-emerald-700'}`}>
                                  {c.stock_qty}
                                </span>
                                <button
                                  onClick={() => handleQuickStock(c, 1)}
                                  className="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 font-bold cursor-pointer"
                                >
                                  +
                                </button>
                              </div>
                            </td>
                            <td className="px-3 py-2.5 text-right space-x-2">
                              <button
                                onClick={() => openCompForm(c)}
                                className="p-1.5 text-sky-700 hover:bg-sky-50 rounded-lg cursor-pointer"
                                title="Edit"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteComp(c)}
                                className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                                title="Delete"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Add / Edit Component Modal */}
      {editingComp && (
        <div className="fixed inset-0 z-[60] bg-slate-950/70 flex items-center justify-center p-4" onClick={() => setEditingComp(null)}>
          <form
            onSubmit={handleSaveComp}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col"
          >
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
              <div className="font-bold text-sm">{editingComp.id ? `Edit ${editingComp.name}` : 'Add New Component'}</div>
              <button type="button" onClick={() => setEditingComp(null)} className="text-slate-300 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-3 text-xs">
              {/* Image Upload + URL */}
              <div className="flex items-center gap-4 bg-slate-50 border border-slate-200 rounded-xl p-3">
                <div className="w-16 h-16 rounded-xl bg-white border border-slate-200 flex items-center justify-center p-1.5 shrink-0 overflow-hidden">
                  <ComponentImage src={compForm.image_url} alt={compForm.name} iconClassName="w-7 h-7 text-slate-400" />
                </div>
                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingImg ? 'Uploading...' : 'Upload Image'}
                      <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} disabled={uploadingImg} />
                    </label>
                    <span className="text-[11px] text-slate-500">or paste image URL below</span>
                  </div>
                  <input
                    value={compForm.image_url}
                    onChange={(e) => setCompForm((f) => ({ ...f, image_url: e.target.value }))}
                    placeholder="https://... or /components/esp32.svg"
                    className="w-full px-3 py-1.5 border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Component Name *</label>
                  <input required value={compForm.name} onChange={(e) => setCompForm((f) => ({ ...f, name: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">SKU *</label>
                  <input required value={compForm.sku} onChange={(e) => setCompForm((f) => ({ ...f, sku: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">MPN (Part Number)</label>
                  <input value={compForm.mpn} onChange={(e) => setCompForm((f) => ({ ...f, mpn: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category *</label>
                  <select value={compForm.category} onChange={(e) => setCompForm((f) => ({ ...f, category: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
                    {CATEGORIES.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Manufacturer</label>
                  <input value={compForm.manufacturer} onChange={(e) => setCompForm((f) => ({ ...f, manufacturer: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Package Type</label>
                  <input value={compForm.package_type} onChange={(e) => setCompForm((f) => ({ ...f, package_type: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Cost Price ({currency})</label>
                  <input type="number" step="0.01" value={compForm.cost_price} onChange={(e) => setCompForm((f) => ({ ...f, cost_price: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Sell Price ({currency}) *</label>
                  <input required type="number" step="0.01" value={compForm.sell_price} onChange={(e) => setCompForm((f) => ({ ...f, sell_price: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">GST Rate (%)</label>
                  <input type="number" step="0.01" value={compForm.tax_rate} onChange={(e) => setCompForm((f) => ({ ...f, tax_rate: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Stock Quantity *</label>
                  <input required type="number" value={compForm.stock_qty} onChange={(e) => setCompForm((f) => ({ ...f, stock_qty: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Min Stock Alert</label>
                  <input type="number" value={compForm.min_stock} onChange={(e) => setCompForm((f) => ({ ...f, min_stock: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Warehouse Bin</label>
                  <input value={compForm.bin_location} onChange={(e) => setCompForm((f) => ({ ...f, bin_location: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Notes / Specs</label>
                <textarea rows={2} value={compForm.notes} onChange={(e) => setCompForm((f) => ({ ...f, notes: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
              <button type="button" onClick={() => setEditingComp(null)} className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={savingComp} className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold cursor-pointer">
                {savingComp ? 'Saving...' : 'Save Component'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
