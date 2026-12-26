import React, { useMemo, useState } from 'react';
import { X, Trash2, Plus, Minus, ShoppingBag, CheckCircle2 } from 'lucide-react';
import { formatRs, placeStoreOrder } from '../storeApi';

export default function CartDrawer({ open, onClose, cart, onUpdateQty, onRemove, onClear, onOrderSuccess, currency = '₹' }) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerGstin, setCustomerGstin] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  const totals = useMemo(() => {
    let subtotal = 0;
    let tax = 0;
    for (const item of cart) {
      const base = item.qty * Number(item.sell_price);
      const t = base * (Number(item.tax_rate) / 100);
      subtotal += base;
      tax += t;
    }
    return {
      subtotal: +subtotal.toFixed(2),
      tax: +tax.toFixed(2),
      total: +(subtotal + tax).toFixed(2)
    };
  }, [cart]);

  if (!open) return null;

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (cart.length === 0) return;
    setError('');
    setSubmitting(true);
    try {
      const inv = await placeStoreOrder({
        customerName,
        customerPhone,
        customerGstin,
        notes,
        paymentMethod,
        items: cart
      });
      setConfirmedOrder(inv);
      onClear();
      onOrderSuccess?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/55 backdrop-blur-xs" onClick={onClose}>
      <div
        className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl border-l border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-900 text-white">
          <div className="flex items-center gap-2 font-semibold">
            <ShoppingBag className="w-5 h-5 text-sky-400" />
            <span>Shopping Cart ({cart.reduce((s, i) => s + i.qty, 0)})</span>
          </div>
          <button onClick={onClose} className="p-1 text-slate-300 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {confirmedOrder ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <div className="text-lg font-bold text-slate-900">Order Confirmed!</div>
              <div className="text-sm text-slate-700">
                GST Invoice <span className="font-mono font-bold">{confirmedOrder.invoice_no}</span> has been generated and synced to TechArtMedia CircuitDesk.
              </div>
              <div className="text-base font-bold text-emerald-700">
                Total: {formatRs(confirmedOrder.total_amount, currency)} ({confirmedOrder.status})
              </div>
              <button
                onClick={() => {
                  setConfirmedOrder(null);
                  onClose();
                }}
                className="w-full py-2 bg-emerald-600 text-white font-semibold text-sm rounded-lg hover:bg-emerald-700 cursor-pointer"
              >
                Continue Shopping
              </button>
            </div>
          ) : cart.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-400">
              Your cart is empty. Add electronic components from the catalog.
            </div>
          ) : (
            <>
              <div className="divide-y divide-slate-100">
                {cart.map((item) => (
                  <div key={item.id} className="py-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">{item.name}</div>
                      <div className="text-xs text-slate-500 font-mono">
                        {item.mpn || item.sku} • {formatRs(item.sell_price, currency)} + {item.tax_rate}% GST
                      </div>
                      <div className="flex items-center gap-1.5 mt-2">
                        <button
                          onClick={() => onUpdateQty(item.id, item.qty - 1)}
                          className="p-1 rounded bg-slate-100 hover:bg-slate-200 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-xs font-semibold px-2">{item.qty}</span>
                        <button
                          onClick={() => onUpdateQty(item.id, item.qty + 1)}
                          className="p-1 rounded bg-slate-100 hover:bg-slate-200 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-bold text-[#d32f2f]">
                        {formatRs(item.qty * item.sell_price, currency)}
                      </div>
                      <button
                        onClick={() => onRemove(item.id)}
                        className="text-slate-400 hover:text-rose-600 mt-2 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <form id="store-checkout-form" onSubmit={handleCheckout} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Delivery & GST Billing Details
                </div>
                {error && <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 p-2 rounded">{error}</div>}
                <input
                  required
                  placeholder="Full Name / Company Name *"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    placeholder="Phone / WhatsApp *"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  />
                  <input
                    placeholder="GSTIN (optional)"
                    value={customerGstin}
                    onChange={(e) => setCustomerGstin(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="UPI">UPI (Paytm / GPay / PhonePe)</option>
                  <option value="Card">Credit / Debit Card</option>
                  <option value="Bank Transfer">NEFT / RTGS / IMPS</option>
                  <option value="Pay on Delivery / Credit">Pay on Delivery / Credit</option>
                </select>
                <input
                  placeholder="Delivery address or order notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                />
              </form>
            </>
          )}
        </div>

        {cart.length > 0 && !confirmedOrder && (
          <div className="p-5 border-t border-slate-200 bg-white space-y-3">
            <div className="space-y-1 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Subtotal (Excl. GST)</span>
                <span>{formatRs(totals.subtotal, currency)}</span>
              </div>
              <div className="flex justify-between">
                <span>GST</span>
                <span>{formatRs(totals.tax, currency)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-slate-900 pt-1 border-t border-slate-200">
                <span>Total (Incl. GST)</span>
                <span className="text-[#d32f2f]">{formatRs(totals.total, currency)}</span>
              </div>
            </div>
            <button
              type="submit"
              form="store-checkout-form"
              disabled={submitting}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm rounded-lg disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Placing Order...' : 'Place Order & Generate GST Invoice'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
