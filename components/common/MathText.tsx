'use client';

import React from 'react';
import { InlineMath, BlockMath } from 'react-katex';

interface MathTextProps {
  text: string;
  className?: string;
}

/**
 * Render đoạn văn bản thường với định dạng in đậm `**...**` và giữ nguyên xuống dòng.
 */
function renderPlainWithBold(segment: string, keyPrefix: number) {
  const boldParts = segment.split(/(\*\*[^*\n]+?\*\*)/g);
  return boldParts.map((sub, subIdx) => {
    if (!sub) return null;
    if (sub.startsWith('**') && sub.endsWith('**') && sub.length >= 4) {
      return (
        <strong key={`${keyPrefix}-${subIdx}`} className="font-bold text-slate-900">
          {sub.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={`${keyPrefix}-${subIdx}`}>{sub}</React.Fragment>;
  });
}

export const MathText: React.FC<MathTextProps> = ({ text, className = '' }) => {
  if (!text) return null;

  const parts = text.split(/(\$\$[\s\S]*?\$\$|\$[^$\n]+?\$)/g);

  return (
    <span className={`whitespace-pre-line ${className}`.trim()}>
      {parts.map((part, index) => {
        if (!part) return null;

        if (part.startsWith('$$') && part.endsWith('$$') && part.length >= 4) {
          const math = part.slice(2, -2).trim();
          return (
            <span key={index} className="block my-2 max-w-full overflow-x-auto">
              <BlockMath math={math} errorColor="#ef4444" />
            </span>
          );
        }

        if (part.startsWith('$') && part.endsWith('$') && part.length >= 2) {
          const math = part.slice(1, -1).trim();
          return (
            <span key={index} className="inline-block mx-0.5 max-w-full overflow-x-auto align-middle">
              <InlineMath math={math} errorColor="#ef4444" />
            </span>
          );
        }

        return <React.Fragment key={index}>{renderPlainWithBold(part, index)}</React.Fragment>;
      })}
    </span>
  );
};

export default MathText;
