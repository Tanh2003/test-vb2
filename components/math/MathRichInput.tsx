'use client';

import React, { useRef, useState } from 'react';
import { Sigma } from 'lucide-react';
import MathEditorDialog from '@/components/math/MathEditorDialog';
import {
  findMathSegmentAt,
  replaceRangeWithSpacing,
  wrapLatex,
} from '@/lib/math-text';

export interface MathRichInputProps {
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
  rows?: number;
  placeholder?: string;
  className?: string;
  variant?: 'full' | 'compact';
  id?: string;
}

const STRUCTURE_CHIPS: Array<{ label: string; title: string; template: string }> = [
  { label: 'a/b', title: 'Chèn phân số', template: '\\frac{#?}{#?}' },
  { label: 'x²', title: 'Chèn lũy thừa / số mũ', template: '#?^{#?}' },
  { label: '√', title: 'Chèn căn bậc hai', template: '\\sqrt{#?}' },
  { label: '∫', title: 'Chèn tích phân', template: '\\int_{#?}^{#?}#?\\,dx' },
  { label: 'lim', title: 'Chèn giới hạn', template: '\\lim_{x\\to #?}#?' },
  {
    label: '{ hệ',
    title: 'Chèn hệ phương trình',
    template: '\\begin{cases}#?\\\\#?\\end{cases}',
  },
  {
    label: '[ ]',
    title: 'Chèn ma trận 2×2',
    template: '\\begin{pmatrix}#?&#?\\\\#?&#?\\end{pmatrix}',
  },
];

const UNICODE_SYMBOLS = ['π', '≤', '≥', '≠', '±', '∞', '°', '×'] as const;

export const MathRichInput: React.FC<MathRichInputProps> = ({
  value,
  onChange,
  multiline = true,
  rows = 3,
  placeholder,
  className = '',
  variant = 'full',
  id,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const selectionRef = useRef<{ start: number; end: number }>({
    start: value.length,
    end: value.length,
  });
  const hasSelectionRef = useRef(false);

  const [cursorPos, setCursorPos] = useState<number>(value.length);
  const [dialogState, setDialogState] = useState<{
    open: boolean;
    mode: 'insert' | 'edit';
    initialLatex: string;
    initialDisplay: boolean;
    initialTemplate?: string;
    range: [number, number];
  }>({
    open: false,
    mode: 'insert',
    initialLatex: '',
    initialDisplay: false,
    range: [value.length, value.length],
  });

  const syncSelection = () => {
    const el = multiline ? textareaRef.current : inputRef.current;
    if (!el) return;
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? start;
    hasSelectionRef.current = true;
    selectionRef.current = { start, end };
    setCursorPos(start);
  };

  const restoreFocusAndCaret = (caret: number) => {
    window.requestAnimationFrame(() => {
      const el = multiline ? textareaRef.current : inputRef.current;
      if (!el) return;
      el.focus();
      try {
        el.setSelectionRange(caret, caret);
      } catch {
        // ignore
      }
      hasSelectionRef.current = true;
      selectionRef.current = { start: caret, end: caret };
      setCursorPos(caret);
    });
  };

  const currentPos = hasSelectionRef.current
    ? Math.min(selectionRef.current.start, value.length)
    : value.length;
  const activeSegment = findMathSegmentAt(value, cursorPos);

  const openEditor = (template?: string) => {
    const pos = currentPos;
    const endPos = hasSelectionRef.current
      ? Math.min(selectionRef.current.end, value.length)
      : value.length;

    const seg = findMathSegmentAt(value, pos);
    if (seg) {
      setDialogState({
        open: true,
        mode: 'edit',
        initialLatex: seg.latex,
        initialDisplay: seg.display,
        initialTemplate: template,
        range: [seg.start, seg.end],
      });
    } else {
      setDialogState({
        open: true,
        mode: 'insert',
        initialLatex: '',
        initialDisplay: false,
        initialTemplate: template,
        range: [pos, endPos],
      });
    }
  };

  const handleDialogSubmit = (latex: string, display: boolean) => {
    const wrapped = wrapLatex(latex, display);
    const [start, end] = dialogState.range;
    const safeStart = Math.max(0, Math.min(start, value.length));
    const safeEnd = Math.max(safeStart, Math.min(end, value.length));

    let nextValue: string;
    let nextCaret: number;

    if (dialogState.mode === 'edit') {
      nextValue = value.slice(0, safeStart) + wrapped + value.slice(safeEnd);
      nextCaret = safeStart + wrapped.length;
    } else {
      const res = replaceRangeWithSpacing(value, safeStart, safeEnd, wrapped);
      nextValue = res.value;
      nextCaret = res.caret;
    }

    onChange(nextValue);
    setDialogState((prev) => ({ ...prev, open: false }));
    restoreFocusAndCaret(nextCaret);
  };

  const handleInsertUnicode = (symbol: string) => {
    const pos = hasSelectionRef.current
      ? Math.min(selectionRef.current.start, value.length)
      : value.length;
    const endPos = hasSelectionRef.current
      ? Math.min(selectionRef.current.end, value.length)
      : value.length;
    const nextValue = value.slice(0, pos) + symbol + value.slice(endPos);
    const nextCaret = pos + symbol.length;
    onChange(nextValue);
    restoreFocusAndCaret(nextCaret);
  };

  const handleCloseDialog = () => {
    setDialogState((prev) => ({ ...prev, open: false }));
  };

  const fieldHandlers = {
    id,
    value,
    placeholder,
    onChange: (
      e: React.ChangeEvent<HTMLTextAreaElement | HTMLInputElement>
    ) => {
      onChange(e.target.value);
      const pos = e.target.selectionStart ?? e.target.value.length;
      hasSelectionRef.current = true;
      selectionRef.current = { start: pos, end: pos };
      setCursorPos(pos);
    },
    onSelect: syncSelection,
    onKeyUp: syncSelection,
    onClick: syncSelection,
    onBlur: syncSelection,
  };

  return (
    <div className="space-y-1.5 w-full">
      {variant === 'full' && (
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => openEditor()}
            title={
              activeSegment
                ? 'Chỉnh sửa công thức tại vị trí con trỏ'
                : 'Mở bộ gõ công thức Toán trực quan'
            }
            className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-[#0f2d22] hover:bg-[#184232] text-amber-300 cursor-pointer transition shadow-2xs"
          >
            <Sigma className="w-3.5 h-3.5" />
            <span>{activeSegment ? 'Sửa công thức' : 'Công thức'}</span>
          </button>

          {STRUCTURE_CHIPS.map((chip) => (
            <button
              key={chip.label}
              type="button"
              title={chip.title}
              onClick={() => openEditor(chip.template)}
              className="shrink-0 px-2 py-1 rounded-lg text-xs font-bold bg-slate-100 hover:bg-emerald-50 border border-slate-200 text-slate-700 cursor-pointer transition"
            >
              {chip.label}
            </button>
          ))}

          {UNICODE_SYMBOLS.map((sym) => (
            <button
              key={sym}
              type="button"
              title={`Chèn nhanh ký hiệu ${sym}`}
              onClick={() => handleInsertUnicode(sym)}
              className="shrink-0 px-2 py-1 rounded-lg text-xs font-bold bg-slate-100 hover:bg-emerald-50 border border-slate-200 text-slate-700 cursor-pointer transition"
            >
              {sym}
            </button>
          ))}
        </div>
      )}

      {variant === 'compact' ? (
        <div className="relative w-full">
          {multiline ? (
            <textarea
              ref={textareaRef}
              rows={rows}
              className={`${className} pr-9`}
              {...fieldHandlers}
            />
          ) : (
            <input
              ref={inputRef}
              type="text"
              className={`${className} pr-9`}
              {...fieldHandlers}
            />
          )}
          <button
            type="button"
            onClick={() => openEditor()}
            title={
              activeSegment
                ? 'Sửa công thức tại con trỏ'
                : 'Chèn công thức Toán'
            }
            className={`absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg flex items-center justify-center transition cursor-pointer ${
              activeSegment
                ? 'bg-[#0f2d22] text-amber-300 shadow-2xs'
                : 'bg-slate-100 hover:bg-emerald-100 text-[#0f2d22] border border-slate-200'
            }`}
          >
            <Sigma className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : multiline ? (
        <textarea
          ref={textareaRef}
          rows={rows}
          className={className}
          {...fieldHandlers}
        />
      ) : (
        <input
          ref={inputRef}
          type="text"
          className={className}
          {...fieldHandlers}
        />
      )}

      <MathEditorDialog
        open={dialogState.open}
        mode={dialogState.mode}
        initialLatex={dialogState.initialLatex}
        initialDisplay={dialogState.initialDisplay}
        initialTemplate={dialogState.initialTemplate}
        onClose={handleCloseDialog}
        onSubmit={handleDialogSubmit}
      />
    </div>
  );
};

export default MathRichInput;
