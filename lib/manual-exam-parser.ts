export type ManualOptionKey = 'A' | 'B' | 'C' | 'D';

export type ManualQuestionType =
  | 'mcq'
  | 'short_numeric'
  | 'short_text'
  | 'short_blanks';

export interface ParsedManualQuestion {
  number: number;
  type: ManualQuestionType;
  questionText: string;
  options?: Record<ManualOptionKey, string>;
  correctAnswer?: ManualOptionKey;
  shortAnswer?: string;
  explanation?: string;
}

export interface ManualParseResult {
  questions: ParsedManualQuestion[];
  warnings: string[];
}

interface QuestionSlice {
  number: number;
  bodyStart: number;
  bodyEnd: number;
}

interface OptionCandidateSet {
  aIdx: number;
  aEnd: number;
  bIdx: number;
  bEnd: number;
  cIdx: number;
  cEnd: number;
  dIdx: number;
  dEnd: number;
}

function findNextMarker(
  text: string,
  letter: 'B' | 'C' | 'D',
  searchFrom: number
): { markerStart: number; contentStart: number } | null {
  const regex = new RegExp(`(^|[\\s(])${letter}\\s*[.)]\\s*`, 'g');
  regex.lastIndex = searchFrom;
  const match = regex.exec(text);
  if (!match) return null;
  const leadingLen = match[1] ? match[1].length : 0;
  return {
    markerStart: match.index + leadingLen,
    contentStart: match.index + match[0].length,
  };
}

function findRightmostMcqOptions(text: string): OptionCandidateSet | null {
  const aRegex = /(^|[\s(])A\s*[.)]\s*/g;
  const aMatches: Array<{ markerStart: number; contentStart: number }> = [];

  let m: RegExpExecArray | null;
  while ((m = aRegex.exec(text)) !== null) {
    const leadingLen = m[1] ? m[1].length : 0;
    aMatches.push({
      markerStart: m.index + leadingLen,
      contentStart: m.index + m[0].length,
    });
  }

  for (let i = aMatches.length - 1; i >= 0; i--) {
    const a = aMatches[i];
    const b = findNextMarker(text, 'B', a.contentStart);
    if (!b) continue;
    const c = findNextMarker(text, 'C', b.contentStart);
    if (!c) continue;
    const d = findNextMarker(text, 'D', c.contentStart);
    if (!d) continue;

    return {
      aIdx: a.markerStart,
      aEnd: a.contentStart,
      bIdx: b.markerStart,
      bEnd: b.contentStart,
      cIdx: c.markerStart,
      cEnd: c.contentStart,
      dIdx: d.markerStart,
      dEnd: d.contentStart,
    };
  }

  return null;
}

function extractTrailingExplanation(block: string): {
  remaining: string;
  explanation?: string;
} {
  const expRegex = /(?:^|\n)\s*(?:Lời giải|Giải thích|Hướng dẫn giải)\s*[:：]\s*/gi;
  let lastMatch: RegExpExecArray | null = null;
  let m: RegExpExecArray | null;
  while ((m = expRegex.exec(block)) !== null) {
    lastMatch = m;
  }

  if (!lastMatch) {
    return { remaining: block };
  }

  const remaining = block.slice(0, lastMatch.index).trimEnd();
  const explanation = block.slice(lastMatch.index + lastMatch[0].length).trim();

  return {
    remaining,
    explanation: explanation || undefined,
  };
}

function extractAnswerMarker(block: string): {
  remaining: string;
  rawAnswer?: string;
} {
  const ansRegex =
    /(?:^|\n)\s*(?:Đáp án(?:\s*đúng)?|ĐA)\s*[:：]\s*([^\n]+(?:\n(?!\s*(?:Lời giải|Giải thích|Hướng dẫn giải|Câu|Bài)\b)[^\n]+)*)/gi;
  let lastMatch: RegExpExecArray | null = null;
  let m: RegExpExecArray | null;
  while ((m = ansRegex.exec(block)) !== null) {
    lastMatch = m;
  }

  if (!lastMatch) {
    return { remaining: block };
  }

  const before = block.slice(0, lastMatch.index).trimEnd();
  const after = block.slice(lastMatch.index + lastMatch[0].length).trimStart();
  const remaining = [before, after].filter(Boolean).join('\n').trim();
  const rawAnswer = lastMatch[1].trim();

  return {
    remaining,
    rawAnswer: rawAnswer || undefined,
  };
}

function normalizeMcqAnswer(rawAnswer?: string): ManualOptionKey | undefined {
  if (!rawAnswer) return undefined;
  const cleaned = rawAnswer.trim().toUpperCase();
  const directMatch = cleaned.match(/^([ABCD])(?:[.)\s]|$)/);
  if (directMatch) {
    return directMatch[1] as ManualOptionKey;
  }
  return undefined;
}

export function parseExamText(
  rawText: string,
  defaultShortType: ManualQuestionType = 'short_text'
): ManualParseResult {
  const warnings: string[] = [];
  const normalized = rawText
    .replace(/\r\n?/g, '\n')
    .replace(/\u00a0/g, ' ')
    .trim();

  if (!normalized) {
    return { questions: [], warnings: ['Chưa có nội dung văn bản để phân tích.'] };
  }

  const headerRegex = /^(?:Câu|Bài)\s*(\d+)\s*(?:[.:)|-]\s*)?/gim;
  const headers: Array<{ number: number; headerStart: number; bodyStart: number }> = [];
  let match: RegExpExecArray | null;

  while ((match = headerRegex.exec(normalized)) !== null) {
    const num = Number.parseInt(match[1], 10);
    if (!Number.isFinite(num) || num <= 0) continue;
    headers.push({
      number: num,
      headerStart: match.index,
      bodyStart: match.index + match[0].length,
    });
  }

  if (headers.length === 0) {
    return {
      questions: [],
      warnings: [
        'Không tìm thấy câu hỏi nào. Hãy bắt đầu mỗi câu bằng "Câu 1:", "Câu 2." hoặc "Bài 1:".',
      ],
    };
  }

  const preText = normalized.slice(0, headers[0].headerStart).trim();
  if (preText) {
    warnings.push(
      'Có phần nội dung nằm trước câu hỏi đầu tiên đã được bỏ qua. Nếu đó là đoạn văn/ngữ liệu chung, hãy dán vào mục Nhóm ngữ liệu.'
    );
  }

  const slices: QuestionSlice[] = headers.map((h, idx) => ({
    number: h.number,
    bodyStart: h.bodyStart,
    bodyEnd: idx + 1 < headers.length ? headers[idx + 1].headerStart : normalized.length,
  }));

  const byNumber = new Map<number, ParsedManualQuestion>();

  for (const slice of slices) {
    const rawBlock = normalized.slice(slice.bodyStart, slice.bodyEnd).trim();
    const { remaining: withoutExp, explanation } = extractTrailingExplanation(rawBlock);
    const { remaining: cleanBody, rawAnswer } = extractAnswerMarker(withoutExp);

    const optionSet = findRightmostMcqOptions(cleanBody);

    let parsed: ParsedManualQuestion;
    if (optionSet) {
      const questionText = cleanBody.slice(0, optionSet.aIdx).trim();
      const options: Record<ManualOptionKey, string> = {
        A: cleanBody.slice(optionSet.aEnd, optionSet.bIdx).trim(),
        B: cleanBody.slice(optionSet.bEnd, optionSet.cIdx).trim(),
        C: cleanBody.slice(optionSet.cEnd, optionSet.dIdx).trim(),
        D: cleanBody.slice(optionSet.dEnd).trim(),
      };
      const correctAnswer = normalizeMcqAnswer(rawAnswer);

      if (rawAnswer && !correctAnswer) {
        warnings.push(
          `Câu ${slice.number}: không nhận diện được đáp án trắc nghiệm "${rawAnswer}" (chỉ nhận A, B, C hoặc D).`
        );
      }

      parsed = {
        number: slice.number,
        type: 'mcq',
        questionText,
        options,
        ...(correctAnswer ? { correctAnswer } : {}),
        ...(explanation ? { explanation } : {}),
      };
    } else {
      const hasBlanks = Boolean(rawAnswer && rawAnswer.includes('|'));
      const resolvedType: ManualQuestionType = hasBlanks
        ? 'short_blanks'
        : defaultShortType === 'mcq'
          ? 'short_text'
          : defaultShortType;

      parsed = {
        number: slice.number,
        type: resolvedType,
        questionText: cleanBody.trim(),
        ...(rawAnswer ? { shortAnswer: rawAnswer } : {}),
        ...(explanation ? { explanation } : {}),
      };
    }

    if (byNumber.has(slice.number)) {
      warnings.push(
        `Câu ${slice.number} xuất hiện nhiều lần; hệ thống đã giữ lại nội dung sau cùng.`
      );
    }
    byNumber.set(slice.number, parsed);
  }

  const questions = Array.from(byNumber.values()).sort((a, b) => a.number - b.number);
  return { questions, warnings };
}
