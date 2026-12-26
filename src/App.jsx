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
    badge: 'NEW ARRIVALS • LIVE WAREHOUSE STOCK',
    title: 'ESP32, STM32 & Embedded Controllers',
    subtitle: 'Genuine Espressif, Microchip & STMicroelectronics modules ready for same-day dispatch with compliant GST billing.',
    cta: 'Shop Microcontrollers',
    category: 'Microcontrollers',
    gradient: 'from-slate-950 via-[#0a2a4a] to-[#064e3b]'
  },
  {
    badge: 'SMD REELS & POWER ICS',
    title: 'Precision 0603 Passives & Buck Regulators',
    subtitle: 'Yageo, Samsung & TI components organized in anti-static racks for rapid prototyping and production.',
    cta: 'Browse Components',
    category: 'Resistors',
    gradient: 'from-[#0f172a] via-[#1e293b] to-[#7c2d12]'
  },
  {
    badge: 'B2B & ENGINEERING BOM',
    title: 'Bulk Component Orders & Custom Kit Quotes',
    subtitle: 'Real-time inventory synced directly with TechArtMedia CircuitDesk. Order online or request custom BOM pricing.',
    cta: 'Explore All Parts',
    category: 'ALL',
    gradient: 'from-[#022c22] via-[#0f172a] to-[#0c4a6e]'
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
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Utility Bar */}
      <div className="bg-slate-950 text-slate-300 text-xs">
        <div className="max-w-[1280px] mx-auto px-4 py-1.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span>
              GST Invoice with every order · Pan-India Dispatch · Synced with{' '}
              <span className="font-semibold text-white">TechArtMedia CircuitDesk</span>
            </span>
          </div>
          <div className="flex items-center gap-4">
            <a
              href="https://techartmedia-circuitdesk.vercel.app"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-sky-400 hover:text-sky-300"
            >
              CircuitDesk ERP <ExternalLink className="w-3 h-3" />
            </a>
            <span className="text-slate-700">|</span>
            <span>Wishlist ({wishlist.length})</span>
            <button onClick={() => setCartOpen(true)} className="font-medium text-amber-400 hover:text-amber-300 cursor-pointer">
              Checkout
            </button>
          </div>
        </div>
      </div>

      {/* Sticky Main Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-2xs">
        <div className="max-w-[1280px] mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
          {/* Brand Logo */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-1.5 text-slate-700 border border-slate-300 rounded-lg cursor-pointer"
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
              <img src="/techartmedia-logo.jpg" alt="TechArtMedia" className="h-11 w-auto object-contain rounded-md" />
              <div className="hidden sm:block">
                <div className="font-bold text-base leading-tight text-slate-900">TechArtMedia</div>
                <div className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider">Hardware & Components</div>
              </div>
            </button>
          </div>

          {/* Search Bar */}
          <div className="flex-1 max-w-xl min-w-[220px] flex">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search part number, MPN, SKU or component..."
              className="flex-1 pl-4 pr-3 py-2 text-sm border border-slate-300 rounded-l-xl focus:outline-none focus:border-sky-600 bg-slate-50 focus:bg-white"
            />
            <button
              onClick={() => {}}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-r-xl flex items-center gap-1.5 cursor-pointer"
            >
              <Search className="w-4 h-4 text-sky-400" />
              <span className="hidden sm:inline">Search</span>
            </button>
          </div>

          {/* Support & Cart */}
          <div className="flex items-center gap-4">
            <div className="hidden lg:flex items-center gap-2 text-xs">
              <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700">
                <Phone className="w-4 h-4" />
              </div>
              <div>
                <div className="text-slate-500">Sales & Bulk Support</div>
                <div className="font-bold text-slate-900">{settings.company_phone || '+91 98765 43210'}</div>
              </div>
            </div>

            <button
              onClick={() => setCartOpen(true)}
              className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl border border-slate-300 hover:border-sky-500 bg-white transition cursor-pointer shadow-2xs"
            >
              <div className="relative">
                <ShoppingCart className="w-5 h-5 text-sky-600" />
                {cartStats.count > 0 && (
                  <span className="absolute -top-2 -right-2 bg-amber-500 text-slate-950 text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                    {cartStats.count}
                  </span>
                )}
              </div>
              <div className="text-left text-xs leading-tight">
                <div className="font-semibold text-slate-900">Cart ({cartStats.count})</div>
                <div className="text-emerald-700 font-semibold">{formatRs(cartStats.total, cur)}</div>
              </div>
            </button>
          </div>
        </div>

        {/* Navigation Bar */}
        <div className="bg-slate-900 text-white text-sm border-t border-slate-800">
          <div className="max-w-[1280px] mx-auto px-4 flex items-center gap-6 overflow-x-auto">
            <button
              onClick={() => setSelectedCategory('ALL')}
              className="bg-gradient-to-r from-emerald-600 to-sky-600 hover:from-emerald-500 hover:to-sky-500 px-4 py-2.5 font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              All Categories <ChevronDown className="w-4 h-4" />
            </button>
            <button
              onClick={() => setSelectedCategory('ALL')}
              className="py-2.5 hover:text-sky-300 whitespace-nowrap font-medium cursor-pointer"
            >
              New Arrivals
            </button>
            <a href="#categories-grid" className="py-2.5 hover:text-sky-300 whitespace-nowrap font-medium">
              Shop by Category
            </a>
            <a
              href="https://techartmedia-circuitdesk.vercel.app"
              target="_blank"
              rel="noreferrer"
              className="py-2.5 hover:text-amber-300 whitespace-nowrap font-medium"
            >
              Bulk / BOM Estimator
            </a>
            <a href="#footer-contact" className="py-2.5 hover:text-sky-300 whitespace-nowrap font-medium">
              Contact Us
            </a>
          </div>
        </div>
      </header>

      {/* Main 2-Column Content */}
      <div className="max-w-[1280px] w-full mx-auto px-4 py-6 flex-1 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left Category Sidebar */}
        <aside className={`${mobileMenuOpen ? 'block' : 'hidden'} md:block md:col-span-3 bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs`}>
          <div className="px-4 py-3 bg-slate-900 text-white font-semibold text-sm flex items-center justify-between">
            <span>Component Categories</span>
            <span className="text-[11px] text-slate-400">{components.length} SKUs</span>
          </div>
          <ul className="divide-y divide-slate-100 text-sm">
            <li>
              <button
                onClick={() => {
                  setSelectedCategory('ALL');
                  setMobileMenuOpen(false);
                }}
                className={`w-full px-4 py-2.5 flex items-center justify-between text-left hover:bg-slate-50 cursor-pointer ${
                  selectedCategory === 'ALL' ? 'font-bold text-sky-700 bg-sky-50/70 border-l-4 border-sky-600' : 'text-slate-700'
                }`}
              >
                <span>All Components</span>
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
                    selectedCategory === cat ? 'font-bold text-sky-700 bg-sky-50/70 border-l-4 border-sky-600' : 'text-slate-700'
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
          <div className={`rounded-2xl bg-gradient-to-r ${slide.gradient} text-white p-6 sm:p-10 relative overflow-hidden shadow-md`}>
            <div className="max-w-xl space-y-3 relative z-10">
              <span className="inline-block px-3 py-1 text-[11px] font-bold tracking-wider uppercase bg-amber-500 text-slate-950 rounded-full">
                {slide.badge}
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold leading-tight">{slide.title}</h1>
              <p className="text-sm text-slate-200">{slide.subtitle}</p>
              <div className="pt-2">
                <button
                  onClick={() => setSelectedCategory(slide.category)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 text-sm font-bold rounded-xl cursor-pointer transition"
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
                    slideIdx === i ? 'w-8 bg-amber-400' : 'w-2 bg-white/30'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* 4-Tile Trust Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { icon: FileText, title: 'GST Invoice', sub: 'Compliant tax billing', color: 'text-sky-600 bg-sky-50' },
              { icon: Truck, title: 'Fast Dispatch', sub: 'Pan-India delivery', color: 'text-emerald-600 bg-emerald-50' },
              { icon: Building2, title: 'B2B & Bulk', sub: 'Custom BOM quotes', color: 'text-amber-600 bg-amber-50' },
              { icon: ShieldCheck, title: 'Live Stock Sync', sub: 'Real-time warehouse', color: 'text-indigo-600 bg-indigo-50' }
            ].map((t) => {
              const Icon = t.icon;
              return (
                <div key={t.title} className="bg-white p-3.5 rounded-xl border border-slate-200 flex items-center gap-3 shadow-2xs">
                  <div className={`p-2.5 rounded-xl ${t.color}`}>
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
                    className={`p-3.5 rounded-xl border text-center flex flex-col items-center gap-2 transition cursor-pointer ${
                      active
                        ? 'bg-sky-50 border-sky-500 text-sky-800 shadow-xs'
                        : 'bg-white border-slate-200 hover:border-sky-300 text-slate-800'
                    }`}
                  >
                    <div className={`p-2 rounded-lg ${active ? 'bg-sky-100 text-sky-700' : 'bg-slate-100 text-emerald-700'}`}>
                      <Icon className="w-5 h-5" />
                    </div>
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
                {selectedCategory === 'ALL' ? 'Featured & New Components' : selectedCategory}
                <span className="text-sm font-normal text-slate-500 ml-2">({filteredProducts.length})</span>
              </h2>
              {selectedCategory !== 'ALL' && (
                <button
                  onClick={() => setSelectedCategory('ALL')}
                  className="text-xs font-semibold text-sky-700 hover:underline cursor-pointer"
                >
                  View all components →
                </button>
              )}
            </div>

            {loading ? (
              <div className="bg-white p-10 rounded-xl border border-slate-200 text-center text-sm text-slate-500">
                Loading live inventory from TechArtMedia CircuitDesk...
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="bg-white p-10 rounded-xl border border-slate-200 text-center text-sm text-slate-500">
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
                      className="bg-white rounded-xl border border-slate-200 p-3.5 flex flex-col justify-between hover:shadow-md hover:border-sky-300 transition"
                    >
                      <div>
                        <div
                          onClick={() => setActiveProduct(p)}
                          className="aspect-square rounded-lg bg-gradient-to-br from-slate-50 to-slate-100 border border-slate-100 flex flex-col items-center justify-center p-3 mb-3 cursor-pointer hover:from-sky-50/50 hover:to-emerald-50/50 transition"
                        >
                          <Cpu className="w-11 h-11 text-slate-500" />
                          <span className="mt-2 px-2 py-0.5 text-[10px] font-mono bg-white border border-slate-200 rounded-md text-slate-600">
                            {p.package_type || p.category}
                          </span>
                        </div>

                        <button
                          onClick={() => setActiveProduct(p)}
                          className="text-left text-sm font-semibold text-slate-900 hover:text-sky-700 line-clamp-2 leading-snug cursor-pointer"
                        >
                          {p.name}
                        </button>
                        {p.mpn && (
                          <div className="text-[11px] font-mono text-slate-500 mt-1 truncate">{p.mpn}</div>
                        )}
                      </div>

                      <div className="mt-3 space-y-2.5">
                        <div>
                          <div className="text-base font-bold text-slate-900">
                            {formatRs(p.sell_price, cur)}{' '}
                            <span className="text-[11px] font-normal text-slate-500">+ GST</span>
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
                              className="flex-1 py-1.5 text-xs font-medium border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 cursor-pointer"
                            >
                              View details
                            </button>
                          ) : (
                            <button
                              onClick={() => addToCart(p, 1)}
                              className="flex-1 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition cursor-pointer"
                            >
                              Add to Cart
                            </button>
                          )}
                          <button
                            onClick={() => toggleWishlist(p.id)}
                            title="Add to Wishlist"
                            className={`p-1.5 border rounded-lg cursor-pointer ${
                              wished
                                ? 'border-amber-400 bg-amber-50 text-amber-600'
                                : 'border-slate-200 text-slate-400 hover:text-amber-500'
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
          <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-2 text-xs text-slate-600 leading-relaxed">
            <h3 className="text-sm font-bold text-slate-900">
              TechArtMedia Hardware & Electronics Division
            </h3>
            <p>
              Built for makers, embedded engineers, and OEM manufacturers across India. Every component in this catalog is
              synced in real time with our warehouse inventory in TechArtMedia CircuitDesk and ships with a compliant GST tax invoice.
            </p>
          </section>
        </main>
      </div>

      {/* Dark Footer */}
      <footer id="footer-contact" className="bg-slate-950 text-slate-300 mt-10 border-t border-slate-800">
        <div className="max-w-[1280px] mx-auto px-4 py-10 space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 text-xs">
            <div className="space-y-2">
              <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-3">Information</h4>
              <ul className="space-y-1.5">
                <li>About TechArtMedia</li>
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
                    className="text-sky-400 hover:underline"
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

          <div className="border-t border-slate-800 pt-6">
            <div className="text-xs font-bold text-white uppercase tracking-wider mb-3">Manufacturers & Brands</div>
            <div className="flex flex-wrap gap-2">
              {BRAND_PILLS.map((b) => (
                <span key={b} className="px-2.5 py-1 text-[11px] bg-slate-900 border border-slate-800 rounded-md text-slate-300">
                  {b}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Brand Gradient Copyright Bar */}
        <div className="bg-gradient-to-r from-emerald-700 via-sky-700 to-slate-900 text-white text-xs py-3 text-center font-medium">
          Copyright © {new Date().getFullYear()} TechArtMedia — Design | Digital | Development. All Rights Reserved.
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
