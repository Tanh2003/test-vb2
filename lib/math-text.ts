export interface MathSegment {
  start: number;
  end: number;
  latex: string;
  display: boolean;
}

export function findMathSegments(text: string): MathSegment[] {
  if (!text) return [];
  const regex = /\$\$([\s\S]*?)\$\$|\$([^$\n]+?)\$/g;
  const segments: MathSegment[] = [];
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    const isDisplay = match[1] !== undefined;
    const rawLatex = isDisplay ? match[1] : match[2];
    segments.push({
      start: match.index,
      end: match.index + match[0].length,
      latex: (rawLatex ?? '').trim(),
      display: isDisplay,
    });
  }

  return segments;
}

export function findMathSegmentAt(text: string, pos: number): MathSegment | null {
  const segments = findMathSegments(text);
  for (const seg of segments) {
    if (seg.start < pos && pos < seg.end) {
      return seg;
    }
  }
  return null;
}

export function wrapLatex(latex: string, display: boolean): string {
  const clean = latex.trim();
  if (!clean) return '';
  return display ? `$$${clean}$$` : `$${clean}$`;
}

export function cleanMathfieldLatex(latex: string): string {
  return latex.replace(/\\placeholder(\[[^\]]*\])?\{[^}]*\}/g, '').trim();
}

export function templateToPlainLatex(tpl: string): string {
  return tpl.replace(/#(\?|0)/g, '');
}

export function templateToPreviewLatex(tpl: string): string {
  return tpl.replace(/#(\?|0)/g, '\\square');
}

export function replaceRangeWithSpacing(
  text: string,
  start: number,
  end: number,
  insert: string
): { value: string; caret: number } {
  const safeStart = Math.max(0, Math.min(start, text.length));
  const safeEnd = Math.max(safeStart, Math.min(end, text.length));

  const before = text.slice(0, safeStart);
  const after = text.slice(safeEnd);

  const needsLeadingSpace =
    before.length > 0 && !/\s/.test(before[before.length - 1]);
  const needsTrailingSpace =
    after.length > 0 && !/\s/.test(after[0]);

  const prefix = needsLeadingSpace ? ' ' : '';
  const suffix = needsTrailingSpace ? ' ' : '';

  const value = before + prefix + insert + suffix + after;
  const caret = before.length + prefix.length + insert.length;

  return { value, caret };
}
