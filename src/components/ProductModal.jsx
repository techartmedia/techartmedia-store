import React, { useState } from 'react';
import { X, ShoppingCart, Package, MapPin, ShieldCheck } from 'lucide-react';
import { formatRs } from '../storeApi';
import ComponentImage from './ComponentImage';

export default function ProductModal({ product, onClose, onAddToCart, currency = '₹' }) {
  const [qty, setQty] = useState(1);
  if (!product) return null;

  const inclGst = Number(product.sell_price) * (1 + Number(product.tax_rate) / 100);
  const outOfStock = product.stock_qty <= 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4" onClick={onClose}>
      <div
        className="bg-white rounded-xl shadow-2xl w-full max-w-xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">{product.category}</div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex items-start gap-4">
            <div className="w-24 h-24 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center p-2 shrink-0 overflow-hidden">
              <ComponentImage src={product.image_url} alt={product.name} iconClassName="w-10 h-10 text-slate-400" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-slate-900">{product.name}</h2>
              <div className="text-xs text-slate-500 font-mono">
                SKU: {product.sku} {product.mpn ? `• MPN: ${product.mpn}` : ''}
              </div>
              <div className="flex items-center gap-2 pt-1">
                <span className="text-xl font-bold text-[#d32f2f]">{formatRs(product.sell_price, currency)}</span>
                <span className="text-xs font-medium text-slate-600">+ {product.tax_rate}% GST</span>
              </div>
              <div className="text-xs text-slate-500">{formatRs(inclGst, currency)} incl. GST</div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-slate-400">Manufacturer</div>
              <div className="font-semibold text-slate-800 mt-0.5">{product.manufacturer || 'Standard'}</div>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-start gap-1.5">
              <Package className="w-3.5 h-3.5 text-slate-400 mt-0.5" />
              <div>
                <div className="text-slate-400">Package</div>
                <div className="font-semibold text-slate-800 mt-0.5">{product.package_type || 'Standard'}</div>
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-start gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-slate-400 mt-0.5" />
              <div>
                <div className="text-slate-400">Warehouse Bin</div>
                <div className="font-semibold text-slate-800 mt-0.5">{product.bin_location || 'Main Rack'}</div>
              </div>
            </div>
          </div>

          {product.notes && (
            <div className="text-xs text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-200">
              {product.notes}
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-slate-200">
            <div className="flex items-center gap-2 text-xs">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span className={outOfStock ? 'text-slate-500 font-medium' : 'text-emerald-700 font-semibold'}>
                {outOfStock ? 'Out of stock' : `In stock (${product.stock_qty} ${product.unit})`}
              </span>
            </div>

            {!outOfStock && (
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="1"
                  max={product.stock_qty}
                  value={qty}
                  onChange={(e) => setQty(Math.min(product.stock_qty, Math.max(1, Number(e.target.value) || 1)))}
                  className="w-16 px-2 py-2 text-sm text-center border border-slate-300 rounded-lg"
                />
                <button
                  onClick={() => {
                    onAddToCart(product, qty);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 cursor-pointer"
                >
                  <ShoppingCart className="w-4 h-4" /> Add to Cart
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
