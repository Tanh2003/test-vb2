'use client';

import { useState, useEffect, useMemo, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Edit3,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Loader2,
  PlayCircle,
  BookOpen,
  RotateCcw,
  ArrowLeft,
  Clock,
  ChevronDown,
  ChevronUp,
  Upload,
  Shield,
  FileCheck,
  Info,
} from 'lucide-react';
import Header from '@/components/common/Header';
import { useDialog } from '@/components/common/DialogProvider';
import MathRichInput from '@/components/math/MathRichInput';
import {
  ParsedExamPreview,
  ParsedData,
  isQuestionAnswerValid,
} from '@/components/admin/ParsedExamPreview';
import { PaperCode, PAPER_META } from '@/types/exam';
import { parseExamText } from '@/lib/manual-exam-parser';
import {
  buildManualSkeleton,
  getDefaultShortType,
  mergeParsedQuestions,
  validateManualExam,
} from '@/lib/manual-exam';

interface CandidateInfo {
  uid?: string;
  id?: string;
  email?: string;
  sbd?: string;
  username?: string;
  fullName?: string;
  role?: string;
}

interface StoredDraft {
  ca: PaperCode;
  data: ParsedData;
  isPublic: boolean;
  savedAt: string;
}

const PAPER_CODES: PaperCode[] = ['CA1', 'CA2', 'CA3', 'CA4'];

function checkIsAdmin(cand: CandidateInfo | null): boolean {
  if (!cand) return false;
  return Boolean(
    cand.role === 'admin' ||
      cand.username?.toLowerCase() === 'admin' ||
      cand.sbd?.toUpperCase() === 'ADMIN'
  );
}

function getSamplePasteText(ca: PaperCode): string {
  const meta = PAPER_META[ca];
  const shortNum = meta.mcqUntil + 1;
  if (ca === 'CA1' || ca === 'CA2') {
    return `Câu 1: Giá trị lớn nhất của hàm số y = 2x + 1 trên đoạn [0; 3] là bao nhiêu?
A. 1
B. 5
C. 7
D. 9
Đáp án: C
Lời giải: Thay x = 3 vào hàm số ta được y = 2(3) + 1 = 7.

Câu ${shortNum}: Một tổ sản xuất hoàn thành 120 sản phẩm trong 4 giờ. Hỏi trung bình mỗi giờ làm được bao nhiêu sản phẩm?
Đáp án: 30
Lời giải: Lấy 120 chia 4 bằng 30.`;
  }

  return `Câu 1: Cơ quan nào là cơ quan đại biểu cao nhất của Nhân dân, cơ quan quyền lực nhà nước cao nhất của nước CHXHCN Việt Nam?
A. Chính phủ
B. Quốc hội
C. Tòa án nhân dân tối cao
D. Hội đồng nhân dân
Đáp án: B
Lời giải: Theo Hiến pháp 2013, Quốc hội là cơ quan đại biểu cao nhất của Nhân dân.

Câu ${shortNum}: Điền từ thích hợp vào hai chỗ trống: Nhà nước pháp quyền ... của dân, ... dân, vì dân.
Đáp án: xã hội chủ nghĩa | do
Lời giải: Khái niệm chuẩn trong giáo trình Lý luận chung về Nhà nước và pháp luật.`;
}

function hasMeaningfulDraftContent(data: ParsedData): boolean {
  if ((data.essay?.prompt || '').trim().length > 0) return true;
  if ((data.groups || []).some((g) => (g.content || '').trim().length > 0)) return true;
  return (data.questions || []).some(
    (q) =>
      (q.stem || '').trim().length > 0 ||
      (q.correctAnswer || '').trim().length > 0 ||
      (q.options || []).some((o) => (o.text || '').trim().length > 0)
  );
}

function formatTimeLabel(isoOrDate: string | Date): string {
  try {
    const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
    return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function ManualExamContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showAlert, showConfirm } = useDialog();

  const queryCa = (searchParams.get('ca')?.toUpperCase() as PaperCode) || 'CA1';
  const initialCa: PaperCode = PAPER_CODES.includes(queryCa) ? queryCa : 'CA1';
  const queryPublic = searchParams.get('public') === 'true';

  const [candidate, setCandidate] = useState<CandidateInfo | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  const [selectedCa, setSelectedCa] = useState<PaperCode>(initialCa);
  const [starterMode, setStarterMode] = useState<'full' | 'quick'>('full');
  const [examData, setExamData] = useState<ParsedData>(() =>
    buildManualSkeleton(initialCa, 'full')
  );
  const [isPublic, setIsPublic] = useState(queryPublic);

  const [showQuickPaste, setShowQuickPaste] = useState(false);
  const [quickPasteText, setQuickPasteText] = useState('');
  const [parseFeedback, setParseFeedback] = useState<{
    count: number;
    warnings: string[];
  } | null>(null);

  const [hydrated, setHydrated] = useState(false);
  const [draftRestoredAt, setDraftRestoredAt] = useState<string | null>(null);
  const [lastDraftSavedAt, setLastDraftSavedAt] = useState<string | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [savedExamId, setSavedExamId] = useState<string | null>(null);
  const [hasUnsavedAfterSave, setHasUnsavedAfterSave] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const draftPromptedRef = useRef(false);

  const currentUserId = useMemo(
    () =>
      candidate?.uid ||
      candidate?.id ||
      candidate?.sbd ||
      candidate?.email ||
      'guest',
    [candidate]
  );

  const draftStorageKey = useMemo(
    () => `manual_exam_draft_${currentUserId}`,
    [currentUserId]
  );

  const isAdmin = checkIsAdmin(candidate);

  // 1. Auth guard (mirrors /import)
  useEffect(() => {
    try {
      const stored = localStorage.getItem('candidate_info');
      if (stored) {
        const parsedCand = JSON.parse(stored) as CandidateInfo;
        setCandidate(parsedCand);
        if (!checkIsAdmin(parsedCand)) {
          setIsPublic(false);
        }
        setIsCheckingAuth(false);
      } else {
        const dest =
          typeof window !== 'undefined'
            ? window.location.pathname + window.location.search
            : '/import/manual';
        router.replace(`/login?redirect=${encodeURIComponent(dest)}`);
      }
    } catch {
      router.replace('/login?redirect=/import/manual');
    }
  }, [router]);

  // 2. Hydrate draft from localStorage once candidate is loaded
  useEffect(() => {
    if (isCheckingAuth || !candidate || draftPromptedRef.current) return;
    draftPromptedRef.current = true;

    const restoreOrStart = async () => {
      try {
        const raw = localStorage.getItem(draftStorageKey);
        if (!raw) {
          setHydrated(true);
          return;
        }
        const parsed = JSON.parse(raw) as StoredDraft;
        if (!parsed?.data || !hasMeaningfulDraftContent(parsed.data)) {
          setHydrated(true);
          return;
        }

        const paramCa = searchParams.get('ca')?.toUpperCase() as PaperCode | undefined;
        const explicitDifferentCa =
          paramCa && PAPER_CODES.includes(paramCa) && paramCa !== parsed.ca;

        if (explicitDifferentCa) {
          const keepOld = await showConfirm({
            title: 'Tìm thấy bản nháp chưa lưu',
            message: `Bạn đang có bản nháp mã ${parsed.ca} lưu lúc ${formatTimeLabel(parsed.savedAt)}.\n\nBạn muốn tiếp tục soạn bản nháp ${parsed.ca} hay tạo mới mã ${paramCa}?`,
            variant: 'info',
            confirmText: `Tiếp tục bản nháp ${parsed.ca}`,
            cancelText: `Tạo mới ${paramCa}`,
          });

          if (keepOld) {
            setSelectedCa(parsed.ca);
            setExamData(parsed.data);
            setIsPublic(checkIsAdmin(candidate) ? Boolean(parsed.isPublic) : false);
            setDraftRestoredAt(formatTimeLabel(parsed.savedAt));
          } else {
            localStorage.removeItem(draftStorageKey);
          }
        } else {
          setSelectedCa(parsed.ca);
          setExamData(parsed.data);
          setIsPublic(checkIsAdmin(candidate) ? Boolean(parsed.isPublic) : false);
          setDraftRestoredAt(formatTimeLabel(parsed.savedAt));
        }
      } catch {
        // Ignore malformed localStorage draft
      } finally {
        setHydrated(true);
      }
    };

    void restoreOrStart();
  }, [isCheckingAuth, candidate, draftStorageKey, searchParams, showConfirm]);

  // 3. Debounced auto-save draft to localStorage after hydration
  useEffect(() => {
    if (!hydrated || isCheckingAuth || !candidate) return;

    const timer = window.setTimeout(() => {
      try {
        if (!hasMeaningfulDraftContent(examData)) return;
        const nowIso = new Date().toISOString();
        const payload: StoredDraft = {
          ca: selectedCa,
          data: examData,
          isPublic,
          savedAt: nowIso,
        };
        localStorage.setItem(draftStorageKey, JSON.stringify(payload));
        setLastDraftSavedAt(formatTimeLabel(nowIso));
      } catch {
        // Ignore storage quota errors
      }
    }, 700);

    return () => window.clearTimeout(timer);
  }, [examData, selectedCa, isPublic, hydrated, isCheckingAuth, candidate, draftStorageKey]);

  const missingAnswersCount = useMemo(
    () =>
      (examData.questions || []).filter((q) => !isQuestionAnswerValid(q)).length,
    [examData.questions]
  );

  const totalQuestions = examData.questions?.length || 0;
  const meta = PAPER_META[selectedCa];

  const currentStep = useMemo(() => {
    if (savedExamId && !hasUnsavedAfterSave) return 3;
    if (hasMeaningfulDraftContent(examData)) return 2;
    return 1;
  }, [savedExamId, hasUnsavedAfterSave, examData]);

  const handleExamDataChange = (updated: ParsedData) => {
    setExamData(updated);
    if (savedExamId) {
      setHasUnsavedAfterSave(true);
    }
    setSaveError(null);
  };

  const handleSelectCa = async (nextCa: PaperCode) => {
    if (nextCa === selectedCa) return;

    if (hasMeaningfulDraftContent(examData)) {
      const confirmed = await showConfirm({
        title: `Chuyển sang mã đề ${nextCa}?`,
        message: `Dữ liệu đang soạn của mã ${selectedCa} sẽ được thay bằng bộ khung mới của ${nextCa} (${PAPER_META[nextCa].subject}).`,
        variant: 'warning',
        confirmText: `Chuyển sang ${nextCa}`,
        cancelText: 'Ở lại mã hiện tại',
      });
      if (!confirmed) return;
    }

    setSelectedCa(nextCa);
    setExamData(buildManualSkeleton(nextCa, starterMode));
    setSavedExamId(null);
    setHasUnsavedAfterSave(false);
    setDraftRestoredAt(null);
    setParseFeedback(null);
    setSaveError(null);
  };

  const handleApplyStarterMode = async (mode: 'full' | 'quick') => {
    if (hasMeaningfulDraftContent(examData)) {
      const confirmed = await showConfirm({
        title: 'Khởi tạo lại khung đề?',
        message:
          'Thao tác này sẽ thay thế toàn bộ câu hỏi và đáp án đang soạn bằng bộ khung trống mới.',
        variant: 'warning',
        confirmText: 'Tạo lại khung mới',
        cancelText: 'Hủy',
      });
      if (!confirmed) return;
    }

    setStarterMode(mode);
    setExamData(buildManualSkeleton(selectedCa, mode));
    setSavedExamId(null);
    setHasUnsavedAfterSave(false);
    setDraftRestoredAt(null);
    setParseFeedback(null);
    setSaveError(null);
    try {
      localStorage.removeItem(draftStorageKey);
    } catch {
      // ignore
    }
  };

  const handleResetAll = async () => {
    const confirmed = await showConfirm({
      title: 'Tạo đề mới từ đầu?',
      message: 'Toàn bộ nội dung nháp hiện tại trên trang này sẽ được xóa sạch.',
      variant: 'danger',
      confirmText: 'Xóa nháp & Tạo mới',
      cancelText: 'Giữ lại',
    });
    if (!confirmed) return;

    setExamData(buildManualSkeleton(selectedCa, starterMode));
    setSavedExamId(null);
    setHasUnsavedAfterSave(false);
    setDraftRestoredAt(null);
    setLastDraftSavedAt(null);
    setParseFeedback(null);
    setQuickPasteText('');
    setSaveError(null);
    try {
      localStorage.removeItem(draftStorageKey);
    } catch {
      // ignore
    }
  };

  const handleAnalyzePasteText = () => {
    const res = parseExamText(quickPasteText, getDefaultShortType(selectedCa));
    if (res.questions.length === 0) {
      setParseFeedback({ count: 0, warnings: res.warnings });
      return;
    }

    const merged = mergeParsedQuestions(examData, res.questions);
    handleExamDataChange(merged);
    setParseFeedback({ count: res.questions.length, warnings: res.warnings });

    const firstNum = res.questions[0]?.number;
    if (firstNum) {
      window.setTimeout(() => {
        const el = document.getElementById(`question-card-${firstNum}`);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 80);
    }
  };

  const handleSaveExam = async () => {
    const { errors, warnings } = validateManualExam(examData);

    if (errors.length > 0) {
      const firstErr = errors[0];
      if (firstErr.targetId) {
        const el = document.getElementById(firstErr.targetId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }

      const previewLines = errors
        .slice(0, 5)
        .map((e, idx) => `${idx + 1}. ${e.message}`);
      if (errors.length > 5) {
        previewLines.push(`... và còn ${errors.length - 5} mục khác.`);
      }

      await showAlert({
        title: `Cần hoàn thiện ${errors.length} mục trước khi lưu`,
        message: previewLines.join('\n'),
        variant: 'warning',
        confirmText: 'Tôi sẽ kiểm tra lại',
      });
      return;
    }

    if (warnings.length > 0 && !savedExamId) {
      const proceed = await showConfirm({
        title: 'Xác nhận lưu đề thi',
        message: `${warnings.map((w) => `• ${w}`).join('\n')}\n\nBạn vẫn muốn lưu đề thi này lên hệ thống chứ?`,
        variant: 'info',
        confirmText: 'Lưu đề thi ngay',
        cancelText: 'Xem lại thêm',
      });
      if (!proceed) return;
    }

    setIsSaving(true);
    setSaveError(null);
    try {
      const examId = savedExamId || `${selectedCa.toLowerCase()}_${Date.now()}`;
      const ownerId =
        candidate?.uid ||
        candidate?.id ||
        candidate?.sbd ||
        candidate?.email ||
        'anonymous';
      const ownerName =
        candidate?.fullName || candidate?.username || candidate?.sbd || '';
      const ownerEmail = candidate?.email || '';
      const cleanTitle = (
        examData.title ||
        examData.examTitle ||
        `Đề ôn tập ${selectedCa} - ${meta.subject}`
      ).trim();
      const duration = Number(examData.durationMinutes || 150) || 150;

      const payload = {
        ...examData,
        id: examId,
        paperCode: selectedCa,
        examCode: selectedCa,
        subject: meta.subject,
        title: cleanTitle,
        examTitle: cleanTitle,
        duration,
        durationMinutes: duration,
        ownerId,
        userId: ownerId,
        ownerName,
        ownerEmail,
        isPublic: isAdmin ? isPublic : false,
        questions: examData.questions || [],
        groups: examData.groups || [],
        essay: {
          ...examData.essay,
          prompt: examData.essay?.prompt || '',
          question: examData.essay?.prompt || '',
          minWords: examData.essay?.minWords || 200,
          maxPoints: examData.essay?.maxPoints || 30,
        },
        source: 'manual',
      };

      const res = await fetch('/api/exams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        let serverErr = `Mã lỗi ${res.status}`;
        try {
          const j = await res.json();
          if (j?.error) serverErr = String(j.error);
        } catch {
          // ignore
        }
        throw new Error(serverErr);
      }

      setSavedExamId(examId);
      setHasUnsavedAfterSave(false);
      setDraftRestoredAt(null);
      try {
        localStorage.removeItem(draftStorageKey);
      } catch {
        // ignore
      }

      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setSaveError(`Không thể lưu đề thi: ${msg}`);
      await showAlert({
        title: 'Lưu đề thi chưa thành công',
        message: `Hệ thống gặp sự cố khi lưu đề (${msg}). Bản nháp của bạn vẫn được giữ an toàn trên máy, hãy thử lại sau vài giây.`,
        variant: 'danger',
        confirmText: 'Đóng',
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isCheckingAuth || !candidate) {
    return (
      <div className="min-h-screen bg-[#f7f8f7] flex items-center justify-center p-4">
        <div className="text-center space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-[#0f2d22] mx-auto" />
          <p className="text-sm font-semibold text-slate-600">
            Đang kiểm tra tài khoản...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f6f5] text-slate-800 pb-28">
      <Header />

      <main className="max-w-6xl mx-auto px-3 sm:px-6 py-5 sm:py-8 space-y-5">
        {/* Top Navigation + Title */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-1.5">
            <Link
              href="/import"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0f2d22] hover:text-amber-700 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Quay lại trang Upload đề PDF / Word</span>
            </Link>
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="w-9 h-9 rounded-2xl bg-[#0f2d22] text-amber-400 flex items-center justify-center shadow-xs shrink-0">
                <Edit3 className="w-4 h-4" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-[#0f2d22] tracking-tight">
                  Soạn đề thi thủ công
                </h1>
                <p className="text-xs sm:text-sm text-slate-600">
                  Nhập trực tiếp hoặc dán nhanh nội dung cho cả 4 mã đề CA1–CA4, hoạt động ổn định ngay cả khi hệ thống đọc tệp tự động bận.
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleResetAll}
            className="self-start sm:self-center inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 shadow-2xs transition cursor-pointer shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Tạo lại đề mới</span>
          </button>
        </div>

        {/* 3-Step Indicator Bar */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3 bg-white border border-slate-200/90 rounded-2xl p-2.5 sm:p-3 shadow-xs">
          {[
            { num: 1, label: 'Chọn mã đề' },
            { num: 2, label: 'Soạn câu hỏi' },
            { num: 3, label: 'Lưu hệ thống' },
          ].map((step) => {
            const active = currentStep === step.num;
            const done = currentStep > step.num || (step.num === 3 && Boolean(savedExamId && !hasUnsavedAfterSave));
            return (
              <div
                key={step.num}
                className={`flex items-center justify-center sm:justify-start gap-2 px-2.5 py-2 rounded-xl text-xs font-bold transition ${
                  done
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : active
                      ? 'bg-[#0f2d22] text-white shadow-xs'
                      : 'bg-slate-50 text-slate-500 border border-slate-200/70'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-extrabold shrink-0 ${
                    done
                      ? 'bg-emerald-600 text-white'
                      : active
                        ? 'bg-amber-400 text-[#0f2d22]'
                        : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {done ? '✓' : step.num}
                </span>
                <span className="truncate">{step.label}</span>
              </div>
            );
          })}
        </div>

        {/* Saved Success Card */}
        {savedExamId && (
          <div className="bg-emerald-50 border border-emerald-300 rounded-3xl p-4 sm:p-6 shadow-sm space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <FileCheck className="w-5 h-5" />
              </div>
              <div className="space-y-1 flex-1 min-w-0">
                <h2 className="text-base sm:text-lg font-extrabold text-emerald-950">
                  {hasUnsavedAfterSave
                    ? 'Đề thi đã được lưu (bạn vừa có chỉnh sửa mới chưa cập nhật)'
                    : 'Đã lưu đề thi vào hệ thống thành công!'}
                </h2>
                <p className="text-xs sm:text-sm text-emerald-800">
                  Mã đề <strong>{selectedCa}</strong> ({totalQuestions} câu hỏi) đã sẵn sàng để làm bài thử ngay trên web hoặc điện thoại.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Link
                href={`/exam?id=${encodeURIComponent(savedExamId)}&ca=${selectedCa}`}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0f2d22] hover:bg-[#184232] text-white text-xs sm:text-sm font-bold shadow-xs transition"
              >
                <PlayCircle className="w-4 h-4 text-amber-400" />
                <span>Vào làm bài ngay</span>
              </Link>
              <Link
                href="/"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300 text-xs sm:text-sm font-bold transition"
              >
                <BookOpen className="w-4 h-4" />
                <span>Về Thư viện đề</span>
              </Link>
              <button
                type="button"
                onClick={handleResetAll}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs sm:text-sm font-bold transition cursor-pointer"
              >
                <Edit3 className="w-4 h-4" />
                <span>Soạn đề khác</span>
              </button>
            </div>
          </div>
        )}

        {/* Draft restored notice */}
        {draftRestoredAt && !savedExamId && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
            <span className="flex items-center gap-2 font-semibold">
              <Info className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Đã tự động khôi phục bản nháp gần nhất của bạn (lưu lúc {draftRestoredAt}).
              </span>
            </span>
            <button
              type="button"
              onClick={handleResetAll}
              className="font-bold text-amber-900 underline hover:text-amber-700 cursor-pointer"
            >
              Xóa nháp để soạn mới
            </button>
          </div>
        )}

        {saveError && (
          <div className="bg-red-50 border border-red-300 rounded-2xl px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-red-800">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span>{saveError}</span>
          </div>
        )}

        {/* BƯỚC 1: Chọn mã đề & Thông tin đề thi */}
        <section className="bg-white border border-slate-200/90 rounded-3xl p-4 sm:p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-[#0f2d22]">
                1. Chọn mã đề thi & Thông tin cơ bản
              </h2>
              <p className="text-xs text-slate-500">
                Hệ thống tự tạo sẵn khung câu hỏi đúng cấu trúc chuẩn của Bộ Công An cho từng mã đề.
              </p>
            </div>

            {/* Starter Mode Switcher */}
            <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs">
              <button
                type="button"
                onClick={() => handleApplyStarterMode('full')}
                className={`px-2.5 py-1.5 rounded-lg font-bold transition cursor-pointer ${
                  starterMode === 'full'
                    ? 'bg-white text-[#0f2d22] shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Khung chuẩn ({meta.expectedQuestions} câu)
              </button>
              <button
                type="button"
                onClick={() => handleApplyStarterMode('quick')}
                className={`px-2.5 py-1.5 rounded-lg font-bold transition cursor-pointer ${
                  starterMode === 'quick'
                    ? 'bg-white text-[#0f2d22] shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Khung gọn (10 câu)
              </button>
            </div>
          </div>

          {/* 4 Cards CA1 - CA4 */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
            {PAPER_CODES.map((code) => {
              const item = PAPER_META[code];
              const isSelected = selectedCa === code;
              const shortCount = item.expectedQuestions - item.mcqUntil;

              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => handleSelectCa(code)}
                  className={`text-left p-3.5 sm:p-4 rounded-2xl border-2 transition cursor-pointer flex flex-col justify-between gap-2 ${
                    isSelected
                      ? 'border-[#0f2d22] bg-emerald-50/70 shadow-sm ring-1 ring-[#0f2d22]/20'
                      : 'border-slate-200 bg-slate-50/50 hover:border-slate-300 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-lg text-xs font-black tracking-wide ${
                        isSelected
                          ? 'bg-[#0f2d22] text-amber-400'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {code}
                    </span>
                    <span className="text-[11px] font-bold text-slate-500">
                      {item.expectedQuestions} câu
                    </span>
                  </div>
                  <div>
                    <div className="font-extrabold text-sm text-[#0f2d22] leading-snug">
                      {item.subject}
                    </div>
                    <div className="text-[11px] text-slate-600 mt-0.5">
                      {item.mcqUntil} trắc nghiệm + {shortCount} trả lời ngắn
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Metadata Inputs */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 pt-1">
            <div className="md:col-span-8 space-y-1.5">
              <label
                htmlFor="manual-exam-title"
                className="block text-xs font-bold text-slate-700"
              >
                Tên đề thi <span className="text-red-600">*</span>
              </label>
              <input
                id="manual-exam-title"
                type="text"
                value={examData.title || ''}
                onChange={(e) =>
                  handleExamDataChange({
                    ...examData,
                    title: e.target.value,
                    examTitle: e.target.value,
                  })
                }
                placeholder={`VD: Đề thi thử ${selectedCa} - ${meta.subject} năm 2026`}
                className="w-full bg-slate-50/80 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#0f2d22] focus:bg-white transition"
              />
            </div>

            <div className="md:col-span-4 space-y-1.5">
              <label
                htmlFor="manual-exam-duration"
                className="block text-xs font-bold text-slate-700"
              >
                Thời gian làm bài (phút) <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <Clock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="manual-exam-duration"
                  type="number"
                  min={15}
                  max={300}
                  value={examData.durationMinutes ?? 150}
                  onChange={(e) =>
                    handleExamDataChange({
                      ...examData,
                      durationMinutes: Number.parseInt(e.target.value || '0', 10),
                    })
                  }
                  className="w-full bg-slate-50/80 border border-slate-300 rounded-xl pl-9 pr-3.5 py-2.5 text-sm font-bold text-slate-800 focus:outline-none focus:border-[#0f2d22] focus:bg-white transition"
                />
              </div>
            </div>
          </div>

          {/* Admin-only visibility switch */}
          {isAdmin && (
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                  <Shield className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-extrabold text-slate-800">
                    Chế độ hiển thị (Quyền Quản trị viên)
                  </div>
                  <div className="text-[11px] text-slate-600">
                    {isPublic
                      ? 'Đề sẽ xuất hiện công khai trong Ngân hàng đề chung cho toàn bộ thí sinh.'
                      : 'Đề chỉ hiển thị trong Kho đề cá nhân của bạn.'}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsPublic(false)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    !isPublic
                      ? 'bg-[#0f2d22] text-white'
                      : 'bg-white border border-slate-300 text-slate-700'
                  }`}
                >
                  Riêng tư
                </button>
                <button
                  type="button"
                  onClick={() => setIsPublic(true)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    isPublic
                      ? 'bg-emerald-700 text-white'
                      : 'bg-white border border-slate-300 text-slate-700'
                  }`}
                >
                  Công khai
                </button>
              </div>
            </div>
          )}
        </section>

        {/* BƯỚC 2A: Dán nhanh văn bản đề thi (Collapsible) */}
        <section className="bg-white border border-slate-200/90 rounded-3xl p-4 sm:p-6 shadow-sm space-y-3">
          <div
            onClick={() => setShowQuickPaste(!showQuickPaste)}
            className="flex items-center justify-between gap-3 cursor-pointer select-none"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-[#0f2d22]">
                  Dán nhanh nội dung đề từ Word / PDF (Tùy chọn)
                </h2>
                <p className="text-xs text-slate-500">
                  Copy văn bản nhiều câu cùng lúc, hệ thống tách ngay từng câu hỏi, đáp án A–D và lời giải không cần chờ AI.
                </p>
              </div>
            </div>
            {showQuickPaste ? (
              <ChevronUp className="w-5 h-5 text-slate-400 shrink-0" />
            ) : (
              <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />
            )}
          </div>

          {showQuickPaste && (
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                <div className="space-y-0.5">
                  <div>
                    Định dạng gợi ý: bắt đầu mỗi câu bằng <strong>Câu 1:</strong>, các lựa chọn{' '}
                    <strong>A. B. C. D.</strong>, dòng <strong>Đáp án: A</strong> và{' '}
                    <strong>Lời giải: ...</strong>
                  </div>
                  <div className="text-[11px] text-emerald-800 font-semibold">
                    Đề Toán có công thức? Đặt con trỏ vào chỗ cần chèn rồi bấm ∑ Công thức để gõ trực quan như trên giấy.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setQuickPasteText(getSamplePasteText(selectedCa))}
                  className="font-bold text-[#0f2d22] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1 rounded-lg transition cursor-pointer"
                >
                  Điền ví dụ mẫu
                </button>
              </div>

              <MathRichInput
                rows={7}
                value={quickPasteText}
                onChange={setQuickPasteText}
                placeholder={`Dán nội dung đề ${selectedCa} tại đây...\n\nCâu 1: ...\nA. ...\nB. ...\nC. ...\nD. ...\nĐáp án: A\nLời giải: ...`}
                className="w-full bg-slate-50 border border-slate-300 rounded-2xl p-3.5 text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-[#0f2d22] focus:bg-white transition leading-relaxed"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-slate-500">
                  Các câu trùng số thứ tự sẽ tự cập nhật nội dung mới; các câu khác vẫn được giữ nguyên.
                </div>
                <button
                  type="button"
                  onClick={handleAnalyzePasteText}
                  className="px-4 py-2.5 rounded-xl bg-[#0f2d22] hover:bg-[#184232] text-white text-xs sm:text-sm font-bold transition cursor-pointer inline-flex items-center gap-2 shadow-xs"
                >
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Phân tích & Điền vào đề</span>
                </button>
              </div>

              {parseFeedback && (
                <div
                  className={`p-3.5 rounded-2xl border text-xs space-y-1.5 ${
                    parseFeedback.count > 0
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  <div className="font-bold flex items-center gap-1.5">
                    {parseFeedback.count > 0 ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    )}
                    <span>
                      {parseFeedback.count > 0
                        ? `Đã phân tích và điền ${parseFeedback.count} câu hỏi vào đề bên dưới.`
                        : 'Chưa tách được câu hỏi nào từ văn bản vừa dán.'}
                    </span>
                  </div>
                  {parseFeedback.warnings.length > 0 && (
                    <ul className="list-disc list-inside space-y-0.5 pl-1 text-[11px] sm:text-xs">
                      {parseFeedback.warnings.map((w, i) => (
                        <li key={i}>{w}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          )}
        </section>

        {/* BƯỚC 2B: Bộ soạn thảo chi tiết dùng chung ParsedExamPreview */}
        <div id="manual-exam-questions">
          <ParsedExamPreview
            data={examData}
            onChange={handleExamDataChange}
            allowStructureEdit
          />
        </div>
      </main>

      {/* Sticky Bottom Action Bar (Mobile & Desktop) */}
      <div className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_20px_rgba(15,45,34,0.08)]">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-extrabold text-[#0f2d22] bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
              {selectedCa} &bull; {totalQuestions} câu
            </span>
            {missingAnswersCount > 0 ? (
              <span className="font-bold text-amber-800 bg-amber-50 border border-amber-300 px-2.5 py-1 rounded-lg flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                <span>Thiếu {missingAnswersCount} đáp án</span>
              </span>
            ) : (
              <span className="font-bold text-emerald-800 bg-emerald-50 border border-emerald-300 px-2.5 py-1 rounded-lg flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Đủ đáp án</span>
              </span>
            )}
            {lastDraftSavedAt && (
              <span className="text-[11px] text-slate-500 hidden sm:inline">
                &bull; Tự lưu nháp lúc {lastDraftSavedAt}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Link
              href="/import"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload tệp AI</span>
            </Link>
            <button
              type="button"
              disabled={isSaving}
              onClick={handleSaveExam}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0f2d22] hover:bg-[#184232] disabled:opacity-60 text-white text-sm font-extrabold shadow-sm transition cursor-pointer"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                  <span>Đang lưu đề thi...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 text-amber-400" />
                  <span>
                    {savedExamId ? 'Cập nhật đề thi' : 'Kiểm tra & Lưu đề thi'}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ManualImportPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f4f6f5] flex items-center justify-center p-4">
          <Loader2 className="w-8 h-8 animate-spin text-[#0f2d22]" />
        </div>
      }
    >
      <ManualExamContent />
    </Suspense>
  );
}
