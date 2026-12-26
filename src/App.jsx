import React, { useEffect, useMemo, useState } from 'react';
import {
  Search, ShoppingCart, Phone, Heart, ChevronDown, Menu, X, Cpu, Zap, ShieldCheck,
  Truck, FileText, Building2, Layers, Radio, Monitor, Cable, Gauge, Wrench, ArrowRight, ExternalLink
} from 'lucide-react';
import { fetchStoreData, formatRs } from './storeApi';
import CartDrawer from './components/CartDrawer';
import ProductModal from './components/ProductModal';

const HERO_SLIDES = [
  {
    badge: 'NEW ARRIVALS • LIVE STOCK',
    title: 'ESP32, STM32 & Microcontroller Modules',
    subtitle: 'Genuine Espressif, Microchip & STMicroelectronics modules ready for same-day dispatch with GST invoice.',
    cta: 'Shop Microcontrollers',
    category: 'Microcontrollers',
    gradient: 'from-[#1e242b] via-[#2b313a] to-[#11151a]'
  },
  {
    badge: 'SMD REELS & PASSIVES',
    title: 'Precision 0603 Resistors, Capacitors & Power ICs',
    subtitle: 'Yageo, Samsung & TI voltage regulators stocked in anti-static bins for prototyping and production runs.',
    cta: 'Browse Components',
    category: 'Resistors',
    gradient: 'from-[#2d1616] via-[#4a1c1c] to-[#1e1e24]'
  },
  {
    badge: 'B2B & ENGINEERING BOM',
    title: 'Bulk Component Orders & Custom BOM Quotes',
    subtitle: 'Instant GST billing synced with TechArtMedia CircuitDesk. Order online or request bulk pricing.',
    cta: 'Explore All Parts',
    category: 'ALL',
    gradient: 'from-[#142429] via-[#1c353d] to-[#12191d]'
  }
];

const FEATURED_CATEGORIES = [
  { name: 'Microcontrollers', icon: Cpu },
  { name: 'Resistors', icon: Layers },
  { name: 'Capacitors', icon: Zap },
  { name: 'Power & Regulators', icon: Gauge },
  { name: 'Sensors', icon: Radio },
  { name: 'Displays', icon: Monitor },
  { name: 'Connectors', icon: Cable },
  { name: 'Diodes & Transistors', icon: Wrench }
];

const BRAND_PILLS = [
  'Espressif', 'Microchip', 'STMicroelectronics', 'Texas Instruments',
  'Bosch', 'Yageo', 'Samsung', 'Diodes Inc', 'Waveshare', 'Nextion', 'DFRobot', 'Adafruit'
];

export default function App() {
  const [components, setComponents] = useState([]);
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [slideIdx, setSlideIdx] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [activeProduct, setActiveProduct] = useState(null);

  const cur = settings.currency_symbol || '₹';

  const load = async () => {
    setLoading(true);
    try {
      const data = await fetchStoreData();
      setComponents(data.components);
      setSettings(data.settings);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((s) => (s + 1) % HERO_SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const categories = useMemo(() => {
    const counts = new Map();
    for (const c of components) {
      counts.set(c.category, (counts.get(c.category) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [components]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return components.filter((c) => {
      if (selectedCategory !== 'ALL' && c.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.sku.toLowerCase().includes(q) ||
        (c.mpn || '').toLowerCase().includes(q) ||
        (c.manufacturer || '').toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
      );
    });
  }, [components, search, selectedCategory]);

  const addToCart = (comp, qty = 1) => {
    if (comp.stock_qty <= 0) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.id === comp.id);
      if (existing) {
        return prev.map((i) =>
          i.id === comp.id ? { ...i, qty: Math.min(comp.stock_qty, i.qty + qty) } : i
        );
      }
      return [...prev, { ...comp, qty: Math.min(comp.stock_qty, qty) }];
    });
  };

  const toggleWishlist = (id) => {
    setWishlist((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const cartStats = useMemo(() => {
    let count = 0;
    let total = 0;
    for (const i of cart) {
      count += i.qty;
      total += i.qty * Number(i.sell_price);
    }
    return { count, total };
  }, [cart]);

  const slide = HERO_SLIDES[slideIdx];

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f6f8] text-slate-900">
      {/* Top Utility Bar */}
      <div className="bg-white border-b border-slate-200 text-xs text-slate-600">
        <div className="max-w-[1280px] mx-auto px-4 py-1.5 flex flex-wrap items-center justify-between gap-2">
          <div>
            GST invoice with every order · Delivery across India · Powered by{' '}
            <span className="font-semibold text-slate-800">TechArtMedia CircuitDesk</span>
          </div>
          <div className="flex items-center gap-4">
            <a
              href="https://techartmedia-circuitdesk.vercel.app"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-[#d32f2f] hover:underline"
            >
              CircuitDesk ERP <ExternalLink className="w-3 h-3" />
            </a>
            <span className="text-slate-300">|</span>
            <span>Wishlist ({wishlist.length})</span>
            <button onClick={() => setCartOpen(true)} className="font-medium hover:text-[#d32f2f] cursor-pointer">
              Checkout
            </button>
          </div>
        </div>
      </div>

      {/* Sticky Main Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 shadow-2xs">
        <div className="max-w-[1280px] mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
          {/* Brand Logo */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-1.5 text-slate-700 border border-slate-300 rounded cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <button
              onClick={() => {
                setSelectedCategory('ALL');
                setSearch('');
              }}
              className="flex items-center gap-2.5 text-left cursor-pointer"
            >
              <img src="/techartmedia-logo.jpg" alt="TechArtMedia" className="h-11 w-auto object-contain rounded" />
              <div className="hidden sm:block">
                <div className="font-bold text-base leading-tight text-slate-900">TechArtMedia</div>
                <div className="text-[11px] font-medium text-[#d32f2f] uppercase tracking-wider">Electronics Store</div>
              </div>
            </button>
          </div>

          {/* Search Bar */}
          <div className="flex-1 max-w-xl min-w-[220px] flex">
            <div className="relative flex-1">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search part number, MPN, SKU or product name..."
                className="w-full pl-3.5 pr-3 py-2 text-sm border border-slate-300 rounded-l-md focus:outline-none focus:border-[#d32f2f]"
              />
            </div>
            <button
              onClick={() => {}}
              className="px-4 py-2 bg-[#30343b] hover:bg-slate-800 text-white text-sm font-medium rounded-r-md flex items-center gap-1.5 cursor-pointer"
            >
              <Search className="w-4 h-4" />
              <span className="hidden sm:inline">Search</span>
            </button>
          </div>

          {/* Support & Cart */}
          <div className="flex items-center gap-4">
            <div className="hidden lg:flex items-center gap-2 text-xs">
              <Phone className="w-4 h-4 text-[#d32f2f]" />
              <div>
                <div className="text-slate-500">Sales & Bulk Support</div>
                <div className="font-bold text-slate-900">{settings.company_phone || '+91 98765 43210'}</div>
              </div>
            </div>

            <button
              onClick={() => setCartOpen(true)}
              className="flex items-center gap-2.5 px-3.5 py-2 rounded-md border border-slate-300 hover:border-[#d32f2f] bg-white transition cursor-pointer"
            >
              <div className="relative">
                <ShoppingCart className="w-5 h-5 text-[#d32f2f]" />
                {cartStats.count > 0 && (
                  <span className="absolute -top-2 -right-2 bg-[#d32f2f] text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                    {cartStats.count}
                  </span>
                )}
              </div>
              <div className="text-left text-xs leading-tight">
                <div className="font-semibold text-slate-900">Cart: {cartStats.count} item(s)</div>
                <div className="text-slate-500">{formatRs(cartStats.total, cur)}</div>
              </div>
            </button>
          </div>
        </div>

        {/* Dark Navigation Bar */}
        <div className="bg-[#30343b] text-white text-sm">
          <div className="max-w-[1280px] mx-auto px-4 flex items-center gap-6 overflow-x-auto">
            <button
              onClick={() => setSelectedCategory('ALL')}
              className="bg-[#d32f2f] hover:bg-[#b71c1c] px-4 py-2.5 font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              All Categories <ChevronDown className="w-4 h-4" />
            </button>
            <button
              onClick={() => setSelectedCategory('ALL')}
              className="py-2.5 hover:text-rose-300 whitespace-nowrap font-medium cursor-pointer"
            >
              New Arrivals
            </button>
            <a href="#categories-grid" className="py-2.5 hover:text-rose-300 whitespace-nowrap font-medium">
              Shop by Category
            </a>
            <a
              href="https://techartmedia-circuitdesk.vercel.app"
              target="_blank"
              rel="noreferrer"
              className="py-2.5 hover:text-rose-300 whitespace-nowrap font-medium"
            >
              Bulk / BOM Orders
            </a>
            <a href="#footer-contact" className="py-2.5 hover:text-rose-300 whitespace-nowrap font-medium">
              Contact Us
            </a>
          </div>
        </div>
      </header>

      {/* Main 2-Column Content */}
      <div className="max-w-[1280px] w-full mx-auto px-4 py-6 flex-1 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left Category Sidebar */}
        <aside className={`${mobileMenuOpen ? 'block' : 'hidden'} md:block md:col-span-3 bg-white rounded-lg border border-[#e2e5ea] overflow-hidden`}>
          <div className="px-4 py-3 bg-slate-50 border-b border-[#e2e5ea] font-bold text-sm text-slate-800">
            Product Categories
          </div>
          <ul className="divide-y divide-slate-100 text-sm">
            <li>
              <button
                onClick={() => {
                  setSelectedCategory('ALL');
                  setMobileMenuOpen(false);
                }}
                className={`w-full px-4 py-2.5 flex items-center justify-between text-left hover:bg-slate-50 cursor-pointer ${
                  selectedCategory === 'ALL' ? 'font-bold text-[#d32f2f] bg-rose-50/50' : 'text-slate-700'
                }`}
              >
                <span>All Electronic Components</span>
                <span className="text-xs text-slate-400">{components.length}</span>
              </button>
            </li>
            {categories.map(([cat, count]) => (
              <li key={cat}>
                <button
                  onClick={() => {
                    setSelectedCategory(cat);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full px-4 py-2.5 flex items-center justify-between text-left hover:bg-slate-50 cursor-pointer ${
                    selectedCategory === cat ? 'font-bold text-[#d32f2f] bg-rose-50/50' : 'text-slate-700'
                  }`}
                >
                  <span>{cat}</span>
                  <span className="text-xs text-slate-400">{count}</span>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        {/* Right Main Column */}
        <main className="md:col-span-9 space-y-6">
          {/* Hero Carousel */}
          <div className={`rounded-xl bg-gradient-to-r ${slide.gradient} text-white p-6 sm:p-10 relative overflow-hidden shadow-sm`}>
            <div className="max-w-xl space-y-3 relative z-10">
              <span className="inline-block px-2.5 py-1 text-[11px] font-bold tracking-wider uppercase bg-[#d32f2f] rounded">
                {slide.badge}
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold leading-tight">{slide.title}</h1>
              <p className="text-sm text-slate-200">{slide.subtitle}</p>
              <div className="pt-2">
                <button
                  onClick={() => setSelectedCategory(slide.category)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#d32f2f] hover:bg-[#b71c1c] text-white text-sm font-semibold rounded-md cursor-pointer"
                >
                  {slide.cta} <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex gap-2 mt-6">
              {HERO_SLIDES.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setSlideIdx(i)}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    slideIdx === i ? 'w-7 bg-[#d32f2f]' : 'w-2 bg-white/40'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* 4-Tile Trust Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { icon: FileText, title: 'GST Invoice', sub: 'With every order' },
              { icon: Truck, title: 'Delivery Across India', sub: 'Usually 2–5 days' },
              { icon: Building2, title: 'Bulk Orders', sub: 'Quotes for companies' },
              { icon: ShieldCheck, title: 'Live Stock Sync', sub: 'Verified inventory' }
            ].map((t) => {
              const Icon = t.icon;
              return (
                <div key={t.title} className="bg-white p-3.5 rounded-lg border border-[#e2e5ea] flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-rose-50 text-[#d32f2f]">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">{t.title}</div>
                    <div className="text-[11px] text-slate-500">{t.sub}</div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Shop by Category Grid */}
          <section id="categories-grid" className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900">Shop by Category</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {FEATURED_CATEGORIES.map((fc) => {
                const Icon = fc.icon;
                const active = selectedCategory === fc.name;
                return (
                  <button
                    key={fc.name}
                    onClick={() => setSelectedCategory(active ? 'ALL' : fc.name)}
                    className={`p-3.5 rounded-lg border text-center flex flex-col items-center gap-2 transition cursor-pointer ${
                      active
                        ? 'bg-rose-50 border-[#d32f2f] text-[#d32f2f]'
                        : 'bg-white border-[#e2e5ea] hover:border-slate-400 text-slate-800'
                    }`}
                  >
                    <Icon className="w-6 h-6 text-[#d32f2f]" />
                    <span className="text-xs font-semibold">{fc.name}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Product Grid */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                {selectedCategory === 'ALL' ? 'New Arrivals & All Components' : selectedCategory}
                <span className="text-sm font-normal text-slate-500 ml-2">({filteredProducts.length})</span>
              </h2>
              {selectedCategory !== 'ALL' && (
                <button
                  onClick={() => setSelectedCategory('ALL')}
                  className="text-xs font-semibold text-[#d32f2f] hover:underline cursor-pointer"
                >
                  See all components →
                </button>
              )}
            </div>

            {loading ? (
              <div className="bg-white p-10 rounded-lg border border-[#e2e5ea] text-center text-sm text-slate-500">
                Loading live inventory from TechArtMedia CircuitDesk...
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="bg-white p-10 rounded-lg border border-[#e2e5ea] text-center text-sm text-slate-500">
                No components matched your search.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {filteredProducts.map((p) => {
                  const inclGst = Number(p.sell_price) * (1 + Number(p.tax_rate) / 100);
                  const isOut = p.stock_qty <= 0;
                  const isLow = p.stock_qty > 0 && p.stock_qty <= p.min_stock;
                  const wished = wishlist.includes(p.id);

                  return (
                    <div
                      key={p.id}
                      className="bg-white rounded-lg border border-[#e2e5ea] p-3.5 flex flex-col justify-between hover:shadow-md transition"
                    >
                      <div>
                        <div
                          onClick={() => setActiveProduct(p)}
                          className="aspect-square rounded-md bg-slate-50 border border-slate-100 flex flex-col items-center justify-center p-3 mb-3 cursor-pointer hover:bg-slate-100/70 relative"
                        >
                          <Cpu className="w-12 h-12 text-slate-400" />
                          <span className="mt-2 px-2 py-0.5 text-[10px] font-mono bg-white border border-slate-200 rounded text-slate-600">
                            {p.package_type || p.category}
                          </span>
                        </div>

                        <button
                          onClick={() => setActiveProduct(p)}
                          className="text-left text-sm font-semibold text-slate-900 hover:text-[#d32f2f] line-clamp-2 leading-snug cursor-pointer"
                        >
                          {p.name}
                        </button>
                        {p.mpn && (
                          <div className="text-[11px] font-mono text-slate-500 mt-1 truncate">{p.mpn}</div>
                        )}
                      </div>

                      <div className="mt-3 space-y-2.5">
                        <div>
                          <div className="text-base font-bold text-[#d32f2f]">
                            {formatRs(p.sell_price, cur)}{' '}
                            <span className="text-[11px] font-normal text-slate-600">+ GST</span>
                          </div>
                          <div className="text-[11px] text-slate-500">{formatRs(inclGst, cur)} incl. GST</div>
                        </div>

                        <div className="flex items-center gap-1.5 text-xs">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              isOut ? 'bg-slate-400' : isLow ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}
                          />
                          <span className={isOut ? 'text-slate-500' : isLow ? 'text-amber-700 font-medium' : 'text-emerald-700 font-medium'}>
                            {isOut ? 'Out of stock' : isLow ? `Only ${p.stock_qty} left` : `In stock (${p.stock_qty})`}
                          </span>
                        </div>

                        <div className="flex gap-1.5 pt-1">
                          {isOut ? (
                            <button
                              onClick={() => setActiveProduct(p)}
                              className="flex-1 py-1.5 text-xs font-medium border border-slate-300 text-slate-700 rounded hover:bg-slate-50 cursor-pointer"
                            >
                              View details
                            </button>
                          ) : (
                            <button
                              onClick={() => addToCart(p, 1)}
                              className="flex-1 py-1.5 text-xs font-semibold border border-[#d32f2f] text-[#d32f2f] hover:bg-[#d32f2f] hover:text-white rounded transition cursor-pointer"
                            >
                              Add to Cart
                            </button>
                          )}
                          <button
                            onClick={() => toggleWishlist(p.id)}
                            title="Add to Wishlist"
                            className={`p-1.5 border rounded cursor-pointer ${
                              wished
                                ? 'border-[#d32f2f] bg-rose-50 text-[#d32f2f]'
                                : 'border-slate-300 text-slate-500 hover:text-[#d32f2f]'
                            }`}
                          >
                            <Heart className={`w-4 h-4 ${wished ? 'fill-current' : ''}`} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Informational Brand Section */}
          <section className="bg-white rounded-lg border border-[#e2e5ea] p-5 space-y-2 text-xs text-slate-600 leading-relaxed">
            <h3 className="text-sm font-bold text-slate-900">
              Online Store for Electronic Components — TechArtMedia Electronics
            </h3>
            <p>
              TechArtMedia Electronics supplies genuine microcontrollers, SMD passive components, sensors, power modules,
              displays, and connectors for engineers, makers, students, and OEM manufacturers across India. Every order is
              synced live with our warehouse inventory and includes a compliant GST tax invoice.
            </p>
          </section>
        </main>
      </div>

      {/* Dark Footer */}
      <footer id="footer-contact" className="bg-[#30343b] text-slate-300 mt-10">
        <div className="max-w-[1280px] mx-auto px-4 py-10 space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 text-xs">
            <div className="space-y-2">
              <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-3">Information</h4>
              <ul className="space-y-1.5">
                <li>About TechArtMedia Electronics</li>
                <li>GST Billing & Tax Invoices</li>
                <li>Shipping & Delivery Policy</li>
                <li>Terms & Conditions</li>
              </ul>
            </div>
            <div className="space-y-2">
              <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-3">Explore & Support</h4>
              <ul className="space-y-1.5">
                <li>New Arrivals</li>
                <li>Electronic Components & ICs</li>
                <li>Bulk BOM Enquiries</li>
                <li>
                  <a
                    href="https://techartmedia-circuitdesk.vercel.app"
                    target="_blank"
                    rel="noreferrer"
                    className="text-rose-300 hover:underline"
                  >
                    Open TechArtMedia CircuitDesk ERP ↗
                  </a>
                </li>
              </ul>
            </div>
            <div className="space-y-2">
              <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-3">Get in Touch</h4>
              <p className="font-semibold text-white">{settings.company_name || 'TechArtMedia Electronics'}</p>
              <p>{settings.company_address || 'Shop 14, Tech Hub Market, Station Road'}</p>
              <p>Phone: {settings.company_phone || '+91 98765 43210'}</p>
              {settings.company_gstin && <p>GSTIN: {settings.company_gstin}</p>}
              <p className="text-slate-400 pt-1">Payments: UPI, Cards, Net Banking, NEFT/RTGS/IMPS</p>
            </div>
          </div>

          <div className="border-t border-slate-700 pt-6">
            <div className="text-xs font-bold text-white uppercase tracking-wider mb-3">Manufacturers & Brands</div>
            <div className="flex flex-wrap gap-2">
              {BRAND_PILLS.map((b) => (
                <span key={b} className="px-2.5 py-1 text-[11px] bg-slate-800 border border-slate-700 rounded text-slate-300">
                  {b}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Crimson Copyright Bar */}
        <div className="bg-[#d32f2f] text-white text-xs py-3 text-center font-medium">
          Copyright © {new Date().getFullYear()} TechArtMedia Electronics, INDIA. All Rights Reserved.
        </div>
      </footer>

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        currency={cur}
        onUpdateQty={(id, qty) => {
          if (qty <= 0) {
            setCart((prev) => prev.filter((i) => i.id !== id));
          } else {
            setCart((prev) =>
              prev.map((i) => (i.id === id ? { ...i, qty: Math.min(i.stock_qty, qty) } : i))
            );
          }
        }}
        onRemove={(id) => setCart((prev) => prev.filter((i) => i.id !== id))}
        onClear={() => setCart([])}
        onOrderSuccess={load}
      />

      <ProductModal
        product={activeProduct}
        currency={cur}
        onClose={() => setActiveProduct(null)}
        onAddToCart={addToCart}
      />
    </div>
  );
}
