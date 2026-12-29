import React, { useEffect, useMemo, useState } from 'react';
import {
  X, Shield, Package, ShoppingBag, Plus, Edit3, Trash2, Search,
  Upload, TrendingUp, AlertTriangle, CheckCircle2, Truck, RefreshCw, Printer, ArrowRight,
  LayoutDashboard, Users, Settings as SettingsIcon, Download, Eye, EyeOff, FolderKanban, MessageSquare
} from 'lucide-react';
import {
  adjustComponentStock, advanceOrderStatus, deleteComponent, deleteProject, fetchEnquiries,
  fetchOrders, fetchPayments, fetchProjects, formatRs, recordOrderPayment,
  toggleComponentVisibility, updateOrder, uploadComponentImage, upsertComponent, upsertProject
} from '../storeApi';
import { supabase } from '../supabase';
import ComponentImage from './ComponentImage';

const ORDER_STATUSES = ['PLACED', 'CONFIRMED', 'PACKED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
const NEXT_STATUS = {
  PLACED: 'CONFIRMED',
  PENDING: 'CONFIRMED',
  CONFIRMED: 'PACKED',
  PACKED: 'SHIPPED',
  SHIPPED: 'DELIVERED'
};
const STATUS_BADGE = {
  PLACED: 'bg-slate-100 text-slate-800',
  PENDING: 'bg-amber-100 text-amber-800',
  CONFIRMED: 'bg-sky-100 text-sky-800',
  PACKED: 'bg-indigo-100 text-indigo-800',
  SHIPPED: 'bg-purple-100 text-purple-800',
  DELIVERED: 'bg-emerald-100 text-emerald-800',
  CANCELLED: 'bg-rose-100 text-rose-800'
};
const CATEGORIES = [
  'Microcontrollers', 'Resistors', 'Capacitors', 'Power & Regulators',
  'Sensors', 'Displays', 'Connectors', 'Diodes & Transistors', 'Modules', 'Tools & Hardware'
];

const EMPTY_COMP = {
  name: '', sku: '', mpn: '', category: 'Microcontrollers', manufacturer: '',
  package_type: '', bin_location: '', unit: 'pcs', cost_price: '', sell_price: '',
  tax_rate: 18, stock_qty: 0, min_stock: 5, is_active: true, image_url: '', notes: ''
};

export default function AdminPanel({ open, standalone = false, initialUnlocked = false, onClose, components, onRefreshStore, onNotify, currency = '₹', settings = {} }) {
  const [unlocked, setUnlocked] = useState(initialUnlocked);
  const [adminIdInput, setAdminIdInput] = useState('');
  const [pin, setPin] = useState('');
  const [pinErr, setPinErr] = useState('');

  const [tab, setTab] = useState('overview');
  const [orders, setOrders] = useState([]);
  const [payments, setPayments] = useState([]);
  const [projects, setProjects] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [editingProject, setEditingProject] = useState(null);
  const [projForm, setProjForm] = useState({ title: '', category: 'Embedded & IoT', author: 'TechArtMedia Engineering', summary: '', components_used: '', content: '', is_active: true });
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState('ALL');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [courierDraft, setCourierDraft] = useState('');
  const [trackingDraft, setTrackingDraft] = useState('');
  const [statusNoteDraft, setStatusNoteDraft] = useState('');

  const [invSearch, setInvSearch] = useState('');
  const [invStockFilter, setInvStockFilter] = useState('ALL');
  const [editingComp, setEditingComp] = useState(null);
  const [compForm, setCompForm] = useState(EMPTY_COMP);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [savingComp, setSavingComp] = useState(false);
  const [confirmDeleteComp, setConfirmDeleteComp] = useState(null);
  const [adminMsg, setAdminMsg] = useState('');
  const [storeCfg, setStoreCfg] = useState({
    company_name: settings.company_name || 'TechArtMedia Electronics',
    company_phone: settings.company_phone || '+91 80870 84597',
    company_address: settings.company_address || 'Shop 14, Tech Hub Market, Station Road',
    company_gstin: settings.company_gstin || '',
    admin_id: settings.admin_id || 'admin@techartmedia.in',
    admin_pin: settings.admin_pin || 'admin123'
  });
  const [savingCfg, setSavingCfg] = useState(false);

  const expectedId = (settings.admin_id || 'admin@techartmedia.in').trim().toLowerCase();
  const expectedPin = settings.admin_pin || 'admin123';

  useEffect(() => {
    if (initialUnlocked) setUnlocked(true);
  }, [initialUnlocked]);

  const loadOrders = async () => {
    setLoadingOrders(true);
    try {
      const [ordRes, payRes, projRes, enqRes] = await Promise.allSettled([
        fetchOrders(), fetchPayments(), fetchProjects(false), fetchEnquiries()
      ]);
      if (ordRes.status === 'fulfilled') {
        const data = ordRes.value;
        setOrders(data);
        if (selectedOrder) {
          const fresh = data.find((d) => d.id === selectedOrder.id);
          if (fresh) setSelectedOrder(fresh);
        }
      } else {
        flashMsg(`Failed to load orders: ${ordRes.reason?.message || 'Error'}`, 'error');
      }
      if (payRes.status === 'fulfilled') setPayments(payRes.value);
      if (projRes.status === 'fulfilled') setProjects(projRes.value);
      if (enqRes.status === 'fulfilled') setEnquiries(enqRes.value);
    } finally {
      setLoadingOrders(false);
    }
  };

  useEffect(() => {
    if (!open || !unlocked) return;
    loadOrders();
    const channel = supabase
      .channel('admin-live-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'invoices' }, () => loadOrders())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'payments' }, () => loadOrders())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'components' }, () => onRefreshStore?.(true))
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [open, unlocked]);

  const financials = useMemo(() => {
    const costById = new Map(components.map((c) => [c.id, Number(c.cost_price) || 0]));
    let grossRevenue = 0;
    let collected = 0;
    let gstCollected = 0;
    let cogs = 0;
    let activeCount = 0;

    for (const o of orders) {
      const st = o.order_status || 'PLACED';
      if (['PLACED', 'PENDING', 'CONFIRMED', 'PACKED', 'SHIPPED'].includes(st)) activeCount++;
      if (st === 'CANCELLED') continue;
      grossRevenue += Number(o.total_amount) || 0;
      collected += Number(o.paid_amount) || 0;
      gstCollected += Number(o.tax_amount) || 0;
      for (const it of o.invoice_items || []) {
        cogs += (costById.get(it.component_id) || 0) * (Number(it.qty) || 0);
      }
    }
    const receivables = Math.max(0, grossRevenue - collected);
    const netExclGst = Math.max(0, grossRevenue - gstCollected);
    const estProfit = Math.max(0, netExclGst - cogs);
    const marginPct = netExclGst > 0 ? Math.round((estProfit / netExclGst) * 100) : 0;
    const lowStockItems = components.filter((c) => Number(c.stock_qty) <= Number(c.min_stock));

    return { grossRevenue, collected, receivables, gstCollected, estProfit, marginPct, activeCount, lowStockItems };
  }, [orders, components]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      const st = o.order_status || 'PLACED';
      if (orderFilter !== 'ALL' && st !== orderFilter) return false;
      if (!q) return true;
      return (
        (o.invoice_no || '').toLowerCase().includes(q) ||
        (o.customer_name || '').toLowerCase().includes(q) ||
        (o.customer_phone || '').toLowerCase().includes(q) ||
        (o.customer_email || '').toLowerCase().includes(q) ||
        (o.tracking_number || '').toLowerCase().includes(q)
      );
    });
  }, [orders, orderSearch, orderFilter]);

  const filteredComponents = useMemo(() => {
    const q = invSearch.trim().toLowerCase();
    return components.filter((c) => {
      const qty = Number(c.stock_qty);
      const min = Number(c.min_stock);
      if (invStockFilter === 'LOW' && !(qty > 0 && qty <= min)) return false;
      if (invStockFilter === 'OUT' && qty > 0) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.sku.toLowerCase().includes(q) ||
        (c.mpn || '').toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
      );
    });
  }, [components, invSearch, invStockFilter]);

  const customerList = useMemo(() => {
    const map = new Map();
    for (const o of orders) {
      const key = (o.customer_phone || o.customer_email || o.customer_name || 'walkin').toLowerCase();
      const prev = map.get(key) || {
        name: o.customer_name || 'Customer',
        phone: o.customer_phone || '',
        email: o.customer_email || '',
        gstin: o.customer_gstin || '',
        ordersCount: 0,
        totalSpend: 0,
        lastOrder: o.created_at
      };
      prev.ordersCount += 1;
      if (o.order_status !== 'CANCELLED') prev.totalSpend += Number(o.total_amount) || 0;
      if (new Date(o.created_at) > new Date(prev.lastOrder)) prev.lastOrder = o.created_at;
      if (!prev.gstin && o.customer_gstin) prev.gstin = o.customer_gstin;
      map.set(key, prev);
    }
    return Array.from(map.values()).sort((a, b) => b.totalSpend - a.totalSpend);
  }, [orders]);

  if (!open) return null;

  const flashMsg = (msg, type = 'success') => {
    setAdminMsg(msg);
    onNotify?.({ type, title: 'Admin Update', message: msg });
    setTimeout(() => setAdminMsg(''), 3000);
  };

  const handleUnlock = (e) => {
    e.preventDefault();
    const enteredId = adminIdInput.trim().toLowerCase();
    if ((!enteredId || enteredId === expectedId || enteredId === 'admin') && pin === expectedPin) {
      setUnlocked(true);
      setPinErr('');
    } else {
      setPinErr('Invalid Admin ID or Password. (Default: admin@techartmedia.in / admin123)');
    }
  };

  const exportCsv = (rows, filename) => {
    if (!rows.length) return flashMsg('No rows to export', 'warning');
    const headers = Object.keys(rows[0]);
    const csv = [
      headers.join(','),
      ...rows.map((r) => headers.map((h) => `"${String(r[h] ?? '').replace(/"/g, '""')}"`).join(','))
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    flashMsg(`Exported ${filename}`);
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingCfg(true);
    try {
      const entries = Object.entries(storeCfg).map(([key, value]) => ({ key, value: String(value ?? '') }));
      const { error } = await supabase.from('settings').upsert(entries, { onConflict: 'key' });
      if (error) throw error;
      await onRefreshStore?.(true);
      flashMsg('Store settings saved!');
    } catch (err) {
      flashMsg(err.message, 'error');
    } finally {
      setSavingCfg(false);
    }
  };

  const selectOrder = (o) => {
    setSelectedOrder(o);
    setCourierDraft(o.courier_name || o.shipping_method || '');
    setTrackingDraft(o.tracking_number || '');
    setStatusNoteDraft('');
  };

  const handleAdvanceStatus = async (order, nextStatus) => {
    if (['CONFIRMED', 'PACKED', 'SHIPPED', 'DISPATCHED', 'DELIVERED'].includes(nextStatus) && order.status !== 'PAID') {
      flashMsg('Payment not received yet. Mark payment as PAID before confirming or dispatching this order.', 'warning');
      return;
    }
    try {
      const updated = await advanceOrderStatus(order, nextStatus, {
        note: statusNoteDraft.trim(),
        courierName: courierDraft.trim(),
        trackingNumber: trackingDraft.trim()
      });
      setOrders((prev) => prev.map((o) => (o.id === order.id ? updated : o)));
      setSelectedOrder(updated);
      setStatusNoteDraft('');
      if (nextStatus === 'CANCELLED') await onRefreshStore();
      flashMsg(`${order.invoice_no} → ${nextStatus}`);
    } catch (err) {
      flashMsg(err.message, 'error');
    }
  };

  const handlePaymentUpdate = async (order, newStatus) => {
    const newPaid = newStatus === 'PAID' ? order.total_amount : newStatus === 'UNPAID' ? 0 : order.paid_amount;
    const patch = {
      status: newStatus,
      paid_amount: newPaid
    };
    const curOrderStatus = order.order_status || 'PLACED';
    if (newStatus === 'PAID' && (curOrderStatus === 'PLACED' || curOrderStatus === 'PENDING')) {
      const existingEvents = Array.isArray(order.order_events) ? order.order_events : [];
      patch.order_status = 'CONFIRMED';
      patch.order_events = [
        ...existingEvents,
        { status: 'CONFIRMED', note: 'Payment received & verified — Order Confirmed', timestamp: new Date().toISOString() }
      ];
    }
    const updated = await updateOrder(order.id, patch);
    if (newStatus === 'PAID' && order.status !== 'PAID') {
      const delta = Math.max(0, Number(order.total_amount) - (Number(order.paid_amount) || 0));
      if (delta > 0) {
        await recordOrderPayment(order, {
          amount: delta,
          method: order.payment_method || 'UPI',
          reference: order.payment_reference || 'ADMIN-VERIFIED',
          notes: `Payment settled & tracked (${order.invoice_no})`
        });
        fetchPayments().then(setPayments).catch(() => {});
      }
    }
    setOrders((prev) => prev.map((o) => (o.id === order.id ? updated : o)));
    setSelectedOrder(updated);
    flashMsg(newStatus === 'PAID' && patch.order_status === 'CONFIRMED'
      ? `${order.invoice_no} marked PAID & Confirmed!`
      : `${order.invoice_no} payment: ${newStatus}`);
  };

  const handleSaveTracking = async (order) => {
    const updated = await updateOrder(order.id, {
      courier_name: courierDraft.trim(),
      tracking_number: trackingDraft.trim()
    });
    setOrders((prev) => prev.map((o) => (o.id === order.id ? updated : o)));
    setSelectedOrder(updated);
    flashMsg(`Tracking saved for ${order.invoice_no}`);
  };

  const openCompForm = (comp = null) => {
    if (comp) {
      setEditingComp(comp);
      setCompForm({
        name: comp.name || '', sku: comp.sku || '', mpn: comp.mpn || '',
        category: comp.category || 'Microcontrollers', manufacturer: comp.manufacturer || '',
        package_type: comp.package_type || '', bin_location: comp.bin_location || '',
        unit: comp.unit || 'pcs', cost_price: comp.cost_price ?? '', sell_price: comp.sell_price ?? '',
        tax_rate: comp.tax_rate ?? 18, stock_qty: comp.stock_qty ?? 0, min_stock: comp.min_stock ?? 5,
        is_active: comp.is_active !== false, image_url: comp.image_url || '', notes: comp.notes || ''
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
      flashMsg('Image uploaded to storage');
    } catch (err) {
      flashMsg(`Image upload failed: ${err.message}`, 'error');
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
      flashMsg(editingComp?.id ? 'Component updated!' : 'New component added!');
    } catch (err) {
      flashMsg(err.message, 'error');
    } finally {
      setSavingComp(false);
    }
  };

  const handleQuickStock = async (comp, delta) => {
    try {
      await adjustComponentStock(comp, Math.max(0, Number(comp.stock_qty) + delta));
      await onRefreshStore?.(true);
      flashMsg(`${comp.sku} stock → ${Math.max(0, Number(comp.stock_qty) + delta)}`);
    } catch (err) {
      flashMsg(err.message, 'error');
    }
  };

  const handleToggleVisibility = async (comp) => {
    try {
      const updated = await toggleComponentVisibility(comp);
      await onRefreshStore?.(true);
      flashMsg(`${comp.sku} is now ${updated.is_active ? 'Visible on Storefront' : 'Hidden from Storefront'}`);
    } catch (err) {
      flashMsg(err.message, 'error');
    }
  };

  const handleDeleteComp = async (comp) => {
    setConfirmDeleteComp(comp);
  };

  const confirmDeleteAction = async () => {
    if (!confirmDeleteComp) return;
    const comp = confirmDeleteComp;
    setConfirmDeleteComp(null);
    try {
      await deleteComponent(comp.id);
      await onRefreshStore();
      flashMsg(`Deleted ${comp.sku}`);
    } catch (err) {
      flashMsg(err.message, 'error');
    }
  };

  return (
    <div className={standalone ? 'min-h-screen bg-slate-100 flex flex-col' : 'fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-0 sm:p-4'}>
      <div className={standalone ? 'flex-1 flex flex-col w-full' : 'bg-slate-100 sm:rounded-2xl shadow-2xl w-full max-w-[1400px] h-full sm:h-[94vh] border border-slate-300 flex flex-col overflow-hidden'}>
        {/* Top Bar */}
        <div className="px-6 py-3.5 bg-slate-950 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-500/15 text-amber-400">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-base leading-tight">TechArtMedia Store Admin</div>
              <div className="text-[11px] text-slate-400">Order Fulfillment • Financial Ledger • Inventory Control</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 px-2.5 py-1 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Live Sync
            </span>
            {adminMsg && (
              <span className="text-xs font-semibold bg-emerald-500/20 text-emerald-300 px-3 py-1 rounded-full">
                {adminMsg}
              </span>
            )}
            <button onClick={onClose} className="px-3 py-1.5 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg cursor-pointer inline-flex items-center gap-1.5">
              {standalone ? '← View Storefront' : <X className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {!unlocked ? (
          <div className="flex-1 flex items-center justify-center p-6">
            <form onSubmit={handleUnlock} className="bg-white border border-slate-200 rounded-2xl p-6 w-full max-w-sm space-y-4 shadow-sm">
              <div className="text-center space-y-1">
                <Shield className="w-10 h-10 text-slate-800 mx-auto" />
                <h2 className="text-lg font-bold text-slate-900">Admin Console Login</h2>
                <p className="text-xs text-slate-500">Enter Admin ID & Password to manage store</p>
              </div>
              {pinErr && <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 p-2 rounded-lg">{pinErr}</div>}
              <input
                autoFocus
                value={adminIdInput}
                onChange={(e) => setAdminIdInput(e.target.value)}
                placeholder="Admin ID (admin@techartmedia.in)"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
              />
              <input
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Password (default: admin123)"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
              />
              <button type="submit" className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm rounded-xl cursor-pointer">
                Unlock Admin Console
              </button>
            </form>
          </div>
        ) : (
          <div className="flex-1 flex overflow-hidden">
            {/* Sidebar */}
            <aside className="w-56 bg-slate-900 text-slate-300 p-3 hidden md:flex flex-col justify-between shrink-0">
              <div className="space-y-1">
                {[
                  { id: 'overview', label: 'Overview & Financials', icon: LayoutDashboard },
                  { id: 'orders', label: `Orders (${orders.length})`, icon: ShoppingBag },
                  { id: 'payments', label: `Payments (${payments.length})`, icon: TrendingUp },
                  { id: 'inventory', label: `Inventory (${components.length})`, icon: Package },
                  { id: 'projects', label: `Projects (${projects.length})`, icon: FolderKanban },
                  { id: 'customers', label: `Customers (${customerList.length})`, icon: Users },
                  { id: 'enquiries', label: `Enquiries (${enquiries.length})`, icon: MessageSquare },
                  { id: 'settings', label: 'Store Settings', icon: SettingsIcon }
                ].map((nav) => {
                  const Icon = nav.icon;
                  const active = tab === nav.id;
                  return (
                    <button
                      key={nav.id}
                      onClick={() => setTab(nav.id)}
                      className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2.5 cursor-pointer transition ${
                        active ? 'bg-sky-600 text-white' : 'hover:bg-slate-800 text-slate-300'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{nav.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="p-3 bg-slate-800/70 rounded-xl text-[11px] space-y-1">
                <div className="font-semibold text-white">Store Health</div>
                <div className="text-slate-400">Active Orders: <b className="text-sky-400">{financials.activeCount}</b></div>
                <div className="text-slate-400">Low Stock SKUs: <b className="text-amber-400">{financials.lowStockItems.length}</b></div>
              </div>
            </aside>

            {/* Main Content */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
              {/* Mobile Tab Switcher */}
              <div className="flex md:hidden gap-2 overflow-x-auto pb-1">
                {[
                  { id: 'overview', label: 'Overview' },
                  { id: 'orders', label: `Orders (${orders.length})` },
                  { id: 'payments', label: `Payments (${payments.length})` },
                  { id: 'inventory', label: `Inventory (${components.length})` },
                  { id: 'projects', label: `Projects (${projects.length})` },
                  { id: 'customers', label: `Customers (${customerList.length})` },
                  { id: 'enquiries', label: `Enquiries (${enquiries.length})` },
                  { id: 'settings', label: 'Settings' }
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setTab(t.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap ${
                      tab === t.id ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* OVERVIEW TAB */}
              {tab === 'overview' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    {[
                      { label: 'Gross Revenue', val: formatRs(financials.grossRevenue, currency), sub: 'Excl. cancelled', color: 'text-slate-900' },
                      { label: 'Collected', val: formatRs(financials.collected, currency), sub: 'Settled payments', color: 'text-emerald-700' },
                      { label: 'Receivables', val: formatRs(financials.receivables, currency), sub: 'COD / Unpaid', color: 'text-amber-700' },
                      { label: 'GST Collected', val: formatRs(financials.gstCollected, currency), sub: 'Tax liability', color: 'text-sky-700' },
                      { label: 'Est. Gross Profit', val: formatRs(financials.estProfit, currency), sub: `${financials.marginPct}% margin`, color: 'text-indigo-700' },
                      { label: 'Active Orders', val: `${financials.activeCount}`, sub: `${financials.lowStockItems.length} low stock SKUs`, color: 'text-rose-700' }
                    ].map((k) => (
                      <div key={k.label} className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs">
                        <div className="text-[11px] font-medium text-slate-500">{k.label}</div>
                        <div className={`text-base font-bold mt-1 ${k.color}`}>{k.val}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{k.sub}</div>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-slate-900">Recent Customer Orders</span>
                        <button onClick={() => setTab('orders')} className="text-xs font-semibold text-sky-700 hover:underline cursor-pointer">View all →</button>
                      </div>
                      <div className="divide-y divide-slate-100 text-xs">
                        {orders.slice(0, 6).map((o) => (
                          <div
                            key={o.id}
                            onClick={() => { selectOrder(o); setTab('orders'); }}
                            className="py-2.5 flex items-center justify-between cursor-pointer hover:bg-slate-50 px-2 rounded-lg"
                          >
                            <div>
                              <span className="font-mono font-bold text-slate-900">{o.invoice_no}</span>
                              <span className="text-slate-500 ml-2">{o.customer_name}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${STATUS_BADGE[o.order_status || 'PLACED'] || 'bg-slate-100'}`}>
                                {o.order_status || 'PLACED'}
                              </span>
                              <span className="font-bold text-slate-900">{formatRs(o.total_amount, currency)}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                          <AlertTriangle className="w-4 h-4 text-amber-500" /> Low & Out-of-Stock Alerts
                        </span>
                        <button onClick={() => { setInvStockFilter('LOW'); setTab('inventory'); }} className="text-xs font-semibold text-sky-700 hover:underline cursor-pointer">Manage →</button>
                      </div>
                      <div className="divide-y divide-slate-100 text-xs">
                        {financials.lowStockItems.length === 0 ? (
                          <div className="py-8 text-center text-slate-400">All SKUs are well stocked.</div>
                        ) : (
                          financials.lowStockItems.slice(0, 6).map((c) => (
                            <div key={c.id} className="py-2.5 flex items-center justify-between">
                              <div>
                                <div className="font-semibold text-slate-900">{c.name}</div>
                                <div className="text-[11px] font-mono text-slate-400">{c.sku} • Min {c.min_stock}</div>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-rose-600">{c.stock_qty} left</span>
                                <button onClick={() => handleQuickStock(c, 10)} className="px-2 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded font-semibold cursor-pointer">
                                  +10
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ORDERS TAB */}
              {tab === 'orders' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {['ALL', ...ORDER_STATUSES].map((st) => (
                        <button
                          key={st}
                          onClick={() => setOrderFilter(st)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                            orderFilter === st ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                        <input
                          value={orderSearch}
                          onChange={(e) => setOrderSearch(e.target.value)}
                          placeholder="Search invoice, customer, AWB..."
                          className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl w-56"
                        />
                      </div>
                      <button onClick={loadOrders} className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                        <RefreshCw className={`w-3.5 h-3.5 ${loadingOrders ? 'animate-spin' : ''}`} /> Refresh
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
                      {filteredOrders.length === 0 ? (
                        <div className="p-10 text-center text-xs text-slate-400">No orders match your filter.</div>
                      ) : (
                        filteredOrders.map((o) => {
                          const st = o.order_status || 'PLACED';
                          return (
                            <div
                              key={o.id}
                              onClick={() => selectOrder(o)}
                              className={`p-3.5 cursor-pointer hover:bg-slate-50 transition flex items-center justify-between gap-3 ${
                                selectedOrder?.id === o.id ? 'bg-sky-50/80 border-l-4 border-sky-600' : ''
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono font-bold text-xs text-slate-900">{o.invoice_no}</span>
                                  <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${STATUS_BADGE[st] || 'bg-slate-100'}`}>{st}</span>
                                  <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${o.status === 'PAID' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                                    {o.status}
                                  </span>
                                </div>
                                <div className="text-xs font-semibold text-slate-800 mt-1 truncate">{o.customer_name} • {o.customer_phone}</div>
                                <div className="text-[11px] text-slate-400">
                                  {new Date(o.created_at).toLocaleString('en-IN')} • {(o.invoice_items || []).length} item(s)
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <div className="text-sm font-bold text-slate-900">{formatRs(o.total_amount, currency)}</div>
                                <div className="text-[10px] text-slate-500">{o.payment_method || 'UPI'}</div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Order Inspector */}
                    <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                      {!selectedOrder ? (
                        <div className="py-20 text-center text-xs text-slate-400">
                          Select an order on the left to manage fulfillment, courier tracking, and payment status.
                        </div>
                      ) : (
                        <div className="space-y-4 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                            <div>
                              <div className="font-mono font-bold text-base text-slate-900">{selectedOrder.invoice_no}</div>
                              <div className="text-slate-500">{new Date(selectedOrder.created_at).toLocaleString('en-IN')}</div>
                            </div>
                            <div className="flex items-center gap-2">
                              {NEXT_STATUS[selectedOrder.order_status || 'PLACED'] && (
                                <button
                                  type="button"
                                  onClick={() => handleAdvanceStatus(selectedOrder, NEXT_STATUS[selectedOrder.order_status || 'PLACED'])}
                                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg inline-flex items-center gap-1 cursor-pointer"
                                >
                                  Advance to {NEXT_STATUS[selectedOrder.order_status || 'PLACED']} <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => window.print()}
                                className="px-3 py-1.5 border border-slate-300 rounded-lg font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Printer className="w-3.5 h-3.5" /> Print
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
                            <div>
                              <div className="font-bold text-slate-700 mb-0.5">Customer</div>
                              <div className="font-semibold text-slate-900">{selectedOrder.customer_name}</div>
                              <div>{selectedOrder.customer_phone}</div>
                              {selectedOrder.customer_email && <div className="truncate">{selectedOrder.customer_email}</div>}
                              {selectedOrder.customer_gstin && <div className="font-mono">GSTIN: {selectedOrder.customer_gstin}</div>}
                            </div>
                            <div>
                              <div className="font-bold text-slate-700 mb-0.5">Delivery ({selectedOrder.shipping_method || 'Standard'})</div>
                              {selectedOrder.shipping_address ? (
                                <div>{selectedOrder.shipping_address}, {selectedOrder.shipping_city}, {selectedOrder.shipping_state} {selectedOrder.shipping_pincode}</div>
                              ) : (
                                <div className="text-slate-400">Warehouse Pickup / See notes</div>
                              )}
                              {selectedOrder.payment_reference && (
                                <div className="font-mono text-emerald-700 mt-1">Pay Ref: {selectedOrder.payment_reference}</div>
                              )}
                            </div>
                          </div>

                          {/* Fulfillment Controls */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block font-semibold text-slate-700 mb-1">Order Status</label>
                              <select
                                value={selectedOrder.order_status || 'PLACED'}
                                onChange={(e) => handleAdvanceStatus(selectedOrder, e.target.value)}
                                className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white font-semibold"
                              >
                                {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                              </select>
                            </div>
                            <div>
                              <label className="block font-semibold text-slate-700 mb-1">Payment Status</label>
                              <select
                                value={selectedOrder.status}
                                onChange={(e) => handlePaymentUpdate(selectedOrder, e.target.value)}
                                className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white font-semibold"
                              >
                                <option value="PAID">PAID</option>
                                <option value="PARTIAL">PARTIAL</option>
                                <option value="UNPAID">UNPAID</option>
                              </select>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <input
                              value={courierDraft}
                              onChange={(e) => setCourierDraft(e.target.value)}
                              placeholder="Courier (e.g. BlueDart)"
                              className="px-3 py-1.5 border border-slate-300 rounded-lg"
                            />
                            <input
                              value={trackingDraft}
                              onChange={(e) => setTrackingDraft(e.target.value)}
                              placeholder="AWB / Tracking No."
                              className="px-3 py-1.5 border border-slate-300 rounded-lg font-mono"
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveTracking(selectedOrder)}
                              className="px-3 py-1.5 bg-slate-900 text-white rounded-lg font-semibold cursor-pointer inline-flex items-center justify-center gap-1"
                            >
                              <Truck className="w-3.5 h-3.5" /> Save Tracking
                            </button>
                          </div>

                          {/* Order Timeline */}
                          {Array.isArray(selectedOrder.order_events) && selectedOrder.order_events.length > 0 && (
                            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5">
                              <div className="font-bold text-slate-700">Order Activity Timeline</div>
                              {selectedOrder.order_events.map((ev, i) => (
                                <div key={i} className="flex items-center justify-between text-[11px] text-slate-600">
                                  <span className="flex items-center gap-1.5">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                    <b>{ev.status}</b>: {ev.note}
                                  </span>
                                  <span className="text-slate-400">{new Date(ev.timestamp).toLocaleString('en-IN')}</span>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Items */}
                          <div className="space-y-1.5 border-t border-slate-200 pt-2.5">
                            <div className="font-bold text-slate-700">Items</div>
                            {(selectedOrder.invoice_items || []).map((it) => (
                              <div key={it.id} className="flex justify-between py-1 border-b border-slate-100">
                                <span><b>{it.name}</b> ({it.sku}) × {it.qty}</span>
                                <span className="font-semibold">{formatRs(it.line_total, currency)}</span>
                              </div>
                            ))}
                          </div>

                          <div className="space-y-1 text-slate-600">
                            <div className="flex justify-between"><span>Subtotal</span><span>{formatRs(selectedOrder.subtotal, currency)}</span></div>
                            <div className="flex justify-between"><span>GST</span><span>{formatRs(selectedOrder.tax_amount, currency)}</span></div>
                            <div className="flex justify-between"><span>Shipping</span><span>{formatRs(selectedOrder.shipping_charge || 0, currency)}</span></div>
                            <div className="flex justify-between font-bold text-sm text-slate-900 pt-1 border-t border-slate-200">
                              <span>Grand Total</span>
                              <span className="text-emerald-700">{formatRs(selectedOrder.total_amount, currency)}</span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* PAYMENTS LEDGER TAB */}
              {tab === 'payments' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Automated Payments Ledger</h3>
                      <p className="text-xs text-slate-500">Every verified online payment & settled COD transaction</p>
                    </div>
                    <button onClick={loadOrders} className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                      <RefreshCw className={`w-3.5 h-3.5 ${loadingOrders ? 'animate-spin' : ''}`} /> Refresh
                    </button>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 text-slate-600 uppercase text-[11px]">
                        <tr>
                          <th className="px-3.5 py-2.5">Date</th>
                          <th className="px-3.5 py-2.5">Invoice</th>
                          <th className="px-3.5 py-2.5">Customer</th>
                          <th className="px-3.5 py-2.5">Method</th>
                          <th className="px-3.5 py-2.5">UTR / Reference</th>
                          <th className="px-3.5 py-2.5 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {payments.length === 0 ? (
                          <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-400">No payments recorded yet.</td></tr>
                        ) : (
                          payments.map((p) => (
                            <tr key={p.id} className="hover:bg-slate-50">
                              <td className="px-3.5 py-2.5 text-slate-500">{p.paid_at ? new Date(p.paid_at).toLocaleString('en-IN') : '—'}</td>
                              <td className="px-3.5 py-2.5 font-mono font-bold text-slate-900">{p.invoices?.invoice_no || '—'}</td>
                              <td className="px-3.5 py-2.5 text-slate-800">{p.invoices?.customer_name || 'Customer'}</td>
                              <td className="px-3.5 py-2.5 font-medium text-slate-700">{p.method}</td>
                              <td className="px-3.5 py-2.5 font-mono text-emerald-700">{p.reference || '—'}</td>
                              <td className="px-3.5 py-2.5 text-right font-bold text-emerald-700">{formatRs(p.amount, currency)}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* PROJECTS TAB */}
              {tab === 'projects' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Project List Management ({projects.length})</h3>
                      <p className="text-xs text-slate-500">Projects added here appear in Storefront → Resources → Projects</p>
                    </div>
                    <button
                      onClick={() => {
                        setEditingProject({ isNew: true });
                        setProjForm({ title: '', category: 'Embedded & IoT', author: 'TechArtMedia Engineering', summary: '', components_used: '', content: '', is_active: true });
                      }}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" /> Add Project
                    </button>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 text-slate-600 uppercase text-[11px]">
                        <tr>
                          <th className="px-3.5 py-2.5">Project Title</th>
                          <th className="px-3.5 py-2.5">Category</th>
                          <th className="px-3.5 py-2.5">Hits</th>
                          <th className="px-3.5 py-2.5">Status</th>
                          <th className="px-3.5 py-2.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {projects.map((p) => (
                          <tr key={p.id} className="hover:bg-slate-50">
                            <td className="px-3.5 py-2.5">
                              <div className="font-semibold text-slate-900">{p.title}</div>
                              <div className="text-[11px] text-slate-500 line-clamp-1">{p.summary}</div>
                            </td>
                            <td className="px-3.5 py-2.5 text-slate-600">{p.category}</td>
                            <td className="px-3.5 py-2.5 font-mono">{p.hits || 0}</td>
                            <td className="px-3.5 py-2.5">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${p.is_active !== false ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'}`}>
                                {p.is_active !== false ? 'Visible' : 'Hidden'}
                              </span>
                            </td>
                            <td className="px-3.5 py-2.5 text-right space-x-1">
                              <button
                                onClick={() => {
                                  setEditingProject(p);
                                  setProjForm({
                                    title: p.title || '', category: p.category || 'Embedded & IoT',
                                    author: p.author || 'TechArtMedia Engineering', summary: p.summary || '',
                                    components_used: p.components_used || '', content: p.content || '',
                                    is_active: p.is_active !== false
                                  });
                                }}
                                className="p-1.5 text-sky-700 hover:bg-sky-50 rounded-lg cursor-pointer"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={async () => {
                                  await deleteProject(p.id);
                                  await loadOrders();
                                  flashMsg('Project deleted');
                                }}
                                className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ENQUIRIES TAB */}
              {tab === 'enquiries' && (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-slate-900">Contact Us Enquiries ({enquiries.length})</h3>
                  <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
                    {enquiries.length === 0 ? (
                      <div className="p-10 text-center text-xs text-slate-400">No enquiries received yet.</div>
                    ) : (
                      enquiries.map((eq) => (
                        <div key={eq.id} className="p-4 text-xs space-y-1">
                          <div className="flex flex-wrap justify-between gap-2">
                            <span className="font-bold text-slate-900">{eq.name} ({eq.email}{eq.phone ? ` • ${eq.phone}` : ''})</span>
                            <span className="text-slate-400">{new Date(eq.created_at).toLocaleString('en-IN')}</span>
                          </div>
                          <div className="font-semibold text-sky-700">{eq.subject}</div>
                          <p className="text-slate-600">{eq.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* CUSTOMERS TAB */}
              {tab === 'customers' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Customer Directory ({customerList.length})</h3>
                      <p className="text-xs text-slate-500">Order volume, GSTIN & lifetime spend per customer</p>
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 text-slate-600 uppercase text-[11px]">
                        <tr>
                          <th className="px-3.5 py-2.5">Customer</th>
                          <th className="px-3.5 py-2.5">Phone / Email</th>
                          <th className="px-3.5 py-2.5">GSTIN</th>
                          <th className="px-3.5 py-2.5 text-center">Orders</th>
                          <th className="px-3.5 py-2.5 text-right">Total Spend</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {customerList.map((c, idx) => (
                          <tr key={idx} className="hover:bg-slate-50">
                            <td className="px-3.5 py-2.5 font-semibold text-slate-900">{c.name}</td>
                            <td className="px-3.5 py-2.5 text-slate-600">{c.phone} {c.email ? `• ${c.email}` : ''}</td>
                            <td className="px-3.5 py-2.5 font-mono text-slate-600">{c.gstin || '—'}</td>
                            <td className="px-3.5 py-2.5 text-center font-bold">{c.ordersCount}</td>
                            <td className="px-3.5 py-2.5 text-right font-bold text-emerald-700">{formatRs(c.totalSpend, currency)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* SETTINGS & EXPORTS TAB */}
              {tab === 'settings' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  <form onSubmit={handleSaveSettings} className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-xs">
                    <div className="text-sm font-bold text-slate-900">Store & Admin Credentials</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div><label className="block font-semibold text-slate-700 mb-1">Company Name</label><input value={storeCfg.company_name} onChange={(e) => setStoreCfg((s) => ({ ...s, company_name: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg" /></div>
                      <div><label className="block font-semibold text-slate-700 mb-1">Support Phone</label><input value={storeCfg.company_phone} onChange={(e) => setStoreCfg((s) => ({ ...s, company_phone: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg" /></div>
                      <div><label className="block font-semibold text-slate-700 mb-1">Seller GSTIN</label><input value={storeCfg.company_gstin} onChange={(e) => setStoreCfg((s) => ({ ...s, company_gstin: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" /></div>
                      <div><label className="block font-semibold text-slate-700 mb-1">Address</label><input value={storeCfg.company_address} onChange={(e) => setStoreCfg((s) => ({ ...s, company_address: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg" /></div>
                      <div><label className="block font-semibold text-slate-700 mb-1">Admin Login ID</label><input value={storeCfg.admin_id} onChange={(e) => setStoreCfg((s) => ({ ...s, admin_id: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg" /></div>
                      <div><label className="block font-semibold text-slate-700 mb-1">Admin Password</label><input type="password" value={storeCfg.admin_pin} onChange={(e) => setStoreCfg((s) => ({ ...s, admin_pin: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg" /></div>
                    </div>
                    <button type="submit" disabled={savingCfg} className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl cursor-pointer">
                      {savingCfg ? 'Saving...' : 'Save Settings'}
                    </button>
                  </form>

                  <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-xs">
                    <div className="text-sm font-bold text-slate-900">Business Reports (CSV Export)</div>
                    <p className="text-slate-500">Download full order, payment, and inventory data for accounting & GST filing.</p>
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => exportCsv(orders.map((o) => ({
                          invoice_no: o.invoice_no,
                          date: o.created_at,
                          customer: o.customer_name,
                          phone: o.customer_phone,
                          gstin: o.customer_gstin,
                          order_status: o.order_status,
                          payment_status: o.status,
                          payment_method: o.payment_method,
                          payment_ref: o.payment_reference,
                          subtotal: o.subtotal,
                          tax: o.tax_amount,
                          shipping: o.shipping_charge,
                          total: o.total_amount
                        })), 'techartmedia-orders.csv')}
                        className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Download className="w-4 h-4" /> Export Orders CSV
                      </button>
                      <button
                        type="button"
                        onClick={() => exportCsv(components.map((c) => ({
                          sku: c.sku,
                          mpn: c.mpn,
                          name: c.name,
                          category: c.category,
                          cost_price: c.cost_price,
                          sell_price: c.sell_price,
                          tax_rate: c.tax_rate,
                          stock_qty: c.stock_qty,
                          bin_location: c.bin_location
                        })), 'techartmedia-inventory.csv')}
                        className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Download className="w-4 h-4" /> Export Inventory CSV
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* INVENTORY TAB */}
              {tab === 'inventory' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                    <div className="bg-white border border-slate-200 rounded-xl p-3">
                      <div className="text-slate-500">Total SKUs</div>
                      <div className="text-base font-bold text-slate-900">{components.length}</div>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-xl p-3">
                      <div className="text-slate-500">Visible on Store</div>
                      <div className="text-base font-bold text-emerald-700">{components.filter((c) => c.is_active !== false).length}</div>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-xl p-3">
                      <div className="text-slate-500">Total Units in Stock</div>
                      <div className="text-base font-bold text-sky-700">{components.reduce((s, c) => s + (Number(c.stock_qty) || 0), 0)}</div>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-xl p-3">
                      <div className="text-slate-500">Low / Out of Stock</div>
                      <div className="text-base font-bold text-rose-600">{components.filter((c) => Number(c.stock_qty) <= Number(c.min_stock)).length}</div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                        <input
                          value={invSearch}
                          onChange={(e) => setInvSearch(e.target.value)}
                          placeholder="Search SKU, MPN, name..."
                          className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl w-64"
                        />
                      </div>
                      <select
                        value={invStockFilter}
                        onChange={(e) => setInvStockFilter(e.target.value)}
                        className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl"
                      >
                        <option value="ALL">All Stock</option>
                        <option value="LOW">Low Stock</option>
                        <option value="OUT">Out of Stock</option>
                      </select>
                    </div>
                    <button
                      onClick={() => openCompForm(null)}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" /> Add Component
                    </button>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 text-slate-600 uppercase text-[11px]">
                        <tr>
                          <th className="px-3 py-2.5">Component</th>
                          <th className="px-3 py-2.5">Category / Bin</th>
                          <th className="px-3 py-2.5">Cost</th>
                          <th className="px-3 py-2.5">Sell Price</th>
                          <th className="px-3 py-2.5">Margin</th>
                          <th className="px-3 py-2.5">Stock</th>
                          <th className="px-3 py-2.5">Storefront</th>
                          <th className="px-3 py-2.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredComponents.map((c) => {
                          const isLow = Number(c.stock_qty) <= Number(c.min_stock);
                          const cost = Number(c.cost_price) || 0;
                          const sell = Number(c.sell_price) || 0;
                          const margin = sell > 0 && cost > 0 ? Math.round(((sell - cost) / sell) * 100) : null;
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
                              <td className="px-3 py-2.5 text-slate-600">
                                <div>{c.category}</div>
                                <div className="text-[10px] text-slate-400">{c.bin_location || 'Main Rack'}</div>
                              </td>
                              <td className="px-3 py-2.5 text-slate-600">{formatRs(cost, currency)}</td>
                              <td className="px-3 py-2.5 font-semibold text-slate-900">{formatRs(sell, currency)}</td>
                              <td className="px-3 py-2.5 text-slate-600">{margin !== null ? `${margin}%` : '—'}</td>
                              <td className="px-3 py-2.5">
                                <div className="flex items-center gap-1">
                                  <button onClick={() => handleQuickStock(c, -1)} className="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 font-bold cursor-pointer">-</button>
                                  <span className={`font-bold px-1.5 ${isLow ? 'text-rose-600' : 'text-emerald-700'}`}>{c.stock_qty}</span>
                                  <button onClick={() => handleQuickStock(c, 1)} className="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 font-bold cursor-pointer">+</button>
                                  <button onClick={() => handleQuickStock(c, 10)} className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold cursor-pointer">+10</button>
                                </div>
                              </td>
                              <td className="px-3 py-2.5">
                                <button
                                  type="button"
                                  onClick={() => handleToggleVisibility(c)}
                                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                                    c.is_active !== false
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      : 'bg-slate-100 text-slate-500 border border-slate-200'
                                  }`}
                                >
                                  {c.is_active !== false ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                                  {c.is_active !== false ? 'Visible' : 'Hidden'}
                                </button>
                              </td>
                              <td className="px-3 py-2.5 text-right space-x-1">
                                <button onClick={() => openCompForm(c)} className="p-1.5 text-sky-700 hover:bg-sky-50 rounded-lg cursor-pointer" title="Edit">
                                  <Edit3 className="w-4 h-4" />
                                </button>
                                <button onClick={() => handleDeleteComp(c)} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer" title="Delete">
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
          </div>
        )}
      </div>

      {/* Add / Edit Component Modal */}
      {editingComp && (
        <div className="fixed inset-0 z-[60] bg-slate-950/70 flex items-center justify-center p-4" onClick={() => setEditingComp(null)}>
          <form onSubmit={handleSaveComp} onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
              <div className="font-bold text-sm">{editingComp.id ? `Edit ${editingComp.name}` : 'Add New Component'}</div>
              <button type="button" onClick={() => setEditingComp(null)} className="text-slate-300 hover:text-white cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-5 overflow-y-auto space-y-3 text-xs">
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
                    <span className="text-[11px] text-slate-500">or paste image URL</span>
                  </div>
                  <input value={compForm.image_url} onChange={(e) => setCompForm((f) => ({ ...f, image_url: e.target.value }))} placeholder="https://..." className="w-full px-3 py-1.5 border border-slate-300 rounded-lg bg-white" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div><label className="block font-semibold text-slate-700 mb-1">Component Name *</label><input required value={compForm.name} onChange={(e) => setCompForm((f) => ({ ...f, name: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg" /></div>
                <div><label className="block font-semibold text-slate-700 mb-1">SKU *</label><input required value={compForm.sku} onChange={(e) => setCompForm((f) => ({ ...f, sku: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" /></div>
                <div><label className="block font-semibold text-slate-700 mb-1">MPN</label><input value={compForm.mpn} onChange={(e) => setCompForm((f) => ({ ...f, mpn: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono" /></div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category *</label>
                  <select value={compForm.category} onChange={(e) => setCompForm((f) => ({ ...f, category: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
                    {CATEGORIES.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                </div>
                <div><label className="block font-semibold text-slate-700 mb-1">Manufacturer</label><input value={compForm.manufacturer} onChange={(e) => setCompForm((f) => ({ ...f, manufacturer: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg" /></div>
                <div><label className="block font-semibold text-slate-700 mb-1">Package Type</label><input value={compForm.package_type} onChange={(e) => setCompForm((f) => ({ ...f, package_type: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg" /></div>
                <div><label className="block font-semibold text-slate-700 mb-1">Cost Price ({currency})</label><input type="number" step="0.01" value={compForm.cost_price} onChange={(e) => setCompForm((f) => ({ ...f, cost_price: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg" /></div>
                <div><label className="block font-semibold text-slate-700 mb-1">Sell Price ({currency}) *</label><input required type="number" step="0.01" value={compForm.sell_price} onChange={(e) => setCompForm((f) => ({ ...f, sell_price: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg" /></div>
                <div><label className="block font-semibold text-slate-700 mb-1">GST Rate (%)</label><input type="number" step="0.01" value={compForm.tax_rate} onChange={(e) => setCompForm((f) => ({ ...f, tax_rate: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg" /></div>
                <div><label className="block font-semibold text-slate-700 mb-1">Stock Quantity *</label><input required type="number" value={compForm.stock_qty} onChange={(e) => setCompForm((f) => ({ ...f, stock_qty: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg" /></div>
                <div><label className="block font-semibold text-slate-700 mb-1">Min Stock Alert</label><input type="number" value={compForm.min_stock} onChange={(e) => setCompForm((f) => ({ ...f, min_stock: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg" /></div>
                <div><label className="block font-semibold text-slate-700 mb-1">Warehouse Bin</label><input value={compForm.bin_location} onChange={(e) => setCompForm((f) => ({ ...f, bin_location: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg" /></div>
              </div>
              <div><label className="block font-semibold text-slate-700 mb-1">Notes / Specs</label><textarea rows={2} value={compForm.notes} onChange={(e) => setCompForm((f) => ({ ...f, notes: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg" /></div>
              <label className="flex items-center gap-2 font-semibold text-slate-700 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={compForm.is_active !== false}
                  onChange={(e) => setCompForm((f) => ({ ...f, is_active: e.target.checked }))}
                />
                <span>Visible to customers on storefront</span>
              </label>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
              <button type="button" onClick={() => setEditingComp(null)} className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer">Cancel</button>
              <button type="submit" disabled={savingComp} className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold cursor-pointer">{savingComp ? 'Saving...' : 'Save Component'}</button>
            </div>
          </form>
        </div>
      )}

      {editingProject && (
        <div className="fixed inset-0 z-[65] bg-slate-950/70 flex items-center justify-center p-4" onClick={() => setEditingProject(null)}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await upsertProject(projForm, editingProject?.id || null);
                setEditingProject(null);
                await loadOrders();
                flashMsg(editingProject?.id ? 'Project updated!' : 'Project added!');
              } catch (err) {
                flashMsg(err.message, 'error');
              }
            }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-2xl w-full max-w-xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]"
          >
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
              <div className="font-bold text-sm">{editingProject.id ? 'Edit Project' : 'Add New Project'}</div>
              <button type="button" onClick={() => setEditingProject(null)} className="text-slate-300 hover:text-white cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-5 overflow-y-auto space-y-3 text-xs">
              <div><label className="block font-semibold text-slate-700 mb-1">Project Title *</label><input required value={projForm.title} onChange={(e) => setProjForm((p) => ({ ...p, title: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block font-semibold text-slate-700 mb-1">Category</label><input value={projForm.category} onChange={(e) => setProjForm((p) => ({ ...p, category: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg" /></div>
                <div><label className="block font-semibold text-slate-700 mb-1">Author</label><input value={projForm.author} onChange={(e) => setProjForm((p) => ({ ...p, author: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg" /></div>
              </div>
              <div><label className="block font-semibold text-slate-700 mb-1">Summary</label><input value={projForm.summary} onChange={(e) => setProjForm((p) => ({ ...p, summary: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg" /></div>
              <div><label className="block font-semibold text-slate-700 mb-1">Components Used</label><input value={projForm.components_used} onChange={(e) => setProjForm((p) => ({ ...p, components_used: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg" /></div>
              <div><label className="block font-semibold text-slate-700 mb-1">Project Guide / Notes</label><textarea rows={4} value={projForm.content} onChange={(e) => setProjForm((p) => ({ ...p, content: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg" /></div>
              <label className="flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                <input type="checkbox" checked={projForm.is_active !== false} onChange={(e) => setProjForm((p) => ({ ...p, is_active: e.target.checked }))} />
                <span>Visible on Storefront Project List</span>
              </label>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
              <button type="button" onClick={() => setEditingProject(null)} className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-semibold cursor-pointer">Cancel</button>
              <button type="submit" className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold cursor-pointer">Save Project</button>
            </div>
          </form>
        </div>
      )}

      {confirmDeleteComp && (
        <div className="fixed inset-0 z-[70] bg-slate-950/70 flex items-center justify-center p-4" onClick={() => setConfirmDeleteComp(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm border border-slate-200 p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-rose-50 text-rose-600">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Delete Component?</h3>
                <p className="text-xs text-slate-600 mt-1">
                  Remove <b>{confirmDeleteComp.name}</b> (<span className="font-mono">{confirmDeleteComp.sku}</span>) from the store catalog?
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setConfirmDeleteComp(null)} className="px-3.5 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer">
                Cancel
              </button>
              <button type="button" onClick={confirmDeleteAction} className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold cursor-pointer">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
