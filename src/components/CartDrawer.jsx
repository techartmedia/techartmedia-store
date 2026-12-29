import React, { useMemo } from 'react';
import { X, Trash2, Plus, Minus, ShoppingBag, Lock, ArrowRight, ShieldCheck, Truck } from 'lucide-react';
import { calculateOrderFinancials, formatRs } from '../storeApi';
import ComponentImage from './ComponentImage';

const FREE_SHIPPING_THRESHOLD = 1500;

export default function CartDrawer({ open, onClose, cart, onUpdateQty, onRemove, onClear, onProceedCheckout, currency = '₹' }) {
  const fin = useMemo(() => calculateOrderFinancials(cart), [cart]);

  if (!open) return null;

  const totalQty = cart.reduce((s, i) => s + i.qty, 0);
  const freeShippingRemaining = Math.max(0, +(FREE_SHIPPING_THRESHOLD - fin.grandTotal).toFixed(2));
  const progressPct = Math.min(100, Math.round((fin.grandTotal / FREE_SHIPPING_THRESHOLD) * 100));

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/55 backdrop-blur-xs" onClick={onClose}>
      <div
        className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl border-l border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-900 text-white">
          <div className="flex items-center gap-2 font-semibold">
            <ShoppingBag className="w-5 h-5 text-sky-400" />
            <span>Shopping Cart ({totalQty})</span>
          </div>
          <div className="flex items-center gap-3">
            {cart.length > 0 && (
              <button
                onClick={onClear}
                className="text-[11px] text-slate-300 hover:text-rose-300 cursor-pointer"
              >
                Clear All
              </button>
            )}
            <button onClick={onClose} className="p-1 text-slate-300 hover:text-white cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Free Shipping Progress */}
        {cart.length > 0 && (
          <div className="px-5 py-2.5 bg-sky-50/70 border-b border-sky-100 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
              <Truck className="w-3.5 h-3.5 text-sky-600 shrink-0" />
              {freeShippingRemaining === 0 ? (
                <span className="text-emerald-700 font-semibold">You unlocked FREE Standard Courier shipping!</span>
              ) : (
                <span>
                  Add <span className="font-bold text-slate-900">{formatRs(freeShippingRemaining, currency)}</span> more for FREE standard shipping
                </span>
              )}
            </div>
            <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${freeShippingRemaining === 0 ? 'bg-emerald-500' : 'bg-sky-500'}`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {cart.length === 0 ? (
            <div className="py-20 text-center space-y-2">
              <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto" />
              <div className="text-sm font-medium text-slate-500">Your cart is empty</div>
              <div className="text-xs text-slate-400">Add electronic components from the catalog to begin checkout.</div>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {cart.map((item) => {
                const lineBase = item.qty * Number(item.sell_price);
                const lineIncl = lineBase * (1 + Number(item.tax_rate) / 100);
                return (
                  <div key={item.id} className="py-3.5 flex items-start gap-3">
                    <div className="w-14 h-14 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center p-1.5 shrink-0 overflow-hidden">
                      <ComponentImage src={item.image_url} alt={item.name} iconClassName="w-6 h-6 text-slate-400" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-slate-900 truncate">{item.name}</div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        {item.mpn || item.sku} • {formatRs(item.sell_price, currency)} + {item.tax_rate}% GST
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        <div className="inline-flex items-center border border-slate-200 rounded-lg overflow-hidden">
                          <button
                            onClick={() => onUpdateQty(item.id, item.qty - 1)}
                            className="p-1.5 bg-slate-50 hover:bg-slate-100 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-xs font-semibold px-2.5">{item.qty}</span>
                          <button
                            onClick={() => onUpdateQty(item.id, item.qty + 1)}
                            disabled={item.qty >= item.stock_qty}
                            className="p-1.5 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <span className="text-[10px] text-slate-400">Max {item.stock_qty}</span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-bold text-slate-900">{formatRs(lineBase, currency)}</div>
                      <div className="text-[10px] text-slate-500">{formatRs(lineIncl, currency)} incl. GST</div>
                      <button
                        onClick={() => onRemove(item.id)}
                        title="Remove item"
                        className="text-slate-400 hover:text-rose-600 mt-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Financial Summary & Checkout CTA */}
        {cart.length > 0 && (
          <div className="p-5 border-t border-slate-200 bg-slate-50 space-y-3">
            <div className="space-y-1 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Subtotal (Excl. GST)</span>
                <span>{formatRs(fin.subtotal, currency)}</span>
              </div>
              <div className="flex justify-between">
                <span>CGST + SGST</span>
                <span>{formatRs(fin.tax, currency)} ({formatRs(fin.cgst, currency)} + {formatRs(fin.sgst, currency)})</span>
              </div>
              <div className="flex justify-between text-base font-bold text-slate-900 pt-1.5 border-t border-slate-200">
                <span>Order Total (Incl. GST)</span>
                <span className="text-emerald-700">{formatRs(fin.grandTotal, currency)}</span>
              </div>
            </div>

            <button
              onClick={() => {
                onClose();
                onProceedCheckout();
              }}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm rounded-xl flex items-center justify-center gap-2 shadow-xs cursor-pointer transition"
            >
              <Lock className="w-4 h-4" />
              Proceed to Secure Checkout
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>UPI (8087084597@ptsbi) • Cards • Net Banking • COD</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
