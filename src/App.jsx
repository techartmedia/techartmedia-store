import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Search, ShoppingCart, Phone, Heart, ChevronDown, Menu, X, ShieldCheck,
  Truck, FileText, Building2, User, LayoutGrid, List, SlidersHorizontal, BookOpen
} from 'lucide-react';
import { supabase } from './supabase';
import { fetchProjects, fetchStoreData, formatRs } from './storeApi';
import { ALL_CATEGORIES, FEATURED_TILES, INFO_PAGES, RESOURCE_PAGES } from './data/catalogMeta';
import CartDrawer from './components/CartDrawer';
import CheckoutModal from './components/CheckoutModal';
import AccountModal from './components/AccountModal';
import AdminPanel from './components/AdminPanel';
import ProductModal from './components/ProductModal';
import ComponentImage from './components/ComponentImage';
import InfoModal from './components/InfoModal';
import ProjectsModal from './components/ProjectsModal';
import ContactModal from './components/ContactModal';
import ToastContainer from './components/ToastContainer';

export default function App() {
  const [components, setComponents] = useState([]);
  const [projects, setProjects] = useState([]);
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedSub, setSelectedSub] = useState('ALL');
  const [sortBy, setSortBy] = useState('default');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [viewMode, setViewMode] = useState('grid');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [resourcesOpen, setResourcesOpen] = useState(false);
  const [myAccOpen, setMyAccOpen] = useState(false);

  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('techartmedia_cart') || '[]');
    } catch {
      return [];
    }
  });
  const [wishlist, setWishlist] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [accountInitialMode, setAccountInitialMode] = useState('login');
  const [projectsOpen, setProjectsOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [activeInfoPage, setActiveInfoPage] = useState(null);
  const [isAdminRoute, setIsAdminRoute] = useState(() =>
    typeof window !== 'undefined' && (window.location.pathname.startsWith('/admin') || window.location.hash === '#admin')
  );
  const [activeProduct, setActiveProduct] = useState(null);
  const [user, setUser] = useState(null);
  const [toasts, setToasts] = useState([]);

  const cur = settings.currency_symbol || '₹';

  const notify = useCallback((toast) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, ...toast }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [data, projData] = await Promise.all([fetchStoreData(), fetchProjects(true)]);
      setComponents(data.components);
      setSettings(data.settings);
      setProjects(projData);
    } catch (err) {
      if (!silent) notify({ type: 'error', title: 'Store Load Error', message: err.message });
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    load();
    supabase.auth.getUser().then(({ data }) => setUser(data?.user || null));
    const { data: sub } = supabase.auth.onAuthStateChange((_ev, session) => {
      setUser(session?.user || null);
    });

    const channel = supabase
      .channel('storefront-live-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'components' }, () => load(true))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'projects' }, () => load(true))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'settings' }, () => load(true))
      .subscribe();

    return () => {
      sub?.subscription?.unsubscribe();
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('techartmedia_cart', JSON.stringify(cart));
    } catch {}
  }, [cart]);

  const visibleComponents = useMemo(
    () => components.filter((c) => c.is_active !== false),
    [components]
  );

  const categoryCounts = useMemo(() => {
    const counts = new Map();
    for (const c of visibleComponents) {
      counts.set(c.category, (counts.get(c.category) || 0) + 1);
    }
    return counts;
  }, [visibleComponents]);

  const sidebarCategories = useMemo(() => {
    const metaByName = new Map(ALL_CATEGORIES.map((c) => [c.name, c.subs]));
    return Array.from(categoryCounts.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([name, count]) => ({ name, count, subs: metaByName.get(name) || [] }));
  }, [categoryCounts]);

  const newArrivals = useMemo(() => visibleComponents.slice(0, 8), [visibleComponents]);
  const isFiltering = search.trim() !== '' || selectedCategory !== 'ALL' || selectedSub !== 'ALL' || inStockOnly;

  const activeCategoryMeta = useMemo(
    () => ALL_CATEGORIES.find((cat) => cat.name === selectedCategory) || null,
    [selectedCategory]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const tileMatch = FEATURED_TILES.find((t) => t.name === selectedCategory)?.match;

    const list = visibleComponents.filter((c) => {
      if (inStockOnly && Number(c.stock_qty) <= 0) return false;
      if (selectedCategory !== 'ALL') {
        if (tileMatch) {
          if (!tileMatch.includes(c.category)) return false;
        } else if (c.category !== selectedCategory) {
          return false;
        }
      }
      if (selectedSub !== 'ALL') {
        const pkg = (c.package_type || '').toLowerCase();
        const nm = (c.name || '').toLowerCase();
        const subLower = selectedSub.toLowerCase();
        if (!pkg.includes(subLower) && !nm.includes(subLower.split(' ')[0])) return false;
      }
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.sku.toLowerCase().includes(q) ||
        (c.mpn || '').toLowerCase().includes(q) ||
        (c.manufacturer || '').toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
      );
    });

    const sorted = [...list];
    if (sortBy === 'name-asc') sorted.sort((a, b) => a.name.localeCompare(b.name));
    else if (sortBy === 'name-desc') sorted.sort((a, b) => b.name.localeCompare(a.name));
    else if (sortBy === 'price-asc') sorted.sort((a, b) => Number(a.sell_price) - Number(b.sell_price));
    else if (sortBy === 'price-desc') sorted.sort((a, b) => Number(b.sell_price) - Number(a.sell_price));
    else if (sortBy === 'stock') sorted.sort((a, b) => Number(b.stock_qty) - Number(a.stock_qty));
    return sorted;
  }, [visibleComponents, search, selectedCategory, selectedSub, sortBy, inStockOnly]);

  const addToCart = (comp, qty = 1) => {
    if (comp.stock_qty <= 0) {
      return notify({ type: 'warning', title: 'Out of Stock', message: `${comp.name} is currently out of stock.` });
    }
    setCart((prev) => {
      const existing = prev.find((i) => i.id === comp.id);
      if (existing) {
        return prev.map((i) =>
          i.id === comp.id ? { ...i, qty: Math.min(comp.stock_qty, i.qty + qty) } : i
        );
      }
      return [...prev, { ...comp, qty: Math.min(comp.stock_qty, qty) }];
    });
    notify({
      type: 'success',
      title: 'Added to Cart',
      message: `${comp.name} × ${qty}`,
      actionLabel: 'View Cart →',
      onAction: () => setCartOpen(true)
    });
  };

  const toggleWishlist = (comp) => {
    const id = comp.id;
    const exists = wishlist.includes(id);
    setWishlist((prev) => (exists ? prev.filter((x) => x !== id) : [...prev, id]));
    notify({
      type: 'info',
      title: exists ? 'Removed from Wish List' : 'Saved to Wish List',
      message: comp.name
    });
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

  if (isAdminRoute) {
    return (
      <>
        <AdminPanel
          open={true}
          standalone={true}
          onClose={() => {
            window.history.pushState({}, '', '/');
            setIsAdminRoute(false);
            load();
          }}
          components={components}
          onRefreshStore={load}
          onNotify={notify}
          currency={cur}
          settings={settings}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Utility Bar */}
      <div className="bg-slate-950 text-slate-300 text-xs relative z-40">
        <div className="max-w-[1280px] mx-auto px-4 py-1.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span>TechArtMedia Electronics · Verified Components</span>
          </div>
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="relative">
              <button
                onClick={() => setMyAccOpen((o) => !o)}
                className="inline-flex items-center gap-1 text-slate-200 hover:text-sky-300 cursor-pointer font-medium"
              >
                <User className="w-3.5 h-3.5 text-sky-400" />
                <span>{user ? (user.user_metadata?.full_name || 'My Account') : 'My Account'}</span>
                <ChevronDown className="w-3 h-3" />
              </button>
              {myAccOpen && (
                <div className="absolute right-0 top-full mt-1.5 bg-white text-slate-800 border border-slate-200 rounded-xl shadow-xl py-1.5 w-44 z-50 text-xs">
                  {!user ? (
                    <>
                      <button
                        onClick={() => { setAccountInitialMode('register'); setAccountOpen(true); setMyAccOpen(false); }}
                        className="w-full px-3.5 py-2 text-left hover:bg-slate-50 font-medium cursor-pointer"
                      >
                        Register
                      </button>
                      <button
                        onClick={() => { setAccountInitialMode('login'); setAccountOpen(true); setMyAccOpen(false); }}
                        className="w-full px-3.5 py-2 text-left hover:bg-slate-50 font-medium cursor-pointer"
                      >
                        Login
                      </button>
                      <div className="border-t border-slate-100 my-1" />
                      <button
                        onClick={() => { setAccountInitialMode('admin'); setAccountOpen(true); setMyAccOpen(false); }}
                        className="w-full px-3.5 py-2 text-left hover:bg-slate-50 font-semibold text-amber-700 cursor-pointer"
                      >
                        Admin Login
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => { setAccountOpen(true); setMyAccOpen(false); }}
                        className="w-full px-3.5 py-2 text-left hover:bg-slate-50 font-medium cursor-pointer"
                      >
                        My Order History
                      </button>
                      <button
                        onClick={async () => { await supabase.auth.signOut(); setUser(null); setMyAccOpen(false); }}
                        className="w-full px-3.5 py-2 text-left hover:bg-rose-50 text-rose-600 font-medium cursor-pointer"
                      >
                        Logout
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
            <span className="text-slate-700 hidden sm:inline">|</span>
            <span className="hidden sm:inline">Wish List ({wishlist.length})</span>
            <button
              onClick={() => {
                if (!user) {
                  notify({ type: 'warning', title: 'Login Required', message: 'Please login or register before placing an order.' });
                  setAccountInitialMode('login');
                  setAccountOpen(true);
                  return;
                }
                cart.length > 0 ? setCheckoutOpen(true) : setCartOpen(true);
              }}
              className="font-medium text-amber-400 hover:text-amber-300 cursor-pointer"
            >
              Checkout
            </button>
          </div>
        </div>
      </div>

      {/* Sticky Main Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-2xs">
        <div className="max-w-[1280px] mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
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
                setSelectedSub('ALL');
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
                <div className="font-bold text-slate-900">{settings.company_phone || '+91 80870 84597'}</div>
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
        <div className="bg-slate-900 text-white text-sm border-t border-slate-800 relative">
          <div className="max-w-[1280px] mx-auto px-4 flex items-center gap-5 overflow-x-auto">
            <button
              onClick={() => {
                setSelectedCategory('ALL');
                setSelectedSub('ALL');
              }}
              className="bg-gradient-to-r from-emerald-600 to-sky-600 hover:from-emerald-500 hover:to-sky-500 px-4 py-2.5 font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              All Categories <ChevronDown className="w-4 h-4" />
            </button>
            <a href="#categories-grid" className="py-2.5 hover:text-sky-300 whitespace-nowrap font-medium">
              Shop by Category
            </a>
            <a href="#new-arrivals" className="py-2.5 hover:text-sky-300 whitespace-nowrap font-medium">
              New Arrivals
            </a>

            <div className="relative">
              <button
                type="button"
                onClick={() => setResourcesOpen((o) => !o)}
                className="py-2.5 hover:text-sky-300 whitespace-nowrap font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                Resources <ChevronDown className="w-3.5 h-3.5" />
              </button>
              {resourcesOpen && (
                <div className="absolute left-0 top-full bg-white text-slate-800 border border-slate-200 rounded-xl shadow-xl py-1.5 w-44 z-40 text-xs">
                  <button
                    onClick={() => {
                      setProjectsOpen(true);
                      setResourcesOpen(false);
                    }}
                    className="w-full px-3.5 py-2 text-left hover:bg-slate-50 font-semibold text-sky-700 cursor-pointer"
                  >
                    Projects (Project List)
                  </button>
                  {[
                    ['tutorials', 'Tutorials'],
                    ['codelibrary', 'Code Library'],
                    ['blog', 'Engineering Blog']
                  ].map(([key, label]) => (
                    <button
                      key={key}
                      onClick={() => {
                        setActiveInfoPage(RESOURCE_PAGES[key]);
                        setResourcesOpen(false);
                      }}
                      className="w-full px-3.5 py-2 text-left hover:bg-slate-50 font-medium cursor-pointer"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setActiveInfoPage(INFO_PAGES.faq)}
              className="py-2.5 hover:text-sky-300 whitespace-nowrap font-medium cursor-pointer"
            >
              FAQ
            </button>

            <button
              type="button"
              onClick={() => setContactOpen(true)}
              className="py-2.5 hover:text-sky-300 whitespace-nowrap font-medium cursor-pointer"
            >
              Contact Us
            </button>
          </div>
        </div>
      </header>

      {/* Main 2-Column Content */}
      <div className="max-w-[1280px] w-full mx-auto px-4 py-6 flex-1 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Left 23-Category Sidebar */}
        <aside className={`${mobileMenuOpen ? 'block' : 'hidden'} md:block md:col-span-3 bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs`}>
          <div className="px-4 py-3 bg-slate-900 text-white font-semibold text-sm flex items-center justify-between">
            <span>Product Categories</span>
            <span className="text-[11px] text-slate-400">{visibleComponents.length} SKUs</span>
          </div>
          <ul className="divide-y divide-slate-100 text-xs">
            <li>
              <button
                onClick={() => {
                  setSelectedCategory('ALL');
                  setSelectedSub('ALL');
                  setMobileMenuOpen(false);
                }}
                className={`w-full px-4 py-2.5 flex items-center justify-between text-left hover:bg-slate-50 cursor-pointer ${
                  selectedCategory === 'ALL' ? 'font-bold text-sky-700 bg-sky-50/70 border-l-4 border-sky-600' : 'text-slate-700'
                }`}
              >
                <span>All Components</span>
                <span className="text-slate-400">{visibleComponents.length}</span>
              </button>
            </li>
            {sidebarCategories.map((cat) => {
              const count = cat.count;
              const isSelected = selectedCategory === cat.name;
              return (
                <li key={cat.name}>
                  <button
                    onClick={() => {
                      setSelectedCategory(cat.name);
                      setSelectedSub('ALL');
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full px-4 py-2 flex items-center justify-between text-left hover:bg-slate-50 cursor-pointer ${
                      isSelected ? 'font-bold text-sky-700 bg-sky-50/70 border-l-4 border-sky-600' : 'text-slate-700'
                    }`}
                  >
                    <span className="truncate pr-2">{cat.name}</span>
                    <span className="text-slate-400 shrink-0">{count}</span>
                  </button>
                  {isSelected && cat.subs.length > 0 && (
                    <div className="bg-slate-50 px-5 py-1.5 space-y-1 border-t border-slate-100">
                      {cat.subs.map((sub) => (
                        <button
                          key={sub}
                          onClick={() => setSelectedSub(selectedSub === sub ? 'ALL' : sub)}
                          className={`block w-full text-left py-1 text-[11px] cursor-pointer ${
                            selectedSub === sub ? 'font-bold text-sky-700' : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          › {sub}
                        </button>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </aside>

        {/* Right Main Column */}
        <main className="md:col-span-9 space-y-6">
          {!isFiltering && (
            <>
              {/* 4-Tile Trust Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                  { icon: FileText, title: 'Tax Invoice', sub: 'B2B GSTIN support', color: 'text-sky-600 bg-sky-50' },
                  { icon: Truck, title: 'Fast Dispatch', sub: '2–6 business days', color: 'text-emerald-600 bg-emerald-50' },
                  { icon: Building2, title: 'Bulk & BOM', sub: 'Company quotes', color: 'text-amber-600 bg-amber-50' },
                  { icon: ShieldCheck, title: 'ESD Safe', sub: 'Verified components', color: 'text-indigo-600 bg-indigo-50' }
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

              {/* 12-Tile Shop by Category Grid */}
              <section id="categories-grid" className="space-y-3">
                <h2 className="text-lg font-bold text-slate-900">Shop by Category</h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
                  {FEATURED_TILES.map((fc) => {
                    const Icon = fc.icon;
                    const active = selectedCategory === fc.name;
                    return (
                      <button
                        key={fc.name}
                        onClick={() => {
                          setSelectedCategory(active ? 'ALL' : fc.name);
                          setSelectedSub('ALL');
                        }}
                        className={`p-3 rounded-xl border text-center flex flex-col items-center gap-2 transition cursor-pointer ${
                          active
                            ? 'bg-sky-50 border-sky-500 text-sky-800 shadow-xs'
                            : 'bg-white border-slate-200 hover:border-sky-300 text-slate-800'
                        }`}
                      >
                        <div className={`p-2 rounded-lg ${active ? 'bg-sky-100 text-sky-700' : 'bg-slate-100 text-emerald-700'}`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <span className="text-[11px] font-semibold leading-tight">{fc.name}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* New Arrivals Section */}
              <section id="new-arrivals" className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-slate-900">New Arrivals</h2>
                  <button
                    onClick={() => setSortBy('default')}
                    className="text-xs font-semibold text-sky-700 hover:underline cursor-pointer"
                  >
                    Latest components →
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {newArrivals.map((p) => {
                    const inclGst = Number(p.sell_price) * (1 + Number(p.tax_rate) / 100);
                    return (
                      <div key={p.id} className="bg-white rounded-xl border border-slate-200 p-3 flex flex-col justify-between hover:border-sky-300 transition">
                        <div>
                          <div
                            onClick={() => setActiveProduct(p)}
                            className="aspect-square rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-center p-2 mb-2 cursor-pointer overflow-hidden"
                          >
                            <ComponentImage src={p.image_url} alt={p.name} className="w-full h-full object-contain" iconClassName="w-9 h-9 text-slate-400" />
                          </div>
                          <button onClick={() => setActiveProduct(p)} className="text-left text-xs font-semibold text-slate-900 hover:text-sky-700 line-clamp-2 cursor-pointer">
                            {p.name}
                          </button>
                        </div>
                        <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between">
                          <div>
                            <div className="text-xs font-bold text-slate-900">{formatRs(p.sell_price, cur)}</div>
                            <div className="text-[10px] text-slate-400">{formatRs(inclGst, cur)} incl.</div>
                          </div>
                          <button
                            onClick={() => (p.stock_qty > 0 ? addToCart(p, 1) : setActiveProduct(p))}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold rounded-lg cursor-pointer"
                          >
                            {p.stock_qty > 0 ? 'Add' : 'View'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          {/* Catalog Toolbar: Breadcrumb, Subcategories, Sort & View */}
          <section className="space-y-3">
            <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] text-slate-400">
                    <button onClick={() => { setSelectedCategory('ALL'); setSelectedSub('ALL'); }} className="hover:underline cursor-pointer">Home</button>
                    {selectedCategory !== 'ALL' && <span> › <b className="text-slate-700">{selectedCategory}</b></span>}
                    {selectedSub !== 'ALL' && <span> › <b className="text-sky-700">{selectedSub}</b></span>}
                  </div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {selectedCategory === 'ALL' ? 'All Electronic Components' : selectedCategory}
                    <span className="text-sm font-normal text-slate-500 ml-2">({filteredProducts.length})</span>
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-slate-200 rounded-lg cursor-pointer bg-slate-50">
                    <input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} />
                    <span className="font-medium text-slate-700">In Stock Only</span>
                  </label>

                  <div className="inline-flex items-center gap-1.5 border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
                    <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="bg-transparent focus:outline-none font-medium text-slate-700">
                      <option value="default">Sort: Default</option>
                      <option value="name-asc">Name (A – Z)</option>
                      <option value="name-desc">Name (Z – A)</option>
                      <option value="price-asc">Price (Low › High)</option>
                      <option value="price-desc">Price (High › Low)</option>
                      <option value="stock">In Stock First</option>
                    </select>
                  </div>

                  <div className="inline-flex border border-slate-200 rounded-lg overflow-hidden">
                    <button
                      onClick={() => setViewMode('grid')}
                      className={`p-1.5 cursor-pointer ${viewMode === 'grid' ? 'bg-slate-900 text-white' : 'bg-white text-slate-500'}`}
                      title="Grid View"
                    >
                      <LayoutGrid className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setViewMode('list')}
                      className={`p-1.5 cursor-pointer ${viewMode === 'list' ? 'bg-slate-900 text-white' : 'bg-white text-slate-500'}`}
                      title="List View"
                    >
                      <List className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {activeCategoryMeta && activeCategoryMeta.subs.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                  <button
                    onClick={() => setSelectedSub('ALL')}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                      selectedSub === 'ALL' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    All {activeCategoryMeta.name}
                  </button>
                  {activeCategoryMeta.subs.map((sub) => (
                    <button
                      key={sub}
                      onClick={() => setSelectedSub(sub)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                        selectedSub === sub ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {sub}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {loading ? (
              <div className="bg-white p-10 rounded-xl border border-slate-200 text-center text-sm text-slate-500">
                Loading live inventory...
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="bg-white p-10 rounded-xl border border-slate-200 text-center space-y-2">
                <div className="text-sm font-medium text-slate-500">No components matched your filter.</div>
                <button
                  onClick={() => { setSelectedCategory('ALL'); setSelectedSub('ALL'); setSearch(''); setInStockOnly(false); }}
                  className="text-xs font-semibold text-sky-700 hover:underline cursor-pointer"
                >
                  Reset all filters
                </button>
              </div>
            ) : (
              <div className={viewMode === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4' : 'space-y-3'}>
                {filteredProducts.map((p) => {
                  const inclGst = Number(p.sell_price) * (1 + Number(p.tax_rate) / 100);
                  const isOut = p.stock_qty <= 0;
                  const isLow = p.stock_qty > 0 && p.stock_qty <= p.min_stock;
                  const wished = wishlist.includes(p.id);

                  if (viewMode === 'list') {
                    return (
                      <div key={p.id} className="bg-white rounded-xl border border-slate-200 p-3.5 flex flex-wrap sm:flex-nowrap items-center gap-4 hover:border-sky-300 transition">
                        <div
                          onClick={() => setActiveProduct(p)}
                          className="w-20 h-20 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-center p-2 shrink-0 cursor-pointer overflow-hidden"
                        >
                          <ComponentImage src={p.image_url} alt={p.name} className="w-full h-full object-contain" iconClassName="w-8 h-8 text-slate-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <button onClick={() => setActiveProduct(p)} className="text-left text-sm font-bold text-slate-900 hover:text-sky-700 cursor-pointer">
                            {p.name}
                          </button>
                          <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                            SKU: {p.sku} {p.mpn ? `• MPN: ${p.mpn}` : ''} • {p.category}
                          </div>
                          {p.notes && <div className="text-xs text-slate-500 line-clamp-1 mt-1">{p.notes}</div>}
                        </div>
                        <div className="text-right shrink-0 space-y-1">
                          <div className="text-base font-bold text-slate-900">{formatRs(p.sell_price, cur)} <span className="text-[11px] font-normal text-slate-500">+ GST</span></div>
                          <div className="text-[11px] text-slate-500">{formatRs(inclGst, cur)} incl. GST</div>
                          <div className="flex items-center justify-end gap-1.5 pt-1">
                            <button
                              onClick={() => (isOut ? setActiveProduct(p) : addToCart(p, 1))}
                              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                                isOut ? 'border border-slate-300 text-slate-700' : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              }`}
                            >
                              {isOut ? 'View Details' : 'Add to Cart'}
                            </button>
                            <button
                              onClick={() => toggleWishlist(p)}
                              className={`p-1.5 border rounded-lg cursor-pointer ${wished ? 'border-amber-400 bg-amber-50 text-amber-600' : 'border-slate-200 text-slate-400'}`}
                            >
                              <Heart className={`w-4 h-4 ${wished ? 'fill-current' : ''}`} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={p.id}
                      className="bg-white rounded-xl border border-slate-200 p-3.5 flex flex-col justify-between hover:shadow-md hover:border-sky-300 transition"
                    >
                      <div>
                        <div
                          onClick={() => setActiveProduct(p)}
                          className="aspect-square rounded-lg bg-gradient-to-br from-slate-50 to-slate-100 border border-slate-100 relative flex items-center justify-center p-3 mb-3 cursor-pointer hover:from-sky-50/50 hover:to-emerald-50/50 transition overflow-hidden"
                        >
                          <ComponentImage src={p.image_url} alt={p.name} className="w-full h-full object-contain" iconClassName="w-11 h-11 text-slate-400" />
                          <span className="absolute bottom-2 right-2 px-2 py-0.5 text-[10px] font-mono bg-white/90 border border-slate-200 rounded-md text-slate-600">
                            {p.package_type || p.category}
                          </span>
                        </div>

                        <button
                          onClick={() => setActiveProduct(p)}
                          className="text-left text-sm font-semibold text-slate-900 hover:text-sky-700 line-clamp-2 leading-snug cursor-pointer"
                        >
                          {p.name}
                        </button>
                        {p.mpn && <div className="text-[11px] font-mono text-slate-500 mt-1 truncate">{p.mpn}</div>}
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
                          <span className={`w-2 h-2 rounded-full ${isOut ? 'bg-slate-400' : isLow ? 'bg-amber-500' : 'bg-emerald-500'}`} />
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
                            onClick={() => toggleWishlist(p)}
                            title="Add to Wish List"
                            className={`p-1.5 border rounded-lg cursor-pointer ${
                              wished ? 'border-amber-400 bg-amber-50 text-amber-600' : 'border-slate-200 text-slate-400 hover:text-amber-500'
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
              stocked in our ESD-safe warehouse and ships with a compliant GST tax invoice.
            </p>
          </section>
        </main>
      </div>

      {/* Dark Footer */}
      <footer id="footer-contact" className="bg-slate-950 text-slate-300 mt-10 border-t border-slate-800">
        <div className="max-w-[1280px] mx-auto px-4 py-10">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 text-xs">
            <div className="space-y-2">
              <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-3">Information</h4>
              <ul className="space-y-1.5">
                <li><button onClick={() => setActiveInfoPage(INFO_PAGES.faq)} className="hover:text-sky-300 cursor-pointer">FAQ</button></li>
                <li><button onClick={() => setActiveInfoPage(INFO_PAGES.about)} className="hover:text-sky-300 cursor-pointer">About TechArtMedia</button></li>
                <li><button onClick={() => setActiveInfoPage(INFO_PAGES.shipping)} className="hover:text-sky-300 cursor-pointer">Shipping & Return Policy</button></li>
                <li><button onClick={() => setActiveInfoPage(INFO_PAGES.payment)} className="hover:text-sky-300 cursor-pointer">Payment Information</button></li>
                <li><button onClick={() => setActiveInfoPage(INFO_PAGES.privacy)} className="hover:text-sky-300 cursor-pointer">Privacy & Terms</button></li>
              </ul>
            </div>
            <div className="space-y-2">
              <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-3">Explore & Resources</h4>
              <ul className="space-y-1.5">
                <li><button onClick={() => setActiveInfoPage(RESOURCE_PAGES.projects)} className="hover:text-sky-300 cursor-pointer">Engineering Projects</button></li>
                <li><button onClick={() => setActiveInfoPage(RESOURCE_PAGES.tutorials)} className="hover:text-sky-300 cursor-pointer">Hardware Tutorials</button></li>
                <li><button onClick={() => setActiveInfoPage(RESOURCE_PAGES.codelibrary)} className="hover:text-sky-300 cursor-pointer">Code Library & Pinouts</button></li>
                <li><button onClick={() => setAccountOpen(true)} className="hover:text-sky-300 cursor-pointer">My Account & Order History</button></li>
              </ul>
            </div>
            <div className="space-y-2">
              <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-3">Get in Touch</h4>
              <p className="font-semibold text-white">{settings.company_name || 'TechArtMedia Electronics'}</p>
              <p>{settings.company_address || 'Shop 14, Tech Hub Market, Station Road'}</p>
              <p>Phone / WhatsApp: {settings.company_phone || '+91 80870 84597'}</p>
              {settings.company_gstin && <p>GSTIN: {settings.company_gstin}</p>}
              <p className="text-slate-400 pt-1">UPI: 8087084597@ptsbi · Cards · Net Banking · NEFT/IMPS</p>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-emerald-700 via-sky-700 to-slate-900 text-white text-xs py-3 text-center font-medium">
          Copyright © {new Date().getFullYear()} TechArtMedia Electronics. All Rights Reserved.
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
        onProceedCheckout={() => {
          if (!user) {
            notify({ type: 'warning', title: 'Login Required', message: 'Please login or register to place an order.' });
            setAccountInitialMode('login');
            setAccountOpen(true);
            return;
          }
          setCheckoutOpen(true);
        }}
      />

      <CheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        cart={cart}
        currency={cur}
        settings={settings}
        user={user}
        onEditCart={() => setCartOpen(true)}
        onClear={() => setCart([])}
        onOrderSuccess={load}
      />

      <AccountModal
        open={accountOpen}
        initialMode={accountInitialMode}
        onClose={() => setAccountOpen(false)}
        user={user}
        onAuthChange={setUser}
        onAdminLoginSuccess={() => setAdminOpen(true)}
        settings={settings}
        currency={cur}
      />

      <ProjectsModal
        open={projectsOpen}
        onClose={() => setProjectsOpen(false)}
        projects={projects}
      />

      <ContactModal
        open={contactOpen}
        onClose={() => setContactOpen(false)}
        settings={settings}
        onNotify={notify}
      />

      <AdminPanel
        open={adminOpen}
        initialUnlocked={true}
        onClose={() => setAdminOpen(false)}
        components={components}
        onRefreshStore={load}
        onNotify={notify}
        currency={cur}
        settings={settings}
      />

      <ProductModal
        product={activeProduct}
        related={activeProduct ? visibleComponents.filter((c) => c.id !== activeProduct.id && c.category === activeProduct.category) : []}
        onSelectProduct={(p) => setActiveProduct(p)}
        wished={activeProduct ? wishlist.includes(activeProduct.id) : false}
        onToggleWishlist={(id) => {
          const comp = components.find((c) => c.id === id);
          if (comp) toggleWishlist(comp);
        }}
        currency={cur}
        onClose={() => setActiveProduct(null)}
        onAddToCart={addToCart}
      />

      <InfoModal page={activeInfoPage} onClose={() => setActiveInfoPage(null)} />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
