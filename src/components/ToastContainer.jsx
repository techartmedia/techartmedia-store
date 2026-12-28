import React from 'react';
import { CheckCircle2, AlertTriangle, Info, XCircle, X } from 'lucide-react';

const STYLES = {
  success: {
    wrap: 'bg-white border-emerald-200 text-slate-900',
    icon: CheckCircle2,
    iconColor: 'text-emerald-600'
  },
  error: {
    wrap: 'bg-white border-rose-200 text-slate-900',
    icon: XCircle,
    iconColor: 'text-rose-600'
  },
  warning: {
    wrap: 'bg-white border-amber-200 text-slate-900',
    icon: AlertTriangle,
    iconColor: 'text-amber-600'
  },
  info: {
    wrap: 'bg-white border-sky-200 text-slate-900',
    icon: Info,
    iconColor: 'text-sky-600'
  }
};

export default function ToastContainer({ toasts, onDismiss }) {
  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none">
      {toasts.map((t) => {
        const cfg = STYLES[t.type] || STYLES.info;
        const Icon = cfg.icon;
        return (
          <div
            key={t.id}
            className={`pointer-events-auto border rounded-xl shadow-lg p-3.5 flex items-start gap-3 transition-all ${cfg.wrap}`}
          >
            <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${cfg.iconColor}`} />
            <div className="flex-1 min-w-0 text-xs">
              {t.title && <div className="font-bold text-slate-900">{t.title}</div>}
              <div className="text-slate-600 leading-snug mt-0.5">{t.message}</div>
              {t.actionLabel && t.onAction && (
                <button
                  type="button"
                  onClick={() => {
                    t.onAction();
                    onDismiss(t.id);
                  }}
                  className="mt-1.5 font-semibold text-sky-700 hover:underline cursor-pointer"
                >
                  {t.actionLabel}
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              className="text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
