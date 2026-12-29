import React, { useState } from 'react';
import {
  X, ShoppingCart, Package, MapPin, ShieldCheck, FileText,
  Truck, Building2, Copy, Check, Share2, Heart, CheckCircle2, ListChecks, Box
} from 'lucide-react';
import { formatRs } from '../storeApi';
import { getProductDetails } from '../data/productSpecs';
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
  const [copied, setCopied] = useState(false);

  if (!product) return null;

  const details = getProductDetails(product);
  const inclGst = Number(product.sell_price) * (1 + Number(product.tax_rate) / 100);
  const outOfStock = product.stock_qty <= 0;

  const copyDetails = () => {
    const text = `${product.name} | SKU: ${product.sku}${product.mpn ? ` | MPN: ${product.mpn}` : ''} | Price: ${formatRs(product.sell_price, currency)} + GST (${formatRs(inclGst, currency)} incl. GST)`;
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(
    `Check out ${product.name} (SKU: ${product.sku}) at TechBasket By TechArtMedia — ${formatRs(product.sell_price, currency)} + GST`
  )}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-2 sm:p-5 overflow-y-auto" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl border border-slate-200 overflow-hidden my-auto max-h-[93vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Breadcrumb Bar */}
        <div className="px-6 py-3.5 border-b border-purple-900 flex items-center justify-between bg-[#3b0764] text-white">
          <div className="text-xs font-semibold tracking-wide text-lime-300">
            Home › {product.category} {product.package_type ? `› ${product.package_type}` : ''}
          </div>
          <button onClick={onClose} className="text-purple-200 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
          {/* Buy Box */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-start">
            <div className="sm:col-span-5">
              <div className="aspect-square rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center p-4 overflow-hidden">
                <ComponentImage src={product.image_url} alt={product.name} iconClassName="w-16 h-16 text-slate-400" />
              </div>
              <div className="text-[10px] text-slate-400 text-center mt-1.5">
                Product image shown for reference; electrical specs match datasheet.
              </div>
            </div>

            <div className="sm:col-span-7 space-y-3">
              <h2 className="text-xl font-bold text-slate-900 leading-snug">{product.name}</h2>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono">
                <span>SKU: <b className="text-slate-800">{product.sku}</b></span>
                {product.mpn && <span>• MPN: <b className="text-slate-800">{product.mpn}</b></span>}
                {product.manufacturer && <span>• Brand: <b className="text-slate-800">{product.manufacturer}</b></span>}
              </div>

              <div className="bg-purple-50/70 border border-purple-200 rounded-xl p-3.5 space-y-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-slate-900">{formatRs(product.sell_price, currency)}</span>
                  <span className="text-xs font-semibold text-slate-600">+ {product.tax_rate}% GST</span>
                </div>
                <div className="text-xs text-lime-700 font-bold">{formatRs(inclGst, currency)} incl. GST</div>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <ShieldCheck className={`w-4 h-4 ${outOfStock ? 'text-slate-400' : 'text-lime-600'}`} />
                <span className={outOfStock ? 'text-slate-500 font-medium' : 'text-lime-700 font-semibold'}>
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
                    className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold bg-violet-700 text-white rounded-xl hover:bg-violet-800 cursor-pointer"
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
                      title="Add to Wish List"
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
                  {copied ? <Check className="w-3.5 h-3.5 text-lime-600" /> : <Copy className="w-3.5 h-3.5" />}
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
              { icon: FileText, title: 'Tax Invoice', sub: 'B2B GSTIN support' },
              { icon: Truck, title: 'Fast Dispatch', sub: 'Usually 2–6 days' },
              { icon: Building2, title: 'Bulk Orders', sub: 'BOM quotes available' },
              { icon: Package, title: 'ESD Protected', sub: 'Anti-static packing' }
            ].map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.title} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2">
                  <Icon className="w-4 h-4 text-violet-700 shrink-0" />
                  <div>
                    <div className="font-bold text-slate-800">{s.title}</div>
                    <div className="text-[10px] text-slate-500">{s.sub}</div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 1. Product Description */}
          <section className="space-y-2 border-t border-slate-200 pt-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-violet-700" />
              <span>Product Description</span>
            </h3>
            <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 border border-slate-200 rounded-xl p-4">
              {details.description}
            </p>
          </section>

          {/* 2. Features */}
          <section className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <ListChecks className="w-4 h-4 text-lime-600" />
              <span>Features of {product.name}</span>
            </h3>
            <ul className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5 text-xs text-slate-700">
              {details.features.map((feat, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-lime-600 shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* 3. Specifications Table */}
          <section className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-violet-700" />
              <span>Specifications</span>
            </h3>
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left text-xs">
                <tbody className="divide-y divide-slate-200">
                  {details.specs.map(([k, v]) => (
                    <tr key={k} className="odd:bg-slate-50 even:bg-white">
                      <td className="px-4 py-2.5 font-semibold text-slate-700 w-2/5">{k}</td>
                      <td className="px-4 py-2.5 text-slate-800">{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 4. Package Includes */}
          <section className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Box className="w-4 h-4 text-lime-600" />
              <span>Package Includes</span>
            </h3>
            <ul className="bg-lime-50/50 border border-lime-200 rounded-xl p-4 space-y-1.5 text-xs text-slate-800 font-medium">
              {details.packageIncludes.map((item, i) => (
                <li key={i} className="flex items-center gap-2">
                  <Package className="w-3.5 h-3.5 text-violet-700 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Related Components */}
          {related.length > 0 && (
            <div className="space-y-2.5 pt-3 border-t border-slate-200">
              <div className="text-sm font-bold text-slate-900">Related Components</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {related.slice(0, 4).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => onSelectProduct?.(r)}
                    className="p-2.5 border border-slate-200 rounded-xl text-left hover:border-violet-400 transition cursor-pointer"
                  >
                    <div className="h-16 bg-slate-50 rounded-lg flex items-center justify-center p-1 mb-1.5 overflow-hidden">
                      <ComponentImage src={r.image_url} alt={r.name} iconClassName="w-6 h-6 text-slate-400" />
                    </div>
                    <div className="text-[11px] font-semibold text-slate-900 line-clamp-2">{r.name}</div>
                    <div className="text-[11px] font-bold text-violet-700 mt-0.5">{formatRs(r.sell_price, currency)}</div>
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
