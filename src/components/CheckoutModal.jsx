import React, { useEffect, useMemo, useState } from 'react';
import {
  X, CheckCircle2, Lock, Truck, CreditCard, User, MapPin,
  Printer, ShieldCheck, FileText, Tag, ChevronDown, ChevronRight, LogIn
} from 'lucide-react';
import { supabase } from '../supabase';
import { calculateOrderFinancials, formatRs, placeStoreOrder } from '../storeApi';
import ComponentImage from './ComponentImage';
import PaymentGatewayModal from './PaymentGatewayModal';

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana',
  'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'
];

const COURIER_OPTIONS = [
  { id: 'Standard Courier', label: 'Standard Ground Courier (DTDC / Delhivery)', eta: '3–6 business days', baseFee: 60, freeAbove: 1500 },
  { id: 'Express Air Courier', label: 'Express Air Courier (BlueDart)', eta: '1–3 business days', baseFee: 140, freeAbove: null },
  { id: 'Warehouse Pickup', label: 'Local Warehouse Pickup', eta: 'Same day (Mon–Sat)', baseFee: 0, freeAbove: 0 }
];

const PAYMENT_OPTIONS = [
  { id: 'UPI', title: 'UPI (GPay / PhonePe / Paytm)', desc: 'Instant QR / UPI ID verification' },
  { id: 'Card', title: 'Credit / Debit Card', desc: 'Visa, Mastercard & RuPay' },
  { id: 'Bank Transfer', title: 'Net Banking / NEFT / IMPS', desc: 'Direct bank transfer' },
  { id: 'Pay on Delivery / Credit', title: 'Pay on Delivery / Credit', desc: 'Pay upon delivery or approved B2B credit' }
];

export default function CheckoutModal({ open, onClose, cart, onClear, onEditCart, onOrderSuccess, currency = '₹', settings = {}, user = null }) {
  const [activeStep, setActiveStep] = useState(1);
  const [maxUnlocked, setMaxUnlocked] = useState(1);

  // Step 1: Checkout Options (Login Required)
  const [accountMode, setAccountMode] = useState('login'); // 'login' | 'register'
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPass, setRegPass] = useState('');
  const [authMsg, setAuthMsg] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Step 2: Account & Billing Details
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [addressLabel, setAddressLabel] = useState('Office');
  const [company, setCompany] = useState('');
  const [gstin, setGstin] = useState('');
  const [billAddr1, setBillAddr1] = useState('');
  const [billAddr2, setBillAddr2] = useState('');
  const [billCity, setBillCity] = useState('');
  const [billState, setBillState] = useState('Maharashtra');
  const [billPin, setBillPin] = useState('');
  const [sameDelivery, setSameDelivery] = useState(true);
  const [agreePolicy, setAgreePolicy] = useState(true);

  // Step 3: Delivery Address
  const [delivMode, setDelivMode] = useState('same'); // 'same' | 'new'
  const [delivAddr1, setDelivAddr1] = useState('');
  const [delivAddr2, setDelivAddr2] = useState('');
  const [delivCity, setDelivCity] = useState('');
  const [delivState, setDelivState] = useState('Maharashtra');
  const [delivPin, setDelivPin] = useState('');

  // Step 4: Courier Selection
  const [shippingMethod, setShippingMethod] = useState('Standard Courier');
  const [notes, setNotes] = useState('');

  // Step 5: Payment Method
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);

  const [gatewayOpen, setGatewayOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const [confirmedSnapshot, setConfirmedSnapshot] = useState(null);

  useEffect(() => {
    if (!open) return;
    if (user) {
      const full = (user.user_metadata?.full_name || '').trim().split(/\s+/);
      setFirstName((p) => p || full[0] || '');
      setLastName((p) => p || full.slice(1).join(' ') || '');
      setEmail((p) => p || user.email || '');
      setPhone((p) => p || user.user_metadata?.phone || '');
      setActiveStep((s) => (s === 1 ? 2 : s));
      setMaxUnlocked((m) => Math.max(m, 2));
    }
  }, [user, open]);

  const effectiveState = delivMode === 'new' && !sameDelivery ? delivState : billState;

  const baseFinancials = useMemo(
    () => calculateOrderFinancials(cart, { shippingState: effectiveState }),
    [cart, effectiveState]
  );

  const discountAmount = useMemo(() => {
    if (!appliedCoupon) return 0;
    if (appliedCoupon.code === 'TECH5') return +(baseFinancials.subtotal * 0.05).toFixed(2);
    if (appliedCoupon.code === 'BULK10' && baseFinancials.subtotal >= 2500) {
      return +(baseFinancials.subtotal * 0.1).toFixed(2);
    }
    return 0;
  }, [appliedCoupon, baseFinancials.subtotal]);

  const shippingFee = useMemo(() => {
    if (maxUnlocked < 4 && activeStep < 4) return 0;
    const itemsInclTax = baseFinancials.subtotal + baseFinancials.tax;
    const courier = COURIER_OPTIONS.find((c) => c.id === shippingMethod) || COURIER_OPTIONS[0];
    return courier.freeAbove !== null && itemsInclTax >= courier.freeAbove ? 0 : courier.baseFee;
  }, [baseFinancials.subtotal, baseFinancials.tax, shippingMethod, maxUnlocked, activeStep]);

  const totals = useMemo(
    () =>
      calculateOrderFinancials(cart, {
        shippingCharge: shippingFee,
        discount: discountAmount,
        shippingState: effectiveState
      }),
    [cart, shippingFee, discountAmount, effectiveState]
  );

  if (!open) return null;

  const unlockAndGo = (next) => {
    setError('');
    setMaxUnlocked((m) => Math.max(m, next));
    setActiveStep(next);
  };

  const handleStep1Login = async (e) => {
    e.preventDefault();
    setError('');
    setAuthMsg('');
    setAuthLoading(true);
    try {
      const { error: authErr } = await supabase.auth.signInWithPassword({
        email: loginEmail.trim(),
        password: loginPassword
      });
      if (authErr) throw authErr;
      unlockAndGo(2);
    } catch (err) {
      setError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleStep1Register = async (e) => {
    e.preventDefault();
    setError('');
    setAuthMsg('');
    setAuthLoading(true);
    try {
      const { data, error: signErr } = await supabase.auth.signUp({
        email: regEmail.trim(),
        password: regPass,
        options: { data: { full_name: regName.trim(), phone: regPhone.trim() } }
      });
      if (signErr) throw signErr;
      await supabase.rpc('auto_confirm_user', { p_email: regEmail.trim() });
      if (data.session) await supabase.auth.signOut();
      setLoginEmail(regEmail.trim());
      setRegPass('');
      setAccountMode('login');
      setAuthMsg('Registration successful! Please login with your Email ID and Password to continue checkout.');
    } catch (err) {
      setError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleStep2Continue = async () => {
    setError('');
    if (!firstName.trim()) return setError('Please enter your First Name.');
    if (!/^[0-9+\-\s]{8,15}$/.test(phone.trim())) return setError('Please enter a valid Phone number.');
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Please enter a valid Email address.');
    if (gstin.trim() && !/^[0-9A-Z]{15}$/i.test(gstin.trim())) return setError('GSTIN must be 15 alphanumeric characters.');
    if (!billAddr1.trim() || !billCity.trim() || !/^\d{6}$/.test(billPin.trim())) {
      return setError('Please enter a complete Billing Address, City, and 6-digit PIN Code.');
    }
    if (!agreePolicy) return setError('Please agree to the Privacy Policy & Terms to continue.');

    if (sameDelivery) {
      setDelivMode('same');
      unlockAndGo(4);
    } else {
      setDelivMode('new');
      unlockAndGo(3);
    }
  };

  const handleStep3Continue = () => {
    setError('');
    if (delivMode === 'new') {
      if (!delivAddr1.trim() || !delivCity.trim() || !/^\d{6}$/.test(delivPin.trim())) {
        return setError('Please enter a complete Delivery Address, City, and 6-digit PIN Code.');
      }
    }
    unlockAndGo(4);
  };

  const applyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    setError('');
    if (!code) return;
    if (code === 'TECH5') {
      setAppliedCoupon({ code: 'TECH5', label: '5% off subtotal' });
    } else if (code === 'BULK10') {
      if (baseFinancials.subtotal < 2500) return setError('BULK10 requires a subtotal of at least ₹2,500.');
      setAppliedCoupon({ code: 'BULK10', label: '10% bulk discount' });
    } else {
      setError('Invalid promo code. Try TECH5 or BULK10.');
    }
  };

  const effectiveAddress =
    delivMode === 'new' && !sameDelivery
      ? { addr: [delivAddr1.trim(), delivAddr2.trim()].filter(Boolean).join(', '), city: delivCity.trim(), state: delivState, pin: delivPin.trim() }
      : { addr: [billAddr1.trim(), billAddr2.trim()].filter(Boolean).join(', '), city: billCity.trim(), state: billState, pin: billPin.trim() };

  const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
  const displayCustomer = company.trim() ? `${company.trim()} (${fullName})` : fullName;

  const finalizeOrder = async (paymentRef = '') => {
    if (cart.length === 0) return;
    if (!user) {
      setError('Login required: Please sign in before placing an order.');
      setActiveStep(1);
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const inv = await placeStoreOrder({
        authUserId: user?.id || null,
        customerName: displayCustomer,
        customerPhone: phone.trim(),
        customerEmail: email.trim(),
        customerGstin: gstin.trim().toUpperCase(),
        shippingAddress: effectiveAddress.addr,
        shippingCity: effectiveAddress.city,
        shippingState: effectiveAddress.state,
        shippingPincode: effectiveAddress.pin,
        shippingMethod,
        shippingCharge: totals.shipping,
        discount: totals.discount,
        notes: [notes.trim(), whatsapp.trim() ? `WhatsApp: ${whatsapp.trim()}` : '', appliedCoupon ? `Coupon: ${appliedCoupon.code}` : ''].filter(Boolean).join(' | '),
        paymentMethod,
        paymentReference: paymentRef || (paymentMethod === 'Pay on Delivery / Credit' ? 'COD' : 'WEB-STORE'),
        items: cart
      });
      setConfirmedSnapshot({
        items: [...cart],
        totals: { ...totals },
        customerName: displayCustomer,
        phone: phone.trim(),
        email: email.trim(),
        gstin: gstin.trim().toUpperCase(),
        address: effectiveAddress,
        shippingMethod,
        paymentMethod,
        paymentReference: paymentRef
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

  const resetAndClose = () => {
    setConfirmedOrder(null);
    setConfirmedSnapshot(null);
    setActiveStep(user ? 2 : 1);
    setMaxUnlocked(user ? 2 : 1);
    setError('');
    onClose();
  };

  const StepHeader = ({ num, title }) => {
    const isOpen = activeStep === num;
    const isDone = maxUnlocked > num;
    return (
      <button
        type="button"
        disabled={num > maxUnlocked}
        onClick={() => num <= maxUnlocked && setActiveStep(num)}
        className={`w-full px-4 py-3 flex items-center justify-between text-left transition ${
          isOpen ? 'bg-slate-900 text-white' : isDone ? 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100/70 cursor-pointer' : 'bg-slate-100 text-slate-400 cursor-not-allowed'
        }`}
      >
        <div className="flex items-center gap-2.5 text-xs sm:text-sm font-bold">
          <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${
            isOpen ? 'bg-sky-500 text-slate-950' : isDone ? 'bg-emerald-600 text-white' : 'bg-slate-300 text-slate-600'
          }`}>
            {isDone && !isOpen ? '✓' : num}
          </span>
          <span>Step {num}: {title}</span>
        </div>
        {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
      </button>
    );
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-2 sm:p-5 overflow-y-auto">
        <div className="bg-slate-50 rounded-2xl shadow-2xl w-full max-w-5xl border border-slate-200 overflow-hidden my-auto flex flex-col max-h-[94vh]" onClick={(e) => e.stopPropagation()}>
          {/* Top Header */}
          <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Lock className="w-5 h-5 text-emerald-400" />
              <div>
                <div className="font-bold text-base leading-tight">Checkout</div>
                <div className="text-[11px] text-slate-400">Secure checkout • GST invoice available • Live order tracking</div>
              </div>
            </div>
            <button onClick={resetAndClose} className="p-1.5 text-slate-300 hover:text-white cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-6">
            {confirmedOrder ? (
              <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 text-center space-y-2">
                  <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                  <h2 className="text-xl font-bold text-slate-900">Order Confirmed!</h2>
                  <p className="text-sm text-slate-600">
                    Invoice <span className="font-mono font-bold text-slate-900">{confirmedOrder.invoice_no}</span> • Status:{' '}
                    <span className="px-2 py-0.5 text-xs font-bold rounded bg-sky-100 text-sky-800">{confirmedOrder.order_status}</span>
                  </p>
                </div>

                {confirmedSnapshot && (
                  <div className="border border-slate-200 rounded-xl p-4 space-y-3 text-xs">
                    <div className="flex justify-between border-b border-slate-200 pb-2">
                      <div>
                        <div className="font-bold text-slate-900">{settings.company_name || 'TechArtMedia Electronics'}</div>
                        {settings.company_gstin && <div className="text-slate-500">GSTIN: {settings.company_gstin}</div>}
                      </div>
                      <div className="text-right">
                        <div className="font-mono font-bold text-slate-900">{confirmedOrder.invoice_no}</div>
                        <div className="text-slate-500">{confirmedSnapshot.paymentMethod} ({confirmedOrder.status})</div>
                        {confirmedSnapshot.paymentReference && <div className="font-mono text-emerald-700">Ref: {confirmedSnapshot.paymentReference}</div>}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <div className="font-bold text-slate-700 uppercase">Billed To</div>
                        <div className="font-semibold text-slate-900">{confirmedSnapshot.customerName}</div>
                        <div>{confirmedSnapshot.phone}</div>
                        {confirmedSnapshot.gstin && <div className="font-mono">GSTIN: {confirmedSnapshot.gstin}</div>}
                      </div>
                      <div>
                        <div className="font-bold text-slate-700 uppercase">Shipping ({confirmedSnapshot.shippingMethod})</div>
                        <div>
                          {confirmedSnapshot.shippingMethod === 'Warehouse Pickup'
                            ? 'Local Warehouse Pickup'
                            : `${confirmedSnapshot.address.addr}, ${confirmedSnapshot.address.city}, ${confirmedSnapshot.address.state} – ${confirmedSnapshot.address.pin}`}
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-slate-200 pt-2 space-y-1">
                      {confirmedSnapshot.items.map((it) => (
                        <div key={it.id} className="flex justify-between">
                          <span>{it.name} × {it.qty}</span>
                          <span className="font-semibold">{formatRs(it.qty * it.sell_price * (1 + it.tax_rate / 100), currency)}</span>
                        </div>
                      ))}
                    </div>

                    <div className="border-t border-slate-200 pt-2 space-y-1 text-slate-600">
                      <div className="flex justify-between"><span>Subtotal</span><span>{formatRs(confirmedSnapshot.totals.subtotal, currency)}</span></div>
                      <div className="flex justify-between"><span>{confirmedSnapshot.totals.isInterState ? 'IGST' : 'CGST + SGST'}</span><span>{formatRs(confirmedSnapshot.totals.tax, currency)}</span></div>
                      <div className="flex justify-between"><span>Shipping</span><span>{confirmedSnapshot.totals.shipping === 0 ? 'FREE' : formatRs(confirmedSnapshot.totals.shipping, currency)}</span></div>
                      <div className="flex justify-between font-bold text-sm text-slate-900 pt-1 border-t border-slate-200">
                        <span>Grand Total</span>
                        <span className="text-emerald-700">{formatRs(confirmedOrder.total_amount, currency)}</span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex justify-center gap-3">
                  <button onClick={() => window.print()} className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                    <Printer className="w-4 h-4" /> Print GST Invoice
                  </button>
                  <button onClick={resetAndClose} className="px-5 py-2 bg-emerald-600 text-white rounded-xl text-xs font-semibold cursor-pointer">
                    Continue Shopping
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left 6-Step Accordion */}
                <div className="lg:col-span-7 space-y-3">
                  {error && (
                    <div className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 px-3.5 py-2.5 rounded-xl">
                      {error}
                    </div>
                  )}

                  {/* STEP 1: Checkout Options (Login Required) */}
                  <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                    <StepHeader num={1} title="Account Login (Required)" />
                    {activeStep === 1 && (
                      <div className="p-4 space-y-3 text-xs">
                        {user ? (
                          <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                            <div>
                              <div className="font-bold text-emerald-900">Signed in as {user.user_metadata?.full_name || user.email}</div>
                              <div className="text-emerald-700">{user.email}</div>
                            </div>
                            <button type="button" onClick={() => unlockAndGo(2)} className="px-4 py-2 bg-emerald-600 text-white font-semibold rounded-lg cursor-pointer">
                              Continue to Billing →
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="bg-amber-50 border border-amber-200 text-amber-900 px-3 py-2 rounded-lg font-medium">
                              Please login or register an account to place an order.
                            </div>
                            {authMsg && <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-2 rounded-lg">{authMsg}</div>}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                              <form onSubmit={handleStep1Login} className="space-y-2.5 border-b sm:border-b-0 sm:border-r border-slate-200 pb-4 sm:pb-0 sm:pr-4">
                                <div className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                                  <LogIn className="w-4 h-4 text-sky-600" /> Customer Login
                                </div>
                                <input required type="email" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} placeholder="Email ID *" className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                                <input required type="password" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} placeholder="Password *" className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                                <button type="submit" disabled={authLoading} className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg cursor-pointer">
                                  {authLoading ? 'Signing in...' : 'Login & Continue'}
                                </button>
                              </form>

                              <form onSubmit={handleStep1Register} className="space-y-2.5">
                                <div className="font-bold text-slate-900 text-sm">New Customer? Register</div>
                                <input required value={regName} onChange={(e) => setRegName(e.target.value)} placeholder="Full Name *" className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                                <input required value={regPhone} onChange={(e) => setRegPhone(e.target.value)} placeholder="Phone / WhatsApp *" className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                                <input required type="email" value={regEmail} onChange={(e) => setRegEmail(e.target.value)} placeholder="Email ID *" className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                                <input required type="password" minLength={6} value={regPass} onChange={(e) => setRegPass(e.target.value)} placeholder="Password (min 6 chars) *" className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                                <button type="submit" disabled={authLoading} className="w-full py-2 bg-sky-600 hover:bg-sky-700 text-white font-semibold rounded-lg cursor-pointer">
                                  {authLoading ? 'Registering...' : 'Register Account'}
                                </button>
                              </form>
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  {/* STEP 2: Account & Billing Details */}
                  <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                    <StepHeader num={2} title="Account & Billing Details" />
                    {activeStep === 2 && (
                      <div className="p-4 space-y-3 text-xs">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="First Name *" className="px-3 py-2 border border-slate-300 rounded-lg" />
                          <input value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Last Name" className="px-3 py-2 border border-slate-300 rounded-lg" />
                          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="E-Mail *" className="px-3 py-2 border border-slate-300 rounded-lg" />
                          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Telephone / Mobile *" className="px-3 py-2 border border-slate-300 rounded-lg" />
                          <input value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="WhatsApp Number (optional)" className="px-3 py-2 border border-slate-300 rounded-lg" />
                          <div className="flex items-center gap-1.5">
                            {['Home', 'Office', 'Billing', 'Warehouse'].map((lbl) => (
                              <button
                                key={lbl}
                                type="button"
                                onClick={() => setAddressLabel(lbl)}
                                className={`px-2.5 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                                  addressLabel === lbl ? 'bg-slate-900 text-white border-slate-900' : 'bg-slate-50 text-slate-600 border-slate-200'
                                }`}
                              >
                                {lbl}
                              </button>
                            ))}
                          </div>
                        </div>

                        {!user && accountMode === 'register' && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                            <input type="password" value={regPassword} onChange={(e) => setRegPassword(e.target.value)} placeholder="Account Password (min 6 chars) *" className="px-3 py-2 border border-slate-300 rounded-lg" />
                            <input type="password" value={regConfirm} onChange={(e) => setRegConfirm(e.target.value)} placeholder="Confirm Password *" className="px-3 py-2 border border-slate-300 rounded-lg" />
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                          <input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Company Name (optional)" className="px-3 py-2 border border-slate-300 rounded-lg" />
                          <input value={gstin} onChange={(e) => setGstin(e.target.value.toUpperCase())} maxLength={15} placeholder="GSTIN (optional, e.g. 27ABCDE1234F1Z5)" className="px-3 py-2 border border-slate-300 rounded-lg font-mono uppercase" />
                        </div>

                        <input value={billAddr1} onChange={(e) => setBillAddr1(e.target.value)} placeholder="Address Line 1 *" className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                        <input value={billAddr2} onChange={(e) => setBillAddr2(e.target.value)} placeholder="Address Line 2 / Landmark" className="w-full px-3 py-2 border border-slate-300 rounded-lg" />

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <input value={billCity} onChange={(e) => setBillCity(e.target.value)} placeholder="City *" className="px-3 py-2 border border-slate-300 rounded-lg" />
                          <select value={billState} onChange={(e) => setBillState(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg bg-white">
                            {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                          </select>
                          <input value={billPin} onChange={(e) => setBillPin(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="PIN Code *" className="px-3 py-2 border border-slate-300 rounded-lg font-mono" />
                        </div>

                        <div className="space-y-2 pt-1">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input type="checkbox" checked={sameDelivery} onChange={(e) => setSameDelivery(e.target.checked)} />
                            <span>My delivery and billing addresses are the same.</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input type="checkbox" checked={agreePolicy} onChange={(e) => setAgreePolicy(e.target.checked)} />
                            <span>I agree to the Privacy Policy & Terms of Service.</span>
                          </label>
                        </div>

                        <div className="flex justify-end pt-2">
                          <button type="button" onClick={handleStep2Continue} disabled={authLoading} className="px-6 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg cursor-pointer">
                            {authLoading ? 'Creating Account...' : 'Continue'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* STEP 3: Delivery Address */}
                  <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                    <StepHeader num={3} title="Delivery Address" />
                    {activeStep === 3 && (
                      <div className="p-4 space-y-3 text-xs">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input type="radio" checked={delivMode === 'same'} onChange={() => setDelivMode('same')} />
                          <span>Use billing address ({billAddr1}, {billCity})</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input type="radio" checked={delivMode === 'new'} onChange={() => setDelivMode('new')} />
                          <span>Use a different delivery address</span>
                        </label>

                        {delivMode === 'new' && (
                          <div className="space-y-2.5 pt-2">
                            <input value={delivAddr1} onChange={(e) => setDelivAddr1(e.target.value)} placeholder="Delivery Address Line 1 *" className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                            <input value={delivAddr2} onChange={(e) => setDelivAddr2(e.target.value)} placeholder="Address Line 2 / Landmark" className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                              <input value={delivCity} onChange={(e) => setDelivCity(e.target.value)} placeholder="City *" className="px-3 py-2 border border-slate-300 rounded-lg" />
                              <select value={delivState} onChange={(e) => setDelivState(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg bg-white">
                                {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                              </select>
                              <input value={delivPin} onChange={(e) => setDelivPin(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="PIN Code *" className="px-3 py-2 border border-slate-300 rounded-lg font-mono" />
                            </div>
                          </div>
                        )}

                        <div className="flex justify-end pt-2">
                          <button type="button" onClick={handleStep3Continue} className="px-6 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg cursor-pointer">
                            Continue
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* STEP 4: Courier Selection */}
                  <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                    <StepHeader num={4} title="Courier Selection" />
                    {activeStep === 4 && (
                      <div className="p-4 space-y-3 text-xs">
                        {COURIER_OPTIONS.map((c) => {
                          const selected = shippingMethod === c.id;
                          const itemsInclTax = baseFinancials.subtotal + baseFinancials.tax;
                          const fee = c.freeAbove !== null && itemsInclTax >= c.freeAbove ? 0 : c.baseFee;
                          return (
                            <label key={c.id} className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer ${selected ? 'border-sky-600 bg-sky-50/70' : 'border-slate-200'}`}>
                              <div className="flex items-center gap-2.5">
                                <input type="radio" checked={selected} onChange={() => setShippingMethod(c.id)} />
                                <div>
                                  <div className="font-semibold text-slate-900">{c.label}</div>
                                  <div className="text-slate-500">{c.eta}</div>
                                </div>
                              </div>
                              <span className="font-bold text-slate-900">{fee === 0 ? 'FREE' : formatRs(fee, currency)}</span>
                            </label>
                          );
                        })}
                        <textarea
                          rows={2}
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder="Add delivery comments or ESD packaging instructions (optional)"
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                        />
                        <div className="flex justify-end">
                          <button type="button" onClick={() => unlockAndGo(5)} className="px-6 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg cursor-pointer">
                            Continue
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* STEP 5: Payment Method */}
                  <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                    <StepHeader num={5} title="Payment Method" />
                    {activeStep === 5 && (
                      <div className="p-4 space-y-2.5 text-xs">
                        {PAYMENT_OPTIONS.map((pm) => {
                          const selected = paymentMethod === pm.id;
                          return (
                            <label key={pm.id} className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer ${selected ? 'border-emerald-600 bg-emerald-50/60' : 'border-slate-200'}`}>
                              <input type="radio" checked={selected} onChange={() => setPaymentMethod(pm.id)} className="mt-0.5" />
                              <div>
                                <div className="font-semibold text-slate-900">{pm.title}</div>
                                <div className="text-slate-500">{pm.desc}</div>
                              </div>
                            </label>
                          );
                        })}
                        <div className="flex justify-end pt-2">
                          <button type="button" onClick={() => unlockAndGo(6)} className="px-6 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg cursor-pointer">
                            Continue to Confirm
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* STEP 6: Confirm Order */}
                  <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                    <StepHeader num={6} title="Confirm Order" />
                    {activeStep === 6 && (
                      <div className="p-4 space-y-4 text-xs">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3">
                          <div>
                            <div className="font-bold text-slate-700">Customer & Billing</div>
                            <div className="font-semibold text-slate-900">{displayCustomer}</div>
                            <div>{phone} {email ? `• ${email}` : ''}</div>
                            {gstin && <div className="font-mono">GSTIN: {gstin}</div>}
                          </div>
                          <div>
                            <div className="font-bold text-slate-700">Delivery & Payment</div>
                            <div>{shippingMethod === 'Warehouse Pickup' ? 'Warehouse Pickup' : `${effectiveAddress.addr}, ${effectiveAddress.city}, ${effectiveAddress.state} – ${effectiveAddress.pin}`}</div>
                            <div className="font-semibold text-emerald-700 mt-0.5">{shippingMethod} • {paymentMethod}</div>
                          </div>
                        </div>

                        <div className="border border-slate-200 rounded-xl overflow-hidden">
                          <table className="w-full text-left">
                            <thead className="bg-slate-100 text-slate-600 text-[11px] uppercase">
                              <tr>
                                <th className="px-3 py-2">Component</th>
                                <th className="px-3 py-2 text-center">Qty</th>
                                <th className="px-3 py-2 text-right">Total (Incl. GST)</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {cart.map((it) => (
                                <tr key={it.id}>
                                  <td className="px-3 py-2 font-medium text-slate-900">{it.name} <span className="text-slate-400 font-mono">({it.sku})</span></td>
                                  <td className="px-3 py-2 text-center">{it.qty}</td>
                                  <td className="px-3 py-2 text-right font-semibold">{formatRs(it.qty * it.sell_price * (1 + it.tax_rate / 100), currency)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => (paymentMethod === 'Pay on Delivery / Credit' ? finalizeOrder('COD') : setGatewayOpen(true))}
                          className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                        >
                          <Lock className="w-4 h-4" />
                          {submitting
                            ? 'Confirming Order...'
                            : paymentMethod === 'Pay on Delivery / Credit'
                            ? `Confirm Order (${formatRs(totals.grandTotal, currency)})`
                            : `Pay ${formatRs(totals.grandTotal, currency)} & Confirm Order`}
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Persistent Order Summary */}
                <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-4 space-y-4 sticky top-4">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                    <span className="text-sm font-bold text-slate-900">Order summary ({cart.reduce((s, i) => s + i.qty, 0)} items)</span>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onEditCart?.();
                      }}
                      className="text-xs font-semibold text-sky-700 hover:underline cursor-pointer"
                    >
                      Edit cart
                    </button>
                  </div>

                  <div className="space-y-2.5 max-h-52 overflow-y-auto pr-1">
                    {cart.map((item) => (
                      <div key={item.id} className="flex items-center gap-2.5 text-xs">
                        <div className="w-10 h-10 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center p-1 shrink-0 overflow-hidden">
                          <ComponentImage src={item.image_url} alt={item.name} iconClassName="w-5 h-5 text-slate-400" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-slate-900 truncate">{item.name}</div>
                          <div className="text-slate-500">SKU: {item.sku} • Qty {item.qty}</div>
                        </div>
                        <div className="font-bold text-slate-900 shrink-0">
                          {formatRs(item.qty * item.sell_price * (1 + item.tax_rate / 100), currency)}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-1.5">
                    <div className="relative flex-1">
                      <Tag className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                      <input
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="Promo code (TECH5 / BULK10)"
                        className="w-full pl-8 pr-2.5 py-1.5 text-xs border border-slate-300 rounded-lg uppercase"
                      />
                    </div>
                    <button type="button" onClick={applyCoupon} className="px-3 py-1.5 bg-slate-900 text-white text-xs font-semibold rounded-lg cursor-pointer">
                      Apply
                    </button>
                  </div>

                  <div className="border-t border-slate-200 pt-3 space-y-1.5 text-xs text-slate-600">
                    <div className="flex justify-between"><span>Sub-Total (Excl. GST)</span><span>{formatRs(totals.subtotal, currency)}</span></div>
                    {totals.isInterState ? (
                      <div className="flex justify-between"><span>IGST ({effectiveState})</span><span>{formatRs(totals.igst, currency)}</span></div>
                    ) : (
                      <>
                        <div className="flex justify-between"><span>CGST</span><span>{formatRs(totals.cgst, currency)}</span></div>
                        <div className="flex justify-between"><span>SGST</span><span>{formatRs(totals.sgst, currency)}</span></div>
                      </>
                    )}
                    <div className="flex justify-between">
                      <span>Shipping</span>
                      <span>{maxUnlocked < 4 && activeStep < 4 ? 'Added at Step 4' : totals.shipping === 0 ? 'FREE' : formatRs(totals.shipping, currency)}</span>
                    </div>
                    {totals.discount > 0 && (
                      <div className="flex justify-between text-emerald-700 font-medium"><span>Discount</span><span>-{formatRs(totals.discount, currency)}</span></div>
                    )}
                    <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-200">
                      <span>Total</span>
                      <span className="text-emerald-700">{formatRs(totals.grandTotal, currency)}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <PaymentGatewayModal
        open={gatewayOpen}
        onClose={() => setGatewayOpen(false)}
        amount={totals.grandTotal}
        method={paymentMethod}
        customerName={displayCustomer}
        customerPhone={phone}
        customerEmail={email}
        currency={currency}
        onPaymentSuccess={(refId) => {
          setGatewayOpen(false);
          finalizeOrder(refId);
        }}
      />
    </>
  );
}
