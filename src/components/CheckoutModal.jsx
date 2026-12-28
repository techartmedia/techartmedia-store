import React, { useEffect, useMemo, useState } from 'react';
import {
  X, CheckCircle2, Lock, Truck, CreditCard, User, MapPin,
  ArrowRight, ArrowLeft, Printer, ShieldCheck, FileText, Tag
} from 'lucide-react';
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
  { id: 'Standard Courier', label: 'Standard Courier (DTDC / Delhivery)', eta: '3–6 business days', baseFee: 60, freeAbove: 1500 },
  { id: 'Express Air Courier', label: 'Express Air Courier (BlueDart)', eta: '1–3 business days', baseFee: 140, freeAbove: null },
  { id: 'Warehouse Pickup', label: 'Local Warehouse Pickup', eta: 'Same day (Mon–Sat)', baseFee: 0, freeAbove: 0 }
];

const PAYMENT_OPTIONS = [
  { id: 'UPI', title: 'UPI (GPay / PhonePe / Paytm)', desc: 'Instant QR / UPI ID verification via Payment Gateway' },
  { id: 'Card', title: 'Credit / Debit Card', desc: 'Visa, Mastercard & RuPay via Payment Gateway' },
  { id: 'Bank Transfer', title: 'Net Banking / NEFT / IMPS', desc: 'Direct bank transfer via Payment Gateway' },
  { id: 'Pay on Delivery / Credit', title: 'Pay on Delivery / Credit', desc: 'Pay upon delivery or approved B2B credit' }
];

export default function CheckoutModal({ open, onClose, cart, onClear, onOrderSuccess, currency = '₹', settings = {}, user = null }) {
  const [step, setStep] = useState(1);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerGstin, setCustomerGstin] = useState('');

  const [address1, setAddress1] = useState('');
  const [address2, setAddress2] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('Maharashtra');
  const [pincode, setPincode] = useState('');
  const [shippingMethod, setShippingMethod] = useState('Standard Courier');

  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [notes, setNotes] = useState('');

  const [gatewayOpen, setGatewayOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const [confirmedSnapshot, setConfirmedSnapshot] = useState(null);

  useEffect(() => {
    if (user && open) {
      setCustomerName((prev) => prev || user.user_metadata?.full_name || '');
      setCustomerPhone((prev) => prev || user.user_metadata?.phone || '');
      setCustomerEmail((prev) => prev || user.email || '');
    }
  }, [user, open]);

  const baseFinancials = useMemo(
    () => calculateOrderFinancials(cart, { shippingState: stateName }),
    [cart, stateName]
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
    const itemsInclTax = baseFinancials.subtotal + baseFinancials.tax;
    const courier = COURIER_OPTIONS.find((c) => c.id === shippingMethod) || COURIER_OPTIONS[0];
    return courier.freeAbove !== null && itemsInclTax >= courier.freeAbove ? 0 : courier.baseFee;
  }, [baseFinancials.subtotal, baseFinancials.tax, shippingMethod]);

  const totals = useMemo(
    () =>
      calculateOrderFinancials(cart, {
        shippingCharge: shippingFee,
        discount: discountAmount,
        shippingState: stateName
      }),
    [cart, shippingFee, discountAmount, stateName]
  );

  if (!open) return null;

  const applyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    setError('');
    if (!code) return;
    if (code === 'TECH5') {
      setAppliedCoupon({ code: 'TECH5', label: '5% off subtotal' });
    } else if (code === 'BULK10') {
      if (baseFinancials.subtotal < 2500) {
        return setError('BULK10 requires a subtotal of at least ₹2,500.');
      }
      setAppliedCoupon({ code: 'BULK10', label: '10% bulk discount' });
    } else {
      setError('Invalid coupon code. Try TECH5 or BULK10.');
    }
  };

  const validateStep1 = () => {
    if (!customerName.trim()) return 'Please enter your Full Name or Company Name.';
    if (!/^[0-9+\-\s]{8,15}$/.test(customerPhone.trim())) return 'Please enter a valid Phone / WhatsApp number.';
    if (customerEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) return 'Please enter a valid email address.';
    if (customerGstin.trim() && !/^[0-9A-Z]{15}$/i.test(customerGstin.trim())) return 'GSTIN must be 15 alphanumeric characters (or leave blank).';
    return '';
  };

  const validateStep2 = () => {
    if (shippingMethod === 'Warehouse Pickup') return '';
    if (!address1.trim()) return 'Please enter your Street / Building address.';
    if (!city.trim()) return 'Please enter your City.';
    if (!/^\d{6}$/.test(pincode.trim())) return 'Please enter a valid 6-digit PIN Code.';
    return '';
  };

  const nextStep = () => {
    setError('');
    if (step === 1) {
      const msg = validateStep1();
      if (msg) return setError(msg);
      setStep(2);
    } else if (step === 2) {
      const msg = validateStep2();
      if (msg) return setError(msg);
      setStep(3);
    }
  };

  const finalizeOrder = async (paymentRef = '') => {
    if (cart.length === 0) return;
    setError('');
    setSubmitting(true);
    const fullAddress = [address1.trim(), address2.trim()].filter(Boolean).join(', ');
    try {
      const inv = await placeStoreOrder({
        authUserId: user?.id || null,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim(),
        customerGstin: customerGstin.trim().toUpperCase(),
        shippingAddress: fullAddress,
        shippingCity: city.trim(),
        shippingState: stateName,
        shippingPincode: pincode.trim(),
        shippingMethod,
        shippingCharge: totals.shipping,
        discount: totals.discount,
        notes: [notes.trim(), appliedCoupon ? `Coupon: ${appliedCoupon.code}` : ''].filter(Boolean).join(' | '),
        paymentMethod,
        paymentReference: paymentRef || (paymentMethod === 'Pay on Delivery / Credit' ? 'COD' : 'WEB-STORE'),
        items: cart
      });
      setConfirmedSnapshot({
        items: [...cart],
        totals: { ...totals },
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim(),
        customerGstin: customerGstin.trim().toUpperCase(),
        address: fullAddress,
        city: city.trim(),
        state: stateName,
        pincode: pincode.trim(),
        shippingMethod,
        paymentMethod,
        paymentReference: paymentRef
      });
      setConfirmedOrder(inv);
      setStep(4);
      onClear();
      onOrderSuccess?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmClick = () => {
    if (paymentMethod === 'Pay on Delivery / Credit') {
      finalizeOrder('COD');
    } else {
      setGatewayOpen(true);
    }
  };

  const resetAndClose = () => {
    setConfirmedOrder(null);
    setConfirmedSnapshot(null);
    setStep(1);
    setError('');
    onClose();
  };

  const stepLabels = [
    { num: 1, label: 'Contact & GST', icon: User },
    { num: 2, label: 'Shipping & Courier', icon: Truck },
    { num: 3, label: 'Payment & Review', icon: CreditCard }
  ];

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto">
        <div
          className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl border border-slate-200 overflow-hidden my-auto flex flex-col max-h-[92vh]"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Lock className="w-5 h-5 text-emerald-400" />
              <div>
                <div className="font-bold text-base leading-tight">Secure Checkout</div>
                <div className="text-[11px] text-slate-400">GST Tax Invoice • Pan-India Dispatch</div>
              </div>
            </div>
            <button onClick={resetAndClose} className="p-1.5 text-slate-300 hover:text-white cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>

          {step < 4 && (
            <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 overflow-x-auto">
              {stepLabels.map((s, idx) => {
                const Icon = s.icon;
                const active = step === s.num;
                const done = step > s.num;
                return (
                  <React.Fragment key={s.num}>
                    <button
                      type="button"
                      onClick={() => done && setStep(s.num)}
                      className={`flex items-center gap-2 text-xs font-semibold whitespace-nowrap px-3 py-1.5 rounded-lg transition ${
                        active ? 'bg-slate-900 text-white' : done ? 'bg-emerald-50 text-emerald-700 cursor-pointer' : 'text-slate-400'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{s.num}. {s.label}</span>
                    </button>
                    {idx < stepLabels.length - 1 && <div className="h-px flex-1 bg-slate-200 min-w-4" />}
                  </React.Fragment>
                );
              })}
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-6">
            {step === 4 && confirmedOrder ? (
              <div className="max-w-2xl mx-auto space-y-5">
                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-center space-y-2">
                  <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                  <h2 className="text-xl font-bold text-slate-900">Order Placed Successfully!</h2>
                  <p className="text-sm text-slate-600">
                    Invoice <span className="font-mono font-bold text-slate-900">{confirmedOrder.invoice_no}</span> • Status:{' '}
                    <span className="px-2 py-0.5 text-xs font-bold rounded bg-amber-100 text-amber-800">{confirmedOrder.order_status || 'PENDING'}</span>
                  </p>
                </div>

                {confirmedSnapshot && (
                  <div className="border border-slate-200 rounded-xl p-5 space-y-4 text-xs">
                    <div className="flex flex-wrap justify-between gap-4 border-b border-slate-200 pb-3">
                      <div>
                        <div className="font-bold text-slate-900 text-sm">{settings.company_name || 'TechArtMedia Electronics'}</div>
                        {settings.company_gstin && <div className="text-slate-500">Seller GSTIN: {settings.company_gstin}</div>}
                      </div>
                      <div className="text-right">
                        <div className="font-mono font-bold text-slate-900">{confirmedOrder.invoice_no}</div>
                        <div className="text-slate-500">Payment: {confirmedSnapshot.paymentMethod} ({confirmedOrder.status})</div>
                        {confirmedSnapshot.paymentReference && (
                          <div className="font-mono text-[11px] text-emerald-700">Ref: {confirmedSnapshot.paymentReference}</div>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <div className="font-bold text-slate-700 uppercase tracking-wider mb-1">Billed To</div>
                        <div className="font-semibold text-slate-900">{confirmedSnapshot.customerName}</div>
                        <div className="text-slate-600">Phone: {confirmedSnapshot.customerPhone}</div>
                        {confirmedSnapshot.customerEmail && <div className="text-slate-600">{confirmedSnapshot.customerEmail}</div>}
                        {confirmedSnapshot.customerGstin && <div className="text-slate-600 font-mono">GSTIN: {confirmedSnapshot.customerGstin}</div>}
                      </div>
                      <div>
                        <div className="font-bold text-slate-700 uppercase tracking-wider mb-1">Shipping ({confirmedSnapshot.shippingMethod})</div>
                        <div className="text-slate-600">
                          {confirmedSnapshot.shippingMethod === 'Warehouse Pickup'
                            ? 'Local Warehouse Pickup'
                            : `${confirmedSnapshot.address}, ${confirmedSnapshot.city}, ${confirmedSnapshot.state} – ${confirmedSnapshot.pincode}`}
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-slate-200 pt-3 space-y-1.5">
                      {confirmedSnapshot.items.map((it) => (
                        <div key={it.id} className="flex justify-between text-slate-700">
                          <span>{it.name} × {it.qty}</span>
                          <span className="font-medium">{formatRs(it.qty * it.sell_price * (1 + it.tax_rate / 100), currency)}</span>
                        </div>
                      ))}
                    </div>

                    <div className="border-t border-slate-200 pt-3 space-y-1 text-slate-600">
                      <div className="flex justify-between"><span>Subtotal (Excl. GST)</span><span>{formatRs(confirmedSnapshot.totals.subtotal, currency)}</span></div>
                      {confirmedSnapshot.totals.isInterState ? (
                        <div className="flex justify-between"><span>IGST</span><span>{formatRs(confirmedSnapshot.totals.igst, currency)}</span></div>
                      ) : (
                        <>
                          <div className="flex justify-between"><span>CGST</span><span>{formatRs(confirmedSnapshot.totals.cgst, currency)}</span></div>
                          <div className="flex justify-between"><span>SGST</span><span>{formatRs(confirmedSnapshot.totals.sgst, currency)}</span></div>
                        </>
                      )}
                      <div className="flex justify-between"><span>Shipping</span><span>{confirmedSnapshot.totals.shipping === 0 ? 'FREE' : formatRs(confirmedSnapshot.totals.shipping, currency)}</span></div>
                      {confirmedSnapshot.totals.discount > 0 && (
                        <div className="flex justify-between text-emerald-700"><span>Discount</span><span>-{formatRs(confirmedSnapshot.totals.discount, currency)}</span></div>
                      )}
                      <div className="flex justify-between text-sm font-bold text-slate-900 pt-1 border-t border-slate-200">
                        <span>Grand Total</span>
                        <span className="text-emerald-700">{formatRs(confirmedOrder.total_amount, currency)}</span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-3 justify-center">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-4 py-2.5 border border-slate-300 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Printer className="w-4 h-4" /> Print / Save Invoice
                  </button>
                  <button
                    type="button"
                    onClick={resetAndClose}
                    className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold cursor-pointer"
                  >
                    Continue Shopping
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7 space-y-4">
                  {error && (
                    <div className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 px-3.5 py-2.5 rounded-xl">
                      {error}
                    </div>
                  )}

                  {step === 1 && (
                    <div className="space-y-4">
                      <h3 className="text-base font-bold text-slate-900">Contact & GST Billing Details</h3>
                      <div className="space-y-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name / Company Name *</label>
                          <input
                            required
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                            placeholder="e.g. Aarav Sharma or Acme Robotics Pvt Ltd"
                            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-sky-600"
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Phone / WhatsApp *</label>
                            <input
                              required
                              value={customerPhone}
                              onChange={(e) => setCustomerPhone(e.target.value)}
                              placeholder="10-digit mobile number"
                              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-sky-600"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
                            <input
                              type="email"
                              value={customerEmail}
                              onChange={(e) => setCustomerEmail(e.target.value)}
                              placeholder="you@company.com"
                              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-sky-600"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">GSTIN (Optional — for Input Tax Credit)</label>
                          <input
                            value={customerGstin}
                            onChange={(e) => setCustomerGstin(e.target.value.toUpperCase())}
                            placeholder="e.g. 27ABCDE1234F1Z5"
                            maxLength={15}
                            className="w-full px-3.5 py-2.5 text-sm font-mono uppercase border border-slate-300 rounded-xl focus:outline-none focus:border-sky-600"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {step === 2 && (
                    <div className="space-y-4">
                      <h3 className="text-base font-bold text-slate-900">Courier & Delivery Address</h3>
                      <div className="space-y-2">
                        {COURIER_OPTIONS.map((c) => {
                          const selected = shippingMethod === c.id;
                          const itemsInclTax = baseFinancials.subtotal + baseFinancials.tax;
                          const fee = c.freeAbove !== null && itemsInclTax >= c.freeAbove ? 0 : c.baseFee;
                          return (
                            <label
                              key={c.id}
                              className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition ${
                                selected ? 'border-sky-600 bg-sky-50/70' : 'border-slate-200 hover:border-slate-300'
                              }`}
                            >
                              <div className="flex items-center gap-3">
                                <input type="radio" name="shippingMethod" checked={selected} onChange={() => setShippingMethod(c.id)} />
                                <div>
                                  <div className="text-sm font-semibold text-slate-900">{c.label}</div>
                                  <div className="text-xs text-slate-500">{c.eta}</div>
                                </div>
                              </div>
                              <div className="text-sm font-bold text-slate-900">
                                {fee === 0 ? <span className="text-emerald-700">FREE</span> : formatRs(fee, currency)}
                              </div>
                            </label>
                          );
                        })}
                      </div>

                      {shippingMethod !== 'Warehouse Pickup' && (
                        <div className="space-y-3 pt-2">
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Address Line 1 *</label>
                            <input
                              value={address1}
                              onChange={(e) => setAddress1(e.target.value)}
                              placeholder="House / Flat / Shop / Building & Street"
                              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-sky-600"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Address Line 2 / Landmark</label>
                            <input
                              value={address2}
                              onChange={(e) => setAddress2(e.target.value)}
                              placeholder="Area, Industrial Estate, Landmark (optional)"
                              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-sky-600"
                            />
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
                              <input
                                value={city}
                                onChange={(e) => setCity(e.target.value)}
                                placeholder="City"
                                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-sky-600"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">State *</label>
                              <select
                                value={stateName}
                                onChange={(e) => setStateName(e.target.value)}
                                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-sky-600"
                              >
                                {INDIAN_STATES.map((st) => (
                                  <option key={st} value={st}>{st}</option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-700 mb-1">PIN Code *</label>
                              <input
                                value={pincode}
                                onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                placeholder="6-digit PIN"
                                className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-xl focus:outline-none focus:border-sky-600"
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {step === 3 && (
                    <div className="space-y-4">
                      <h3 className="text-base font-bold text-slate-900">Payment Method & Final Review</h3>
                      <div className="space-y-2">
                        {PAYMENT_OPTIONS.map((pm) => {
                          const selected = paymentMethod === pm.id;
                          return (
                            <label
                              key={pm.id}
                              className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition ${
                                selected ? 'border-emerald-600 bg-emerald-50/60' : 'border-slate-200 hover:border-slate-300'
                              }`}
                            >
                              <input
                                type="radio"
                                name="paymentMethod"
                                className="mt-1"
                                checked={selected}
                                onChange={() => setPaymentMethod(pm.id)}
                              />
                              <div>
                                <div className="text-sm font-semibold text-slate-900">{pm.title}</div>
                                <div className="text-xs text-slate-500">{pm.desc}</div>
                              </div>
                            </label>
                          );
                        })}
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Order / Delivery Instructions (Optional)</label>
                        <textarea
                          rows={2}
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder="e.g. Call before delivery, pack SMD reels in ESD bags..."
                          className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-sky-600"
                        />
                      </div>

                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs text-slate-600 space-y-1">
                        <div className="font-bold text-slate-800 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-sky-600" /> Delivering to {customerName} ({customerPhone})
                        </div>
                        <div>
                          {shippingMethod === 'Warehouse Pickup'
                            ? 'Warehouse Pickup'
                            : `${[address1, address2].filter(Boolean).join(', ')}, ${city}, ${stateName} – ${pincode}`}
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-3 border-t border-slate-200">
                    {step > 1 ? (
                      <button
                        type="button"
                        onClick={() => {
                          setError('');
                          setStep((s) => s - 1);
                        }}
                        className="px-4 py-2.5 border border-slate-300 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <ArrowLeft className="w-4 h-4" /> Back
                      </button>
                    ) : (
                      <div />
                    )}

                    {step < 3 ? (
                      <button
                        type="button"
                        onClick={nextStep}
                        className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                      >
                        Continue <ArrowRight className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={handleConfirmClick}
                        className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                      >
                        <Lock className="w-4 h-4" />
                        {submitting
                          ? 'Placing Order...'
                          : paymentMethod === 'Pay on Delivery / Credit'
                          ? 'Confirm & Place Order'
                          : `Proceed to Pay ${formatRs(totals.grandTotal, currency)}`}
                      </button>
                    )}
                  </div>
                </div>

                {/* Right Persistent Financial Summary */}
                <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                    <span className="text-sm font-bold text-slate-900">Order Summary ({cart.reduce((s, i) => s + i.qty, 0)} items)</span>
                    <FileText className="w-4 h-4 text-sky-600" />
                  </div>

                  <div className="space-y-2.5 max-h-52 overflow-y-auto pr-1">
                    {cart.map((item) => (
                      <div key={item.id} className="flex items-center gap-2.5 text-xs">
                        <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center p-1 shrink-0 overflow-hidden">
                          <ComponentImage src={item.image_url} alt={item.name} iconClassName="w-5 h-5 text-slate-400" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-slate-900 truncate">{item.name}</div>
                          <div className="text-slate-500">Qty {item.qty} × {formatRs(item.sell_price, currency)}</div>
                        </div>
                        <div className="font-bold text-slate-900 shrink-0">
                          {formatRs(item.qty * item.sell_price, currency)}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Coupon */}
                  <div className="flex gap-1.5 pt-1">
                    <div className="relative flex-1">
                      <Tag className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                      <input
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="Promo code (TECH5 / BULK10)"
                        className="w-full pl-8 pr-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white uppercase"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={applyCoupon}
                      className="px-3 py-1.5 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>
                  {appliedCoupon && (
                    <div className="flex items-center justify-between text-[11px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-lg">
                      <span>Applied: <b>{appliedCoupon.code}</b> ({appliedCoupon.label})</span>
                      <button type="button" onClick={() => setAppliedCoupon(null)} className="underline cursor-pointer">Remove</button>
                    </div>
                  )}

                  {/* Financial Breakdown */}
                  <div className="border-t border-slate-200 pt-3 space-y-1.5 text-xs text-slate-600">
                    <div className="flex justify-between">
                      <span>Subtotal (Excl. GST)</span>
                      <span>{formatRs(totals.subtotal, currency)}</span>
                    </div>
                    {totals.isInterState ? (
                      <div className="flex justify-between">
                        <span>IGST ({stateName})</span>
                        <span>{formatRs(totals.igst, currency)}</span>
                      </div>
                    ) : (
                      <>
                        <div className="flex justify-between">
                          <span>CGST</span>
                          <span>{formatRs(totals.cgst, currency)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>SGST</span>
                          <span>{formatRs(totals.sgst, currency)}</span>
                        </div>
                      </>
                    )}
                    <div className="flex justify-between">
                      <span>Shipping ({shippingMethod})</span>
                      <span>{totals.shipping === 0 ? 'FREE' : formatRs(totals.shipping, currency)}</span>
                    </div>
                    {totals.discount > 0 && (
                      <div className="flex justify-between text-emerald-700 font-medium">
                        <span>Promo Discount</span>
                        <span>-{formatRs(totals.discount, currency)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-200">
                      <span>Grand Total</span>
                      <span className="text-emerald-700">{formatRs(totals.grandTotal, currency)}</span>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-500 flex items-center gap-1.5 pt-1">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Compliant GST invoice generated immediately upon order confirmation.</span>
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
        customerName={customerName}
        customerPhone={customerPhone}
        customerEmail={customerEmail}
        currency={currency}
        onPaymentSuccess={(refId) => {
          setGatewayOpen(false);
          finalizeOrder(refId);
        }}
      />
    </>
  );
}
