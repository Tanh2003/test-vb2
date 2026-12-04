'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { MathfieldElement } from 'mathlive';
import {
  X,
  Loader2,
  Keyboard,
  ChevronDown,
  ChevronUp,
  Sigma,
  CheckCircle2,
} from 'lucide-react';
import MathText from '@/components/common/MathText';
import {
  cleanMathfieldLatex,
  templateToPlainLatex,
  templateToPreviewLatex,
  wrapLatex,
} from '@/lib/math-text';
import { MATH_TEMPLATE_GROUPS } from '@/components/math/mathTemplates';

export interface MathEditorDialogProps {
  open: boolean;
  initialLatex: string;
  initialDisplay: boolean;
  initialTemplate?: string;
  mode: 'insert' | 'edit';
  onClose: () => void;
  onSubmit: (latex: string, display: boolean) => void;
}

type EditorStatus = 'loading' | 'ready' | 'fallback';

function getVirtualKeyboard():
  | { show(): void; hide(): void; visible: boolean }
  | undefined {
  if (typeof window === 'undefined') return undefined;
  return (
    window as unknown as {
      mathVirtualKeyboard?: { show(): void; hide(): void; visible: boolean };
    }
  ).mathVirtualKeyboard;
}

function hideVirtualKeyboard() {
  try {
    getVirtualKeyboard()?.hide();
  } catch {
    // ignore
  }
}

export const MathEditorDialog: React.FC<MathEditorDialogProps> = ({
  open,
  initialLatex,
  initialDisplay,
  initialTemplate,
  mode,
  onClose,
  onSubmit,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mfRef = useRef<MathfieldElement | null>(null);
  const fallbackInputRef = useRef<HTMLTextAreaElement>(null);

  const [status, setStatus] = useState<EditorStatus>('loading');
  const [latex, setLatex] = useState(initialLatex);
  const [display, setDisplay] = useState(initialDisplay);
  const [activeGroupId, setActiveGroupId] = useState<string>(
    MATH_TEMPLATE_GROUPS[0].id
  );
  const [showAdvancedCode, setShowAdvancedCode] = useState(false);

  // Sync state when opened
  useEffect(() => {
    if (!open) return;
    setLatex(initialLatex);
    setDisplay(initialDisplay);
    setShowAdvancedCode(false);
    setStatus('loading');
  }, [open, initialLatex, initialDisplay, initialTemplate]);

  // Esc key to close
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        hideVirtualKeyboard();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  // Dynamically load MathLive on client and mount <math-field>
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    let mountedEl: MathfieldElement | null = null;

    const mountMathfield = async () => {
      try {
        const { MathfieldElement: MfeClass } = await import('mathlive');
        if (cancelled || !containerRef.current) return;

        MfeClass.fontsDirectory = '/mathlive/fonts';
        MfeClass.soundsDirectory = null;

        containerRef.current.innerHTML = '';

        const mf = new MfeClass();
        mf.mathVirtualKeyboardPolicy = 'auto';
        mf.smartFence = true;
        mf.value = initialLatex;
        mf.style.cssText =
          'display:block;width:100%;min-height:72px;font-size:1.6rem;padding:12px 14px;border-radius:16px;border:1px solid #cbd5e1;background:#fff;';

        mf.addEventListener('input', () => {
          setLatex(mf.value);
        });

        containerRef.current.appendChild(mf);
        mountedEl = mf;
        mfRef.current = mf;

        if (initialTemplate) {
          mf.insert(initialTemplate, {
            insertionMode: 'replaceSelection',
            selectionMode: 'placeholder',
            format: 'latex',
          });
        }

        setLatex(mf.value);
        mf.focus();
        setStatus('ready');
      } catch (err) {
        console.warn('MathLive load fallback:', err);
        if (!cancelled) {
          setStatus('fallback');
        }
      }
    };

    void mountMathfield();

    return () => {
      cancelled = true;
      hideVirtualKeyboard();
      if (mountedEl && mountedEl.parentNode) {
        mountedEl.parentNode.removeChild(mountedEl);
      }
      if (containerRef.current) {
        containerRef.current.innerHTML = '';
      }
      mfRef.current = null;
    };
  }, [open, initialLatex, initialTemplate]);

  if (!open) return null;

  const activeGroup =
    MATH_TEMPLATE_GROUPS.find((g) => g.id === activeGroupId) ||
    MATH_TEMPLATE_GROUPS[0];

  const handleInsertTemplate = (tplLatex: string) => {
    if (status === 'ready' && mfRef.current) {
      mfRef.current.insert(tplLatex, {
        insertionMode: 'replaceSelection',
        selectionMode: 'placeholder',
        format: 'latex',
      });
      mfRef.current.focus();
      setLatex(mfRef.current.value);
      return;
    }

    // Fallback plain textarea insertion at caret
    const plain = templateToPlainLatex(tplLatex);
    const el = fallbackInputRef.current;
    if (el) {
      const start = el.selectionStart ?? latex.length;
      const end = el.selectionEnd ?? latex.length;
      const next = latex.slice(0, start) + plain + latex.slice(end);
      setLatex(next);
      window.requestAnimationFrame(() => {
        el.focus();
        const pos = start + plain.length;
        el.setSelectionRange(pos, pos);
      });
    } else {
      setLatex((prev) => prev + plain);
    }
  };

  const handleToggleVirtualKeyboard = () => {
    const kb = getVirtualKeyboard();
    if (!kb) return;
    if (kb.visible) {
      kb.hide();
    } else {
      mfRef.current?.focus();
      kb.show();
    }
  };

  const handleAdvancedCodeChange = (nextCode: string) => {
    setLatex(nextCode);
    if (status === 'ready' && mfRef.current) {
      mfRef.current.value = nextCode;
    }
  };

  const handleClose = () => {
    hideVirtualKeyboard();
    onClose();
  };

  const handleConfirm = () => {
    const clean = cleanMathfieldLatex(latex);
    hideVirtualKeyboard();
    if (!clean) {
      onClose();
      return;
    }
    onSubmit(clean, display);
  };

  const previewWrapped = wrapLatex(cleanMathfieldLatex(latex), display);

  return (
    <div
      className="fixed inset-0 z-[80] bg-slate-900/50 backdrop-blur-sm flex items-start sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={mode === 'edit' ? 'Sửa công thức' : 'Chèn công thức Toán'}
        className="bg-white w-full sm:max-w-2xl sm:rounded-3xl max-h-[100dvh] overflow-y-auto shadow-2xl border border-slate-200 flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-slate-100 sticky top-0 bg-white/95 backdrop-blur-sm z-10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#0f2d22] text-amber-300 flex items-center justify-center shrink-0">
              <Sigma className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm sm:text-base text-[#0f2d22]">
                {mode === 'edit' ? 'Sửa công thức' : 'Chèn công thức Toán'}
              </h3>
              <p className="text-[11px] text-slate-500">
                Chọn mẫu bên dưới rồi điền trực tiếp vào từng ô vuông như trên giấy.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition cursor-pointer shrink-0"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 space-y-4">
          {/* MathLive Visual Field Container */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-700">
                Khung gõ công thức trực quan:
              </span>
              {status === 'ready' && (
                <button
                  type="button"
                  onClick={handleToggleVirtualKeyboard}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#0f2d22] border border-emerald-200 text-xs font-bold transition cursor-pointer"
                >
                  <Keyboard className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Bàn phím Toán</span>
                </button>
              )}
            </div>

            {status === 'loading' && (
              <div className="flex items-center justify-center gap-2 py-5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-semibold text-slate-600">
                <Loader2 className="w-4 h-4 animate-spin text-[#0f2d22]" />
                <span>Đang mở bộ gõ công thức...</span>
              </div>
            )}

            <div
              ref={containerRef}
              className={status === 'fallback' ? 'hidden' : 'block'}
            />

            {status === 'fallback' && (
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                  Không tải được bộ gõ trực quan, bạn vẫn có thể bấm các mẫu bên dưới để chèn.
                </p>
                <textarea
                  ref={fallbackInputRef}
                  rows={3}
                  value={latex}
                  onChange={(e) => setLatex(e.target.value)}
                  placeholder="Nhập hoặc chọn mẫu công thức ở bảng bên dưới..."
                  className="w-full bg-slate-50 border border-slate-300 rounded-2xl p-3 text-sm font-mono text-slate-800 focus:outline-none focus:border-[#0f2d22]"
                />
              </div>
            )}
          </div>

          {/* Template Palette */}
          <div className="space-y-2.5 bg-slate-50/80 border border-slate-200/80 rounded-2xl p-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {MATH_TEMPLATE_GROUPS.map((group) => {
                const active = group.id === activeGroup.id;
                return (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => setActiveGroupId(group.id)}
                    className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      active
                        ? 'bg-[#0f2d22] text-amber-300 shadow-2xs'
                        : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
                    }`}
                  >
                    {group.name}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
              {activeGroup.items.map((tpl, idx) => (
                <button
                  key={`${activeGroup.id}-${idx}`}
                  type="button"
                  title={tpl.title}
                  onClick={() => handleInsertTemplate(tpl.latex)}
                  className="min-h-[44px] px-1.5 py-1.5 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-400 text-slate-800 flex items-center justify-center text-xs sm:text-sm transition cursor-pointer shadow-2xs overflow-hidden"
                >
                  <MathText text={`$${templateToPreviewLatex(tpl.latex)}$`} />
                </button>
              ))}
            </div>
          </div>

          {/* Display mode toggle */}
          <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={display}
              onChange={(e) => setDisplay(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-[#0f2d22] focus:ring-[#0f2d22] cursor-pointer"
            />
            <span>Hiển thị công thức trên một dòng riêng (to, căn giữa)</span>
          </label>

          {/* Live Preview Box */}
          <div className="space-y-1.5">
            <span className="block text-xs font-bold text-slate-700">
              Xem trước:
            </span>
            <div className="min-h-[56px] p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center text-sm sm:text-base text-slate-900 overflow-x-auto">
              {previewWrapped ? (
                <MathText text={previewWrapped} />
              ) : (
                <span className="text-xs text-slate-400 italic">
                  Công thức sẽ hiện ở đây
                </span>
              )}
            </div>
          </div>

          {/* Collapsible Advanced Source Editor */}
          <div className="border-t border-slate-100 pt-2">
            <button
              type="button"
              onClick={() => setShowAdvancedCode((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-500 hover:text-slate-800 cursor-pointer transition"
            >
              {showAdvancedCode ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
              <span>Xem/sửa mã công thức (nâng cao)</span>
            </button>

            {showAdvancedCode && (
              <textarea
                rows={2}
                value={latex}
                onChange={(e) => handleAdvancedCodeChange(e.target.value)}
                placeholder="Mã LaTeX gốc..."
                className="mt-2 w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs font-mono text-slate-700 focus:outline-none focus:border-[#0f2d22]"
              />
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 px-4 sm:px-6 py-3.5 border-t border-slate-100 bg-slate-50/70 sticky bottom-0">
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 transition cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold text-white bg-[#0f2d22] hover:bg-[#184232] shadow-sm transition cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4 text-amber-300" />
            <span>
              {mode === 'edit' ? 'Cập nhật công thức' : 'Chèn vào câu hỏi'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default MathEditorDialog;
