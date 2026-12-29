import React, { useState } from 'react';
import { X, MapPin, Phone, Clock, Mail, Send, CheckCircle2, MessageSquare } from 'lucide-react';
import { submitContactEnquiry } from '../storeApi';

export default function ContactModal({ open, onClose, settings = {}, onNotify }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('Product / Bulk BOM Enquiry');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  if (!open) return null;

  const companyName = settings.company_name || 'TechArtMedia Electronics';
  const companyAddress = settings.company_address || 'Shop 14, Tech Hub Market, Station Road, Nashik, Maharashtra';
  const companyPhone = settings.company_phone || '+91 80870 84597';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await submitContactEnquiry({ name, email, phone, subject, message });
      setSent(true);
      onNotify?.({ type: 'success', title: 'Enquiry Sent', message: 'Thank you! Our team will respond shortly.' });
      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
    } catch (err) {
      onNotify?.({ type: 'error', title: 'Submission Failed', message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl border border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div>
            <div className="text-[11px] text-sky-300">Home › Contact Us</div>
            <div className="font-bold text-base leading-tight">Contact Us</div>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-300 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Our Location Card (modeled on Contact Us layout) */}
          <div className="border border-slate-200 rounded-xl p-5 bg-slate-50 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-2">
              Our Location
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="space-y-1.5">
                <div className="font-bold text-slate-800 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-sky-600" /> {companyName}
                </div>
                <p className="text-slate-600 leading-relaxed">{companyAddress}</p>
                {settings.company_gstin && <p className="font-mono text-slate-500">GSTIN: {settings.company_gstin}</p>}
              </div>

              <div className="space-y-1.5">
                <div className="font-bold text-slate-800 flex items-center gap-1.5">
                  <Phone className="w-4 h-4 text-emerald-600" /> Telephone & WhatsApp
                </div>
                <p className="text-slate-700 font-semibold">{companyPhone}</p>
                <a
                  href={`https://wa.me/${companyPhone.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-emerald-700 font-semibold hover:underline"
                >
                  <MessageSquare className="w-3.5 h-3.5" /> Chat on WhatsApp
                </a>
                <div className="flex items-center gap-1.5 text-slate-600 pt-1">
                  <Mail className="w-3.5 h-3.5 text-sky-600" /> techartmedia.info@gmail.com
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="font-bold text-slate-800 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-amber-600" /> Opening Times
                </div>
                <p className="text-slate-600">Monday – Saturday: 10:00 AM – 7:00 PM</p>
                <p className="text-slate-500">Sunday: Closed</p>
              </div>
            </div>
          </div>

          {/* Contact Form */}
          <div className="border border-slate-200 rounded-xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider border-b border-slate-200 pb-2">
              Contact Form
            </h3>

            {sent ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6 text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <div className="text-base font-bold text-slate-900">Your enquiry has been sent!</div>
                <p className="text-xs text-slate-600">Our sales & technical support team will get back to you shortly.</p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="mt-2 px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Send Another Enquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Your Name *</label>
                    <input
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Full Name / Company"
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">E-Mail Address *</label>
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Phone / WhatsApp</label>
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 ..."
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Subject</label>
                    <select
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl bg-white"
                    >
                      <option>Product / Bulk BOM Enquiry</option>
                      <option>Order Status & Dispatch</option>
                      <option>Technical Support</option>
                      <option>Custom Sourcing Request</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Enquiry *</label>
                  <textarea
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Write your message, part numbers, or BOM quantities..."
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {submitting ? 'Submitting...' : 'Submit Enquiry'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
