import {
  PAPER_META,
  PaperCode,
  QuestionType,
  OptionKey,
} from '@/types/exam';
import {
  ParsedData,
  PreviewQuestion,
  isQuestionAnswerValid,
} from '@/components/admin/ParsedExamPreview';
import { ParsedManualQuestion } from '@/lib/manual-exam-parser';

const OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D'];

export function getDefaultShortType(ca: PaperCode): QuestionType {
  switch (ca) {
    case 'CA1':
    case 'CA2':
      return 'short_numeric';
    case 'CA3':
      return 'short_blanks';
    case 'CA4':
      return 'short_text';
  }
}

export function createEmptyQuestion(
  number: number,
  type: QuestionType,
  groupId?: string
): PreviewQuestion {
  return {
    number,
    type,
    ...(groupId ? { groupId } : {}),
    stem: '',
    options:
      type === 'mcq'
        ? OPTION_KEYS.map((key) => ({ key, text: '' }))
        : [],
    correctAnswer: '',
    ...(type === 'short_blanks' ? { blankCount: 2 } : {}),
    explanation: '',
  };
}

export function buildManualSkeleton(
  ca: PaperCode,
  mode: 'full' | 'quick' = 'full'
): ParsedData {
  const meta = PAPER_META[ca];
  const shortType = getDefaultShortType(ca);
  const totalCount = mode === 'full' ? meta.expectedQuestions : 10;
  const mcqLimit = mode === 'full' ? meta.mcqUntil : 8;

  const questions: PreviewQuestion[] = Array.from(
    { length: totalCount },
    (_, index) => {
      const number = index + 1;
      const type: QuestionType = number <= mcqLimit ? 'mcq' : shortType;
      return createEmptyQuestion(number, type);
    }
  );

  const defaultTitle = `Đề ôn tập ${ca} - ${meta.subject}`;

  return {
    paperCode: ca,
    examCode: ca,
    title: defaultTitle,
    examTitle: defaultTitle,
    subject: meta.subject,
    durationMinutes: 150,
    essay: {
      prompt: '',
      minWords: 200,
      maxPoints: 30,
      rubric: '',
    },
    groups: [],
    questions,
  };
}

export function mergeParsedQuestions(
  current: ParsedData,
  parsed: ParsedManualQuestion[]
): ParsedData {
  const byNumber = new Map<number, PreviewQuestion>();
  for (const q of current.questions || []) {
    byNumber.set(q.number, q);
  }

  const groups = current.groups || [];

  for (const item of parsed) {
    const existing = byNumber.get(item.number);
    const matchedGroup = groups.find(
      (g) => item.number >= g.fromNumber && item.number <= g.toNumber
    );

    const isMcq = item.type === 'mcq';
    const nextCorrectAnswer = isMcq
      ? item.correctAnswer || existing?.correctAnswer || ''
      : item.shortAnswer ?? existing?.correctAnswer ?? '';

    const blankCount =
      item.type === 'short_blanks'
        ? item.shortAnswer
          ? Math.max(2, item.shortAnswer.split('|').length)
          : existing?.blankCount || 2
        : undefined;

    const merged: PreviewQuestion = {
      number: item.number,
      type: item.type,
      groupId: existing?.groupId || matchedGroup?.id,
      stem: item.questionText,
      options: isMcq
        ? OPTION_KEYS.map((key) => ({
            key,
            text: item.options?.[key] || '',
          }))
        : [],
      correctAnswer: nextCorrectAnswer,
      ...(blankCount ? { blankCount } : {}),
      explanation: item.explanation ?? existing?.explanation ?? '',
    };

    byNumber.set(item.number, merged);
  }

  const questions = Array.from(byNumber.values()).sort(
    (a, b) => a.number - b.number
  );

  return {
    ...current,
    questions,
  };
}

export interface ManualValidationError {
  message: string;
  targetId?: string;
}

export interface ManualValidationResult {
  errors: ManualValidationError[];
  warnings: string[];
}

export function validateManualExam(data: ParsedData): ManualValidationResult {
  const errors: ManualValidationError[] = [];
  const warnings: string[] = [];

  const title = (data.title || data.examTitle || '').trim();
  if (!title) {
    errors.push({
      message: 'Vui lòng nhập tên đề thi trước khi lưu.',
      targetId: 'manual-exam-title',
    });
  }

  const duration = Number(data.durationMinutes || 0);
  if (!Number.isFinite(duration) || duration < 15 || duration > 300) {
    errors.push({
      message: 'Thời gian làm bài phải nằm trong khoảng 15 đến 300 phút.',
      targetId: 'manual-exam-duration',
    });
  }

  const questions = data.questions || [];
  if (questions.length === 0) {
    errors.push({
      message: 'Đề thi cần có ít nhất 1 câu hỏi ở Phần II.',
      targetId: 'manual-exam-questions',
    });
  }

  const seenNumbers = new Set<number>();
  for (const q of questions) {
    const qTarget = `manual-question-${q.number}`;

    if (seenNumbers.has(q.number)) {
      errors.push({
        message: `Câu ${q.number} đang bị trùng số thứ tự. Hãy bấm "Đánh số lại" hoặc sửa số câu.`,
        targetId: qTarget,
      });
    }
    seenNumbers.add(q.number);

    if (!q.stem || !q.stem.trim()) {
      errors.push({
        message: `Câu ${q.number} chưa có nội dung câu hỏi.`,
        targetId: qTarget,
      });
    }

    if (q.type === 'mcq') {
      const missingOption = OPTION_KEYS.find((k) => {
        const opt = q.options.find((o) => o.key === k);
        return !opt || !opt.text.trim();
      });
      if (missingOption) {
        errors.push({
          message: `Câu ${q.number} đang thiếu nội dung phương án ${missingOption}.`,
          targetId: qTarget,
        });
      }
    }

    if (!isQuestionAnswerValid(q)) {
      errors.push({
        message: `Câu ${q.number} chưa có đáp án đúng hợp lệ.`,
        targetId: qTarget,
      });
    }
  }

  const essayPrompt = (data.essay?.prompt || '').trim();
  if (!essayPrompt) {
    warnings.push(
      'Chưa nhập đề bài Tự luận (Phần I). Bạn vẫn có thể lưu đề nếu chỉ muốn ôn tập Phần II.'
    );
  }

  const ca = (data.paperCode || data.examCode || '') as PaperCode;
  if (ca && PAPER_META[ca]) {
    const expected = PAPER_META[ca].expectedQuestions;
    if (questions.length !== expected) {
      warnings.push(
        `Số câu Phần II hiện tại (${questions.length} câu) khác với cấu trúc chuẩn của mã ${ca} (${expected} câu).`
      );
    }
  }

  for (const g of data.groups || []) {
    if (g.fromNumber > g.toNumber) {
      warnings.push(
        `Nhóm ngữ liệu "${g.id}" đang có phạm vi câu không hợp lệ (từ câu ${g.fromNumber} đến câu ${g.toNumber}).`
      );
    }
  }

  return { errors, warnings };
}
