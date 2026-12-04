'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

export type DialogVariant = 'info' | 'warning' | 'danger' | 'success';

export interface AlertOptions {
  title?: string;
  message: string;
  variant?: DialogVariant;
  confirmText?: string;
}

export interface ConfirmOptions {
  title?: string;
  message: string;
  variant?: DialogVariant;
  confirmText?: string;
  cancelText?: string;
}

interface DialogContextValue {
  showAlert: (options: string | AlertOptions) => Promise<void>;
  showConfirm: (options: string | ConfirmOptions) => Promise<boolean>;
}

interface ActiveDialogState {
  kind: 'alert' | 'confirm';
  title: string;
  message: string;
  variant: DialogVariant;
  confirmText: string;
  cancelText: string;
}

const DialogContext = createContext<DialogContextValue | null>(null);

export function DialogProvider({ children }: { children: React.ReactNode }) {
  const [dialog, setDialog] = useState<ActiveDialogState | null>(null);
  const resolverRef = useRef<((value: boolean) => void) | null>(null);

  const settleDialog = useCallback((result: boolean) => {
    const resolve = resolverRef.current;
    resolverRef.current = null;
    setDialog(null);
    if (resolve) {
      resolve(result);
    }
  }, []);

  const showAlert = useCallback((options: string | AlertOptions): Promise<void> => {
    const opts: AlertOptions = typeof options === 'string' ? { message: options } : options;
    if (resolverRef.current) {
      resolverRef.current(false);
      resolverRef.current = null;
    }
    return new Promise<void>((resolve) => {
      resolverRef.current = () => resolve();
      setDialog({
        kind: 'alert',
        title: opts.title || 'Thông báo',
        message: opts.message,
        variant: opts.variant || 'info',
        confirmText: opts.confirmText || 'Đã hiểu',
        cancelText: 'Đóng',
      });
    });
  }, []);

  const showConfirm = useCallback((options: string | ConfirmOptions): Promise<boolean> => {
    const opts: ConfirmOptions = typeof options === 'string' ? { message: options } : options;
    if (resolverRef.current) {
      resolverRef.current(false);
      resolverRef.current = null;
    }
    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve;
      setDialog({
        kind: 'confirm',
        title: opts.title || 'Xác nhận thao tác',
        message: opts.message,
        variant: opts.variant || 'warning',
        confirmText: opts.confirmText || 'Xác nhận',
        cancelText: opts.cancelText || 'Huỷ bỏ',
      });
    });
  }, []);

  useEffect(() => {
    if (!dialog) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        settleDialog(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dialog, settleDialog]);

  const variantMeta = (() => {
    switch (dialog?.variant) {
      case 'danger':
        return {
          iconBg: 'bg-red-50 text-[#c1121f] border-red-200',
          confirmBtn:
            'bg-[#c1121f] hover:bg-[#a50f1a] text-white shadow-md shadow-red-950/20',
          Icon: AlertTriangle,
        };
      case 'warning':
        return {
          iconBg: 'bg-amber-50 text-amber-700 border-amber-200',
          confirmBtn:
            'bg-[#0f2d22] hover:bg-[#184232] text-white shadow-md shadow-emerald-950/20',
          Icon: AlertTriangle,
        };
      case 'success':
        return {
          iconBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          confirmBtn:
            'bg-emerald-700 hover:bg-emerald-800 text-white shadow-md shadow-emerald-950/20',
          Icon: CheckCircle2,
        };
      default:
        return {
          iconBg: 'bg-emerald-50 text-[#0f2d22] border-emerald-200',
          confirmBtn:
            'bg-[#0f2d22] hover:bg-[#184232] text-white shadow-md shadow-emerald-950/20',
          Icon: Info,
        };
    }
  })();

  const IconComp = variantMeta.Icon;

  return (
    <DialogContext.Provider value={{ showAlert, showConfirm }}>
      {children}

      {dialog && (
        <div
          className="fixed inset-0 z-[100] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => settleDialog(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="app-dialog-title"
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${variantMeta.iconBg}`}
                  >
                    <IconComp className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 pt-0.5">
                    <h3
                      id="app-dialog-title"
                      className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug"
                    >
                      {dialog.title}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => settleDialog(false)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer shrink-0"
                  aria-label="Đóng hộp thoại"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line pl-0 sm:pl-[58px] break-words">
                {dialog.message}
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 sm:gap-2.5 pt-2">
                {dialog.kind === 'confirm' && (
                  <button
                    type="button"
                    onClick={() => settleDialog(false)}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-slate-700 transition cursor-pointer"
                  >
                    {dialog.cancelText}
                  </button>
                )}
                <button
                  type="button"
                  autoFocus
                  onClick={() => settleDialog(true)}
                  className={`w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition active:scale-[0.98] cursor-pointer ${variantMeta.confirmBtn}`}
                >
                  {dialog.confirmText}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </DialogContext.Provider>
  );
}

export function useDialog(): DialogContextValue {
  const ctx = useContext(DialogContext);
  if (!ctx) {
    throw new Error('useDialog must be used within a DialogProvider');
  }
  return ctx;
}

export default DialogProvider;
