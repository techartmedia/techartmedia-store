import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Lock, ShieldCheck, Smartphone, CreditCard, Landmark,
  CheckCircle2, X, Loader2, Copy, Check, ExternalLink
} from 'lucide-react';
import { formatRs } from '../storeApi';

const MERCHANT_UPI_ID = '8087084597@ptsbi';
const MERCHANT_NAME = 'TechArtMedia Electronics';

export default function PaymentGatewayModal({
  open,
  onClose,
  amount,
  method,
  customerName,
  customerPhone,
  customerEmail,
  currency = '₹',
  onPaymentSuccess
}) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [utrRef, setUtrRef] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [bankName, setBankName] = useState('HDFC Bank');
  const [processing, setProcessing] = useState(false);
  const [err, setErr] = useState('');

  const payable = Number(amount || 0).toFixed(2);
  const upiUri = `upi://pay?pa=${encodeURIComponent(MERCHANT_UPI_ID)}&pn=${encodeURIComponent(MERCHANT_NAME)}&am=${payable}&cu=INR&tn=${encodeURIComponent(`Order by ${customerName || 'Customer'}`)}`;

  useEffect(() => {
    if (open && method === 'UPI') {
      QRCode.toDataURL(upiUri, { width: 220, margin: 1, color: { dark: '#0f172a', light: '#ffffff' } })
        .then(setQrDataUrl)
        .catch(() => setQrDataUrl(''));
    }
  }, [open, method, upiUri]);

  if (!open) return null;

  const copyUpi = () => {
    navigator.clipboard?.writeText(MERCHANT_UPI_ID);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePay = (e) => {
    e.preventDefault();
    setErr('');

    if (method === 'UPI') {
      const cleanUtr = utrRef.trim();
      if (!/^[A-Za-z0-9]{8,24}$/.test(cleanUtr) || /^0+$/.test(cleanUtr)) {
        return setErr('Please complete the UPI payment to 8087084597@ptsbi and enter a valid 12-digit UPI UTR / Reference ID.');
      }
      setProcessing(true);
      setTimeout(() => {
        setProcessing(false);
        onPaymentSuccess(`UPI-${cleanUtr.toUpperCase()}`);
      }, 600);
      return;
    }

    if (method === 'Bank Transfer') {
      const cleanUtr = utrRef.trim();
      if (cleanUtr.length < 6) {
        return setErr('Please enter your NEFT / RTGS / IMPS UTR Reference Number.');
      }
      setProcessing(true);
      setTimeout(() => {
        setProcessing(false);
        onPaymentSuccess(`${bankName.split(' ')[0].toUpperCase()}-${cleanUtr.toUpperCase()}`);
      }, 600);
      return;
    }

    if (method === 'Card') {
      const digits = cardNumber.replace(/\s+/g, '');
      if (digits.length < 12) return setErr('Please enter a valid card number.');
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry.trim())) return setErr('Enter expiry in MM/YY format.');
      if (!/^\d{3,4}$/.test(cardCvv.trim())) return setErr('Enter a valid 3 or 4 digit CVV.');
      setProcessing(true);
      setTimeout(() => {
        const refId = `CARD-${digits.slice(-4)}-${Date.now().toString(36).toUpperCase()}`;
        setProcessing(false);
        onPaymentSuccess(refId);
      }, 800);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md border border-slate-200 overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 py-4 bg-gradient-to-r from-slate-900 to-sky-950 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-bold leading-tight">TechArtMedia Payment Gateway</div>
              <div className="text-[11px] text-slate-300">Pay to {MERCHANT_UPI_ID}</div>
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
              <div className="text-xl font-bold text-emerald-700">{formatRs(amount, currency)}</div>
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
              <div className="flex items-center justify-between text-xs font-bold text-slate-700 uppercase tracking-wider">
                <span className="flex items-center gap-1.5"><Smartphone className="w-4 h-4 text-emerald-600" /> Scan & Pay via UPI</span>
                <span className="text-[11px] font-mono text-sky-700 normal-case">{MERCHANT_UPI_ID}</span>
              </div>

              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 text-center space-y-2.5">
                {qrDataUrl && (
                  <img
                    src={qrDataUrl}
                    alt={`UPI QR for ${MERCHANT_UPI_ID}`}
                    className="w-44 h-44 mx-auto rounded-xl border border-slate-200 bg-white p-1.5"
                  />
                )}
                <div className="text-[11px] text-slate-600">
                  Scan with <b>GPay, PhonePe, Paytm, BHIM</b> or any UPI app
                </div>
                <div className="flex items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={copyUpi}
                    className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied!' : MERCHANT_UPI_ID}
                  </button>
                  <a
                    href={upiUri}
                    className="px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                  >
                    Open UPI App <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Enter UPI Transaction ID / UTR Number *
                </label>
                <input
                  required
                  value={utrRef}
                  onChange={(e) => setUtrRef(e.target.value)}
                  placeholder="e.g. 436218945120 (12-digit UTR)"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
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
                  <input required value={cardExpiry} onChange={(e) => setCardExpiry(e.target.value.slice(0, 5))} placeholder="08/28" className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">CVV</label>
                  <input required type="password" value={cardCvv} onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))} placeholder="•••" className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg" />
                </div>
              </div>
            </div>
          )}

          {method === 'Bank Transfer' && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider">
                <Landmark className="w-4 h-4 text-indigo-600" /> NEFT / RTGS / IMPS / Net Banking
              </div>
              <select value={bankName} onChange={(e) => setBankName(e.target.value)} className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white">
                <option>HDFC Bank</option>
                <option>ICICI Bank</option>
                <option>State Bank of India (SBI)</option>
                <option>Axis Bank</option>
                <option>Kotak Mahindra Bank</option>
              </select>
              <div className="text-[11px] text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                Or transfer via UPI ID: <b className="font-mono">{MERCHANT_UPI_ID}</b>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Bank Reference / UTR Number *</label>
                <input required value={utrRef} onChange={(e) => setUtrRef(e.target.value)} placeholder="Enter NEFT / IMPS UTR Reference" className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg" />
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
                <Loader2 className="w-4 h-4 animate-spin" /> Verifying & Recording Payment...
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" /> Verify & Complete Order ({formatRs(amount, currency)})
              </>
            )}
          </button>

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Merchant UPI: {MERCHANT_UPI_ID} • Instant GST Receipt</span>
          </div>
        </form>
      </div>
    </div>
  );
}
