import React, { useState } from 'react';
import {
  X, ShoppingCart, Package, MapPin, ShieldCheck, FileText,
  Truck, Building2, Copy, Check, Share2, Heart
} from 'lucide-react';
import { formatRs } from '../storeApi';
import ComponentImage from './ComponentImage';

export default function ProductModal({
  product,
  related = [],
  onSelectProduct,
  onClose,
  onAddToCart,
  wished = false,
  onToggleWishlist,
  currency = '₹'
}) {
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState('specs');
  const [copied, setCopied] = useState(false);

  if (!product) return null;

  const inclGst = Number(product.sell_price) * (1 + Number(product.tax_rate) / 100);
  const outOfStock = product.stock_qty <= 0;

  const copyDetails = () => {
    const text = `${product.name} | SKU: ${product.sku}${product.mpn ? ` | MPN: ${product.mpn}` : ''} | Price: ${formatRs(product.sell_price, currency)} + GST (${formatRs(inclGst, currency)} incl. GST)`;
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(
    `Check out ${product.name} (SKU: ${product.sku}) at TechArtMedia Electronics — ${formatRs(product.sell_price, currency)} + GST`
  )}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl border border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-900 text-white">
          <div className="text-xs font-semibold uppercase tracking-wider text-sky-300">
            {product.category} {product.package_type ? `› ${product.package_type}` : ''}
          </div>
          <button onClick={onClose} className="text-slate-300 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {/* Top Product Buy Box */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-start">
            <div className="sm:col-span-5">
              <div className="aspect-square rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center p-4 overflow-hidden">
                <ComponentImage src={product.image_url} alt={product.name} iconClassName="w-16 h-16 text-slate-400" />
              </div>
              <div className="text-[10px] text-slate-400 text-center mt-1.5">
                Component image for reference; specifications match datasheet.
              </div>
            </div>

            <div className="sm:col-span-7 space-y-3">
              <h2 className="text-xl font-bold text-slate-900 leading-snug">{product.name}</h2>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono">
                <span>SKU: <b className="text-slate-800">{product.sku}</b></span>
                {product.mpn && <span>• MPN: <b className="text-slate-800">{product.mpn}</b></span>}
                {product.manufacturer && <span>• Brand: <b className="text-slate-800">{product.manufacturer}</b></span>}
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-slate-900">{formatRs(product.sell_price, currency)}</span>
                  <span className="text-xs font-semibold text-slate-600">+ {product.tax_rate}% GST</span>
                </div>
                <div className="text-xs text-emerald-700 font-semibold">{formatRs(inclGst, currency)} incl. GST</div>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <ShieldCheck className={`w-4 h-4 ${outOfStock ? 'text-slate-400' : 'text-emerald-600'}`} />
                <span className={outOfStock ? 'text-slate-500 font-medium' : 'text-emerald-700 font-semibold'}>
                  {outOfStock ? 'Currently Out of Stock' : `In Stock (${product.stock_qty} ${product.unit || 'pcs'} ready to ship)`}
                </span>
              </div>

              {!outOfStock && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <div className="inline-flex items-center border border-slate-300 rounded-xl overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      className="px-3 py-2 bg-slate-50 hover:bg-slate-100 text-sm font-bold cursor-pointer"
                    >
                      −
                    </button>
                    <input
                      type="number"
                      min="1"
                      max={product.stock_qty}
                      value={qty}
                      onChange={(e) => setQty(Math.min(product.stock_qty, Math.max(1, Number(e.target.value) || 1)))}
                      className="w-14 py-2 text-sm text-center font-semibold focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.min(product.stock_qty, q + 1))}
                      className="px-3 py-2 bg-slate-50 hover:bg-slate-100 text-sm font-bold cursor-pointer"
                    >
                      +
                    </button>
                  </div>

                  <button
                    onClick={() => {
                      onAddToCart(product, qty);
                      onClose();
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 cursor-pointer"
                  >
                    <ShoppingCart className="w-4 h-4" /> Add to Cart
                  </button>

                  {onToggleWishlist && (
                    <button
                      type="button"
                      onClick={() => onToggleWishlist(product.id)}
                      className={`p-2.5 border rounded-xl cursor-pointer ${
                        wished ? 'border-amber-400 bg-amber-50 text-amber-600' : 'border-slate-300 text-slate-500 hover:text-amber-600'
                      }`}
                      title="Add to Wishlist"
                    >
                      <Heart className={`w-4 h-4 ${wished ? 'fill-current' : ''}`} />
                    </button>
                  )}
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-1 text-xs">
                <button
                  type="button"
                  onClick={copyDetails}
                  className="px-3 py-1.5 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied!' : 'Copy Details'}
                </button>
                <a
                  href={whatsappShareUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 border border-slate-200 rounded-lg text-emerald-700 hover:bg-emerald-50 inline-flex items-center gap-1.5"
                >
                  <Share2 className="w-3.5 h-3.5" /> Share on WhatsApp
                </a>
              </div>
            </div>
          </div>

          {/* 4 Service Tiles */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            {[
              { icon: FileText, title: 'GST Invoice', sub: 'With every order' },
              { icon: Truck, title: 'Pan-India Dispatch', sub: 'Usually 2–6 days' },
              { icon: Building2, title: 'Bulk Orders', sub: 'BOM quotes available' },
              { icon: Package, title: 'ESD Protected', sub: 'Anti-static packing' }
            ].map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.title} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2">
                  <Icon className="w-4 h-4 text-sky-600 shrink-0" />
                  <div>
                    <div className="font-bold text-slate-800">{s.title}</div>
                    <div className="text-[10px] text-slate-500">{s.sub}</div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Tabs */}
          <div className="space-y-3">
            <div className="flex gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
              {[
                { id: 'specs', label: 'Overview & Specs' },
                { id: 'package', label: 'Package & Warehouse' },
                { id: 'faq', label: 'FAQ & GST Billing' }
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    tab === t.id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {tab === 'specs' && (
              <div className="text-xs text-slate-700 bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2 leading-relaxed">
                <p>{product.notes || 'Industrial-grade electronic component verified and stocked for rapid prototyping and production.'}</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-200">
                  <div><span className="text-slate-400">Category:</span> <b>{product.category}</b></div>
                  <div><span className="text-slate-400">Package:</span> <b>{product.package_type || 'Standard'}</b></div>
                  <div><span className="text-slate-400">GST Rate:</span> <b>{product.tax_rate}%</b></div>
                </div>
              </div>
            )}

            {tab === 'package' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-slate-400">Manufacturer</div>
                  <div className="font-semibold text-slate-900 mt-0.5">{product.manufacturer || 'Standard'}</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2">
                  <Package className="w-4 h-4 text-slate-400 mt-0.5" />
                  <div>
                    <div className="text-slate-400">Package / Type</div>
                    <div className="font-semibold text-slate-900 mt-0.5">{product.package_type || 'Standard'}</div>
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-slate-400 mt-0.5" />
                  <div>
                    <div className="text-slate-400">Warehouse Rack</div>
                    <div className="font-semibold text-slate-900 mt-0.5">{product.bin_location || 'Main Rack'}</div>
                  </div>
                </div>
              </div>
            )}

            {tab === 'faq' && (
              <div className="space-y-2 text-xs text-slate-600 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div><b>Can I claim GST Input Tax Credit?</b> Yes, enter your 15-digit GSTIN in Checkout Step 2.</div>
                <div><b>When will my order ship?</b> In-stock items ship within 1–2 business days via DTDC / BlueDart.</div>
                <div><b>How do I pay via UPI?</b> Scan the QR or pay to <span className="font-mono font-bold text-slate-800">8087084597@ptsbi</span> at checkout.</div>
              </div>
            )}
          </div>

          {/* Related Components */}
          {related.length > 0 && (
            <div className="space-y-2.5 pt-2 border-t border-slate-200">
              <div className="text-sm font-bold text-slate-900">Related Components</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {related.slice(0, 4).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => onSelectProduct?.(r)}
                    className="p-2.5 border border-slate-200 rounded-xl text-left hover:border-sky-400 transition cursor-pointer"
                  >
                    <div className="h-16 bg-slate-50 rounded-lg flex items-center justify-center p-1 mb-1.5 overflow-hidden">
                      <ComponentImage src={r.image_url} alt={r.name} iconClassName="w-6 h-6 text-slate-400" />
                    </div>
                    <div className="text-[11px] font-semibold text-slate-900 line-clamp-2">{r.name}</div>
                    <div className="text-[11px] font-bold text-emerald-700 mt-0.5">{formatRs(r.sell_price, currency)}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
