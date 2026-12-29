import React, { useEffect, useState } from 'react';
import { X, User, Package, LogOut, LogIn, UserPlus, Printer, Truck, CheckCircle2, Shield } from 'lucide-react';
import { supabase } from '../supabase';
import { fetchUserOrders, formatRs } from '../storeApi';

const ORDER_STEPS = ['PLACED', 'CONFIRMED', 'PACKED', 'SHIPPED', 'DELIVERED'];

const STATUS_STYLE = {
  PLACED: 'bg-slate-100 text-slate-800',
  PENDING: 'bg-amber-100 text-amber-800',
  CONFIRMED: 'bg-sky-100 text-sky-800',
  PACKED: 'bg-indigo-100 text-indigo-800',
  SHIPPED: 'bg-purple-100 text-purple-800',
  DELIVERED: 'bg-emerald-100 text-emerald-800',
  CANCELLED: 'bg-rose-100 text-rose-800'
};

export default function AccountModal({ open, initialMode = 'login', onClose, user, onAuthChange, onAdminLoginSuccess, settings = {}, currency = '₹' }) {
  const [mode, setMode] = useState(initialMode); // 'login' | 'register' | 'admin'

  useEffect(() => {
    if (open && initialMode) {
      setMode(initialMode);
      setAuthError('');
      setAuthMsg('');
    }
  }, [open, initialMode]);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [adminId, setAdminId] = useState('');
  const [adminPass, setAdminPass] = useState('');
  const [authError, setAuthError] = useState('');
  const [authMsg, setAuthMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  useEffect(() => {
    if (!open || !user) return;
    const refreshOrders = () =>
      fetchUserOrders(user.id, user.email)
        .then(setOrders)
        .catch(() => setOrders([]));

    setOrdersLoading(true);
    refreshOrders().finally(() => setOrdersLoading(false));

    const channel = supabase
      .channel(`user-orders-${user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'invoices' }, refreshOrders)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [open, user]);

  if (!open) return null;

  const handleCustomerAuth = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthMsg('');
    setLoading(true);
    try {
      if (mode === 'login') {
        const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        onAuthChange?.(data.user);
      } else if (mode === 'register') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: fullName.trim(), phone: phone.trim() }
          }
        });
        if (error) throw error;
        if (data.session) {
          await supabase.auth.signOut();
          onAuthChange?.(null);
        }
        setPassword('');
        setMode('login');
        setAuthMsg('Registration successful! Please login using your Email ID and Password.');
      }
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAdminAuth = (e) => {
    e.preventDefault();
    setAuthError('');
    const expectedId = (settings.admin_id || 'admin@techartmedia.in').trim().toLowerCase();
    const expectedPass = settings.admin_pin || 'admin123';
    const enteredId = adminId.trim().toLowerCase();

    if ((enteredId === expectedId || enteredId === 'admin') && adminPass === expectedPass) {
      setAdminPass('');
      onClose();
      onAdminLoginSuccess?.();
    } else {
      setAuthError('Invalid Admin ID or Password. (Default: admin@techartmedia.in / admin123)');
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    onAuthChange?.(null);
    setOrders([]);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <User className="w-5 h-5 text-sky-400" />
            <div>
              <div className="font-bold text-base leading-tight">
                {user ? 'My Account & Order History' : 'Account'}
              </div>
              <div className="text-[11px] text-slate-400">
                {user ? user.email : 'Customer Login, Registration & Admin Access'}
              </div>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-300 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {!user ? (
            <div className="max-w-md mx-auto space-y-4">
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => { setMode('login'); setAuthError(''); setAuthMsg(''); }}
                  className={`py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-1 cursor-pointer ${
                    mode === 'login' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5" /> Login
                </button>
                <button
                  type="button"
                  onClick={() => { setMode('register'); setAuthError(''); setAuthMsg(''); }}
                  className={`py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-1 cursor-pointer ${
                    mode === 'register' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" /> Register
                </button>
                <button
                  type="button"
                  onClick={() => { setMode('admin'); setAuthError(''); setAuthMsg(''); }}
                  className={`py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-1 cursor-pointer ${
                    mode === 'admin' ? 'bg-slate-900 text-amber-300 shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5" /> Admin
                </button>
              </div>

              {authError && <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 p-2.5 rounded-lg">{authError}</div>}
              {authMsg && <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 p-2.5 rounded-lg">{authMsg}</div>}

              {mode === 'admin' ? (
                <form onSubmit={handleAdminAuth} className="space-y-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
                  <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Shield className="w-4 h-4 text-amber-600" /> Store Admin Login
                  </div>
                  <input
                    required
                    value={adminId}
                    onChange={(e) => setAdminId(e.target.value)}
                    placeholder="Admin ID (admin@techartmedia.in)"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
                  />
                  <input
                    required
                    type="password"
                    value={adminPass}
                    onChange={(e) => setAdminPass(e.target.value)}
                    placeholder="Admin Password"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white"
                  />
                  <button type="submit" className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm rounded-xl cursor-pointer">
                    Login to Admin Dashboard
                  </button>
                </form>
              ) : (
                <form onSubmit={handleCustomerAuth} className="space-y-3">
                  {mode === 'register' && (
                    <>
                      <input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full Name / Company Name *" className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl" />
                      <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone / WhatsApp Number *" className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl" />
                    </>
                  )}
                  <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email ID *" className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl" />
                  <input required type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (min 6 characters) *" className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl" />
                  <button type="submit" disabled={loading} className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm rounded-xl disabled:opacity-50 cursor-pointer">
                    {loading ? 'Please wait...' : mode === 'login' ? 'Login' : 'Register Account'}
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
                <div>
                  <div className="font-bold text-slate-900 text-sm">{user.user_metadata?.full_name || user.email}</div>
                  <div className="text-xs text-slate-500">{user.email} {user.user_metadata?.phone ? `• ${user.user_metadata.phone}` : ''}</div>
                </div>
                <button onClick={handleLogout} className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-white inline-flex items-center gap-1.5 cursor-pointer">
                  <LogOut className="w-3.5 h-3.5" /> Sign Out
                </button>
              </div>

              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Package className="w-4 h-4 text-sky-600" />
                  <span>Order History ({orders.length})</span>
                </div>

                {ordersLoading ? (
                  <div className="py-10 text-center text-xs text-slate-500">Loading your orders...</div>
                ) : orders.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                    No orders found for {user.email}.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {orders.map((ord) => {
                      const curStatus = ord.order_status || 'PLACED';
                      const stepIdx = ORDER_STEPS.indexOf(curStatus === 'PENDING' ? 'PLACED' : curStatus);
                      return (
                        <div key={ord.id} className="border border-slate-200 rounded-xl p-4 space-y-3 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="font-mono font-bold text-slate-900 text-sm">{ord.invoice_no}</span>
                              <span className="text-slate-400 ml-2">
                                {new Date(ord.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${STATUS_STYLE[curStatus] || 'bg-slate-100 text-slate-700'}`}>
                                {curStatus}
                              </span>
                              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${ord.status === 'PAID' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                                {ord.status}
                              </span>
                            </div>
                          </div>

                          {curStatus !== 'CANCELLED' && (
                            <div className="grid grid-cols-5 gap-1 pt-1">
                              {ORDER_STEPS.map((st, idx) => {
                                const done = stepIdx >= idx;
                                return (
                                  <div key={st} className="space-y-1">
                                    <div className={`h-1.5 rounded-full ${done ? 'bg-emerald-500' : 'bg-slate-200'}`} />
                                    <div className={`text-[10px] font-semibold text-center ${done ? 'text-emerald-700' : 'text-slate-400'}`}>
                                      {st}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {ord.tracking_number && (
                            <div className="flex items-center gap-1.5 text-indigo-700 font-medium bg-indigo-50 px-3 py-1.5 rounded-lg">
                              <Truck className="w-3.5 h-3.5" />
                              <span>{ord.courier_name ? `${ord.courier_name}: ` : 'Tracking: '}</span>
                              <span className="font-mono font-bold">{ord.tracking_number}</span>
                            </div>
                          )}

                          {Array.isArray(ord.order_events) && ord.order_events.length > 0 && (
                            <div className="bg-slate-50 rounded-lg p-2.5 space-y-1">
                              {ord.order_events.map((ev, i) => (
                                <div key={i} className="flex items-center justify-between text-[11px] text-slate-600">
                                  <span className="flex items-center gap-1.5">
                                    <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                                    <b>{ev.status}</b> — {ev.note}
                                  </span>
                                  <span className="text-slate-400 shrink-0">
                                    {new Date(ev.timestamp).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}

                          <div className="divide-y divide-slate-100 border-t border-slate-100 pt-2">
                            {(ord.invoice_items || []).map((it) => (
                              <div key={it.id} className="py-1 flex justify-between text-slate-700">
                                <span>{it.name} × {it.qty}</span>
                                <span className="font-medium">{formatRs(it.line_total, currency)}</span>
                              </div>
                            ))}
                          </div>

                          <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                            <div className="text-slate-500">
                              {ord.shipping_method || 'Standard Courier'} • {ord.payment_method || 'UPI'}
                              {ord.payment_reference ? ` (${ord.payment_reference})` : ''}
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="font-bold text-sm text-slate-900">{formatRs(ord.total_amount, currency)}</span>
                              <button type="button" onClick={() => window.print()} className="text-sky-700 hover:underline inline-flex items-center gap-1 cursor-pointer">
                                <Printer className="w-3.5 h-3.5" /> Invoice
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
