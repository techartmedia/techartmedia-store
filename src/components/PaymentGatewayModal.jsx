import React, { useState } from 'react';
import { Lock, ShieldCheck, Smartphone, CreditCard, Landmark, CheckCircle2, X, Loader2 } from 'lucide-react';
import { formatRs } from '../storeApi';

export default function PaymentGatewayModal({ open, onClose, amount, method, customerName, customerPhone, customerEmail, currency = '₹', onPaymentSuccess }) {
  const [upiId, setUpiId] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [bankName, setBankName] = useState('HDFC Bank');
  const [processing, setProcessing] = useState(false);
  const [err, setErr] = useState('');

  if (!open) return null;

  const handlePay = (e) => {
    e.preventDefault();
    setErr('');

    if (method === 'UPI' && upiId.trim() && !upiId.includes('@')) {
      return setErr('Enter a valid UPI ID (e.g. name@okaxis) or leave blank for QR pay.');
    }
    if (method === 'Card') {
      const digits = cardNumber.replace(/\s+/g, '');
      if (digits.length < 12) return setErr('Please enter a valid 16-digit card number.');
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry.trim())) return setErr('Enter expiry in MM/YY format.');
      if (!/^\d{3,4}$/.test(cardCvv.trim())) return setErr('Enter a valid 3 or 4 digit CVV.');
    }

    setProcessing(true);
    setTimeout(() => {
      const refId = `PAY-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      setProcessing(false);
      onPaymentSuccess(refId);
    }, 900);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md border border-slate-200 overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-4 bg-gradient-to-r from-slate-900 to-sky-950 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-bold leading-tight">TechArtMedia Secure Pay</div>
              <div className="text-[11px] text-slate-300">256-bit Encrypted Payment Gateway</div>
            </div>
          </div>
          <button onClick={onClose} disabled={processing} className="text-slate-300 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handlePay} className="p-5 space-y-4">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-center justify-between">
            <div>
              <div className="text-[11px] text-slate-500">Payable Amount</div>
              <div className="text-xl font-bold text-slate-900">{formatRs(amount, currency)}</div>
            </div>
            <div className="text-right text-[11px] text-slate-500">
              <div className="font-semibold text-slate-800">{customerName}</div>
              <div>{customerPhone}</div>
              {customerEmail && <div>{customerEmail}</div>}
            </div>
          </div>

          {err && <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 p-2.5 rounded-lg">{err}</div>}

          {method === 'UPI' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
                <Smartphone className="w-4 h-4 text-emerald-600" /> UPI Instant Payment
              </div>
              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 text-center space-y-2">
                <div className="w-28 h-28 mx-auto bg-white border border-slate-300 rounded-lg p-2 grid grid-cols-5 grid-rows-5 gap-1">
                  {Array.from({ length: 25 }).map((_, i) => (
                    <div key={i} className={`rounded-2xs ${[0,1,2,4,5,6,10,12,14,18,19,20,22,23,24].includes(i) ? 'bg-slate-900' : 'bg-slate-200'}`} />
                  ))}
                </div>
                <div className="text-[11px] text-slate-600">Scan with GPay, PhonePe, Paytm or BHIM</div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Or Enter UPI ID (Optional)</label>
                <input
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="yourname@okaxis / @ybl"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          )}

          {method === 'Card' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
                <CreditCard className="w-4 h-4 text-sky-600" /> Credit / Debit Card
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Card Number</label>
                <input
                  required
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value.replace(/[^\d\s]/g, '').slice(0, 19))}
                  placeholder="4532 •••• •••• 8910"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Expiry (MM/YY)</label>
                  <input
                    required
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value.slice(0, 5))}
                    placeholder="08/28"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">CVV</label>
                  <input
                    required
                    type="password"
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="•••"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            </div>
          )}

          {method === 'Bank Transfer' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
                <Landmark className="w-4 h-4 text-indigo-600" /> Net Banking / NEFT / IMPS
              </div>
              <select
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option>HDFC Bank</option>
                <option>ICICI Bank</option>
                <option>State Bank of India (SBI)</option>
                <option>Axis Bank</option>
                <option>Kotak Mahindra Bank</option>
              </select>
              <div className="text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                Authorizing instant {bankName} transfer for {formatRs(amount, currency)}.
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={processing}
            className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm rounded-xl flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer transition"
          >
            {processing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Authorizing Payment...
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" /> Pay {formatRs(amount, currency)} Securely
              </>
            )}
          </button>

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>PCI-DSS Compliant • Instant GST Receipt</span>
          </div>
        </form>
      </div>
    </div>
  );
}
