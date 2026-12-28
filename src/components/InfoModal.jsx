import React from 'react';
import { X, BookOpen } from 'lucide-react';

export default function InfoModal({ page, onClose }) {
  if (!page) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl border border-slate-200 overflow-hidden max-h-[85vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5 font-bold text-base">
            <BookOpen className="w-5 h-5 text-sky-400" />
            <span>{page.title}</span>
          </div>
          <button onClick={onClose} className="p-1 text-slate-300 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto space-y-4">
          {page.sections.map((sec) => (
            <div key={sec.q} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
              <h3 className="text-sm font-bold text-slate-900">{sec.q}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{sec.a}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
