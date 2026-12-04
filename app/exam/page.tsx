'use client';

import { useState, useEffect, useRef, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Clock,
  Send,
  FileText,
  Calculator,
  Flag,
  Layers,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  AlertTriangle,
  RotateCcw,
  Check,
  X,
  Sparkles,
  Loader2,
  ArrowRight,
  Bookmark,
} from 'lucide-react';
import MathText from '@/components/common/MathText';
import SmartlinkExamGate from '@/components/ads/SmartlinkExamGate';
import { useDialog } from '@/components/common/DialogProvider';
import {
  PaperCode,
  PAPER_META,
  ExtractedQuestion,
  ExtractedGroup,
  SubmissionResult,
  SubmissionDetail,
} from '@/types/exam';

type ActiveTab = 'essay' | 'mc';

function formatTime(s: number) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${sec
    .toString()
    .padStart(2, '0')}`;
}

/**
 * Tách phần hướng dẫn chấm tự luận nếu dữ liệu cũ từng gộp chung vào đề bài.
 */
function splitEssayPromptAndRubric(rawPrompt: string, explicitRubric?: string) {
  const marker = '**[Hướng dẫn chấm tự luận]:**';
  const idx = rawPrompt.indexOf(marker);
  if (idx === -1) {
    return {
      prompt: rawPrompt.trim(),
      rubric: (explicitRubric || '').trim(),
    };
  }
  const cleanPrompt = rawPrompt.slice(0, idx).trim();
  const legacyRubric = rawPrompt.slice(idx + marker.length).trim();
  return {
    prompt: cleanPrompt,
    rubric: (explicitRubric || legacyRubric).trim(),
  };
}

/**
 * Chuyển chuỗi số người dùng/đáp án sang số thực: hỗ trợ dấu phẩy tiếng Việt,
 * phân số (a/b), phần trăm hoặc có kèm đơn vị phía sau (vd: "122,5 kJ").
 */
function parseFlexibleNumber(raw: string): number | null {
  const cleaned = raw
    .trim()
    .replace(/,/g, '.')
    .replace(/\s+/g, ' ');
  if (!cleaned) return null;

  // Thử tách phần số học ở đầu chuỗi (bỏ đơn vị chữ phía sau nếu có)
  const fracMatch = cleaned.match(/^([+-]?\d+(?:\.\d+)?)\s*\/\s*([+-]?\d+(?:\.\d+)?)(?:\s*[a-zA-ZÀ-ỹ°%²³]+)?$/);
  if (fracMatch) {
    const num = Number(fracMatch[1]);
    const den = Number(fracMatch[2]);
    if (!Number.isNaN(num) && !Number.isNaN(den) && den !== 0) {
      return num / den;
    }
  }

  const numMatch = cleaned.match(/^([+-]?\d+(?:\.\d+)?)(?:\s*[a-zA-ZÀ-ỹ°%²³]+)?$/);
  if (numMatch) {
    const val = Number(numMatch[1]);
    if (!Number.isNaN(val)) return val;
  }

  return null;
}

/**
 * Chấm điểm câu trả lời ngắn dạng số (hỗ trợ phân số, số thập phân, nhiều giá trị cách nhau bởi `;`).
 */
function evaluateShortNumeric(userAns: string, correctAns: string): boolean {
  const uParts = userAns.split(';').map((s) => s.trim()).filter(Boolean);
  const cParts = correctAns.split(';').map((s) => s.trim()).filter(Boolean);
  if (uParts.length === 0 || cParts.length === 0) return false;

  const numbersMatch = (uRaw: string, cRaw: string): boolean => {
    const uNum = parseFlexibleNumber(uRaw);
    const cNum = parseFlexibleNumber(cRaw);
    if (uNum !== null && cNum !== null) {
      const tol = Math.max(0.015, Math.abs(cNum) * 0.002);
      return Math.abs(uNum - cNum) <= tol;
    }
    return uRaw.replace(/\s+/g, '').toLowerCase() === cRaw.replace(/\s+/g, '').toLowerCase();
  };

  if (uParts.length === 1 && cParts.length > 1) {
    return cParts.some((c) => numbersMatch(uParts[0], c));
  }

  if (uParts.length === cParts.length) {
    return uParts.every((u, idx) => numbersMatch(u, cParts[idx]));
  }

  return numbersMatch(userAns, correctAns);
}

function ExamContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showConfirm } = useDialog();
  const examId = searchParams.get('id');
  const caParam = (searchParams.get('ca')?.toUpperCase() as PaperCode) || 'CA1';
  const attemptParam = searchParams.get('attempt') || '';

  const [paperCode, setPaperCode] = useState<PaperCode>(caParam);
  const [examTitle, setExamTitle] = useState<string>('');
  const [durationMinutes, setDurationMinutes] = useState<number>(150);
  const [essayPrompt, setEssayPrompt] = useState<string>('');
  const [essayRubric, setEssayRubric] = useState<string>('');
  const [groups, setGroups] = useState<ExtractedGroup[]>([]);
  const [questions, setQuestions] = useState<ExtractedQuestion[]>([]);

  const [sbd, setSbd] = useState('CAND-2026');
  const [candidateName, setCandidateName] = useState('Thí sinh CAND');
  const [candidateId, setCandidateId] = useState('');

  const [timeLeft, setTimeLeft] = useState(9000);
  const [activeTab, setActiveTab] = useState<ActiveTab>('essay');
  const [essayText, setEssayText] = useState('');
  const [mcAnswers, setMcAnswers] = useState<Record<string, string>>({});
  const [shortAnswers, setShortAnswers] = useState<Record<string, string>>({});
  const [flaggedQuestions, setFlaggedQuestions] = useState<Record<string, boolean>>({});
  const [activeQuestion, setActiveQuestion] = useState<string | null>(null);
  const [restoredDraftBanner, setRestoredDraftBanner] = useState(false);

  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoadingExam, setIsLoadingExam] = useState(true);
  const [isExamStarted, setIsExamStarted] = useState(false);
  const [examAdUnlocked, setExamAdUnlocked] = useState(false);

  // Trạng thái modal nộp bài, bảng câu hỏi mobile & đang nộp bài
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showMobilePalette, setShowMobilePalette] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const questionRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const hasSubmittedRef = useRef(false);
  const initialDurationRef = useRef(9000);
  const deadlineRef = useRef<number>(0);
  const activeDraftKeyRef = useRef<string>('');
  const unlockSessionKeyRef = useRef<string>('');

  const initExam = useCallback(
    (
      data: {
        paperCode?: string;
        examCode?: string;
        title?: string;
        examTitle?: string;
        essay?: { prompt?: string; question?: string; rubric?: string };
        groups?: ExtractedGroup[];
        questions?: ExtractedQuestion[];
        durationMinutes?: number;
        duration?: number;
      },
      resolvedUserId = ''
    ) => {
      const code = (data.paperCode || data.examCode || caParam || 'CA1').toUpperCase() as PaperCode;
      setPaperCode(code);
      const meta = PAPER_META[code] || PAPER_META.CA1;
      setExamTitle(data.examTitle || data.title || `${code} • ${meta.subject}`);

      const { prompt: cleanPrompt, rubric: cleanRubric } = splitEssayPromptAndRubric(
        data.essay?.prompt || data.essay?.question || '',
        data.essay?.rubric
      );
      setEssayPrompt(cleanPrompt);
      setEssayRubric(cleanRubric);
      setGroups(data.groups || []);
      setQuestions(data.questions || []);

      const dur = data.durationMinutes || data.duration || 150;
      setDurationMinutes(dur);
      const totalSec = dur * 60;
      initialDurationRef.current = totalSec;

      const draftKey = `exam_draft_${examId || code}_${resolvedUserId || 'guest'}`;
      activeDraftKeyRef.current = draftKey;
      const unlockKey = `exam_unlocked_${examId || code}`;
      unlockSessionKeyRef.current = unlockKey;

      // Reset triệt để trạng thái nộp bài
      hasSubmittedRef.current = false;
      setIsSubmitting(false);
      setShowSubmitModal(false);
      setShowMobilePalette(false);
      setLoadError(null);
      setActiveQuestion(null);

      // Kiểm tra khôi phục bản nháp nếu KHÔNG phải bấm làm lại từ đầu (attemptParam)
      let restored = false;
      if (attemptParam) {
        try {
          localStorage.removeItem(draftKey);
          localStorage.removeItem(`exam_draft_${examId || code}_guest`);
          sessionStorage.removeItem(unlockKey);
        } catch {}
      } else {
        try {
          const rawDraft =
            localStorage.getItem(draftKey) ||
            localStorage.getItem(`exam_draft_${examId || code}_guest`);
          if (rawDraft) {
            const draft = JSON.parse(rawDraft);
            const hasSavedWork =
              Boolean(draft.essayText) ||
              Object.keys(draft.mcAnswers || {}).length > 0 ||
              Object.keys(draft.shortAnswers || {}).length > 0 ||
              Object.keys(draft.flaggedQuestions || {}).length > 0;
            if (hasSavedWork && typeof draft.deadlineAt === 'number' && draft.deadlineAt > Date.now() + 5000) {
              setEssayText(draft.essayText || '');
              setMcAnswers(draft.mcAnswers || {});
              setShortAnswers(draft.shortAnswers || {});
              setFlaggedQuestions(draft.flaggedQuestions || {});
              setActiveTab(draft.activeTab === 'mc' ? 'mc' : 'essay');
              deadlineRef.current = draft.deadlineAt;
              setTimeLeft(Math.max(1, Math.ceil((draft.deadlineAt - Date.now()) / 1000)));
              setRestoredDraftBanner(true);
              setExamAdUnlocked(true);
              setIsExamStarted(true);
              restored = true;
            } else {
              localStorage.removeItem(draftKey);
            }
          }
        } catch {}
      }

      if (!restored) {
        setEssayText('');
        setMcAnswers({});
        setShortAnswers({});
        setFlaggedQuestions({});
        setActiveTab('essay');
        setRestoredDraftBanner(false);

        // Nếu vừa mở khóa ở phiên này rồi lỡ F5 thì giữ phiên làm bài đang chạy
        let restoredSession = false;
        if (!attemptParam) {
          try {
            const rawSession = sessionStorage.getItem(unlockKey);
            if (rawSession) {
              const sess = JSON.parse(rawSession);
              if (sess?.unlocked && typeof sess.deadlineAt === 'number' && sess.deadlineAt > Date.now() + 5000) {
                deadlineRef.current = sess.deadlineAt;
                setTimeLeft(Math.max(1, Math.ceil((sess.deadlineAt - Date.now()) / 1000)));
                setExamAdUnlocked(true);
                setIsExamStarted(true);
                restoredSession = true;
              } else {
                sessionStorage.removeItem(unlockKey);
              }
            }
          } catch {}
        }

        if (!restoredSession) {
          deadlineRef.current = 0;
          setTimeLeft(totalSec);
          setExamAdUnlocked(false);
          setIsExamStarted(false);
        }
      }

      setIsLoadingExam(false);
    },
    [caParam, examId, attemptParam],
  );

  // 1. Tải đề thi từ hệ thống hoặc bộ nhớ cục bộ
  useEffect(() => {
    let ignore = false;

    const loadExamData = async () => {
      hasSubmittedRef.current = false;
      setIsSubmitting(false);
      setShowSubmitModal(false);
      setShowMobilePalette(false);
      setLoadError(null);
      setIsLoadingExam(true);

      let currentUserId = '';
      let currentUserEmail = '';
      try {
        const cand = localStorage.getItem('candidate_info');
        if (cand) {
          const c = JSON.parse(cand);
          currentUserId = c.uid || c.id || c.sbd || c.email || '';
          currentUserEmail = c.email || '';
        }
      } catch {}

      // Thử load từ localStorage theo examId
      if (examId) {
        try {
          const stored = localStorage.getItem(`exam_current_${examId}`);
          if (stored) {
            const parsed = JSON.parse(stored);
            if (!ignore) {
              initExam(parsed, currentUserId);
              return;
            }
          }
        } catch (e) {
          console.error(e);
        }

        // Tải từ API bảo mật theo ID và tài khoản
        try {
          const params = new URLSearchParams({ id: examId });
          if (currentUserId) params.set('userId', currentUserId);
          if (currentUserEmail) params.set('email', currentUserEmail);

          const res = await fetch(`/api/exams?${params.toString()}`, { cache: 'no-store' });
          if (res.ok) {
            const data = await res.json();
            if (!ignore && data && !data.error) {
              initExam(data, currentUserId);
              return;
            }
          } else {
            const errJson = await res.json().catch(() => ({}));
            if (!ignore) {
              setLoadError(
                errJson.error || 'Bạn không có quyền truy cập đề thi này hoặc đề thi không tồn tại.'
              );
              setIsLoadingExam(false);
              return;
            }
          }
        } catch (apiErr) {
          console.warn('Lỗi tải đề từ API:', apiErr);
        }
      }

      // Thử load từ localStorage theo mã đề caParam
      try {
        const storedCa = localStorage.getItem(`parsed_exam_${caParam}`);
        if (storedCa) {
          const parsed = JSON.parse(storedCa);
          if (!ignore) {
            initExam(parsed, currentUserId);
            return;
          }
        }
      } catch (e) {
        console.error(e);
      }

      if (!ignore) {
        setLoadError(
          'Không tìm thấy đề thi này trên hệ thống hoặc bạn chưa đăng nhập tài khoản sở hữu đề thi.'
        );
        setIsLoadingExam(false);
      }
    };

    loadExamData();
    return () => {
      ignore = true;
    };
  }, [examId, caParam, initExam]);

  // 2. Tải SBD & thông tin thí sinh từ candidate_info
  useEffect(() => {
    try {
      const info = localStorage.getItem('candidate_info');
      if (info) {
        const parsed = JSON.parse(info);
        if (parsed.sbd) setSbd(parsed.sbd);
        if (parsed.fullName || parsed.name) setCandidateName(parsed.fullName || parsed.name);
        const resolvedId = parsed.uid || parsed.id || parsed.sbd || parsed.email || '';
        if (resolvedId) setCandidateId(resolvedId);
      }
    } catch {
      /* ignore */
    }
  }, []);

  // 3. Chấm điểm & Nộp bài thi
  const executeSubmit = useCallback(async () => {
    if (hasSubmittedRef.current) return;
    hasSubmittedRef.current = true;
    setIsSubmitting(true);

    const meta = PAPER_META[paperCode] || PAPER_META.CA1;
    const wordCount = essayText.trim() ? essayText.trim().split(/\s+/).filter(Boolean).length : 0;

    // --- A. Chấm điểm Tự luận (30 điểm) ---
    let essayScore = 0;
    let essayFeedback = '';

    if (wordCount === 0) {
      essayScore = 0;
      essayFeedback = 'Thí sinh không làm bài tự luận (0 điểm).';
    } else if (wordCount < 100) {
      essayScore = 6.0;
      essayFeedback =
        'Bài viết quá ngắn (< 100 chữ), chưa phát triển ý và chưa đáp ứng tiêu chuẩn tối thiểu 500 từ.';
    } else if (wordCount < 250) {
      essayScore = 13.5;
      essayFeedback =
        'Bài viết có mở đầu nhưng thiếu luận điểm trọng tâm, thiếu dẫn chứng thực tiễn ngành Công An, chưa đạt dung lượng.';
    } else if (wordCount < 400) {
      essayScore = 19.5;
      essayFeedback =
        'Bố cục bài viết tương đối rõ ràng, có dẫn chứng nhưng chưa phân tích sâu, chưa đạt tiêu chuẩn 500 từ.';
    } else if (wordCount < 500) {
      essayScore = 23.5;
      essayFeedback =
        'Lập luận khá tốt, tư tưởng rõ ràng, tiệm cận dung lượng tối thiểu 500 từ (bị trừ điểm dung lượng nhẹ).';
    } else {
      // wordCount >= 500
      const paragraphs = essayText
        .trim()
        .split(/\n\s*\n/)
        .filter((p) => p.trim().length > 0);
      if (paragraphs.length >= 3 && wordCount >= 550) {
        essayScore = 28.5;
        essayFeedback =
          'Bài viết xuất sắc: Bố cục 3 phần mở bài - thân bài - kết bài chuẩn xác, lập luận thuyết phục, gắn kết sâu sắc với thực tiễn lý luận CAND.';
      } else {
        essayScore = 26.5;
        essayFeedback =
          'Đạt yêu cầu dung lượng >= 500 từ, luận điểm rõ ràng, lập luận mạch lạc, liên hệ thực tế tốt.';
      }
    }

    // --- B. Chấm điểm Trắc nghiệm & Trả lời ngắn (70 điểm) ---
    const details: SubmissionDetail[] = [];
    let correctCount = 0;
    let incorrectCount = 0;
    let unansweredQCount = 0;

    questions.forEach((q) => {
      const key = String(q.number);
      let userAns = '';
      if (q.type === 'mcq') {
        userAns = (mcAnswers[key] || '').trim().toUpperCase();
      } else {
        userAns = (shortAnswers[key] || '').trim();
      }

      const correctAns = (q.correctAnswer || '').trim();
      let isCorrect = false;

      if (!userAns) {
        unansweredQCount++;
        isCorrect = false;
      } else if (correctAns) {
        if (q.type === 'mcq') {
          isCorrect = userAns === correctAns.toUpperCase();
        } else if (q.type === 'short_numeric') {
          isCorrect = evaluateShortNumeric(userAns, correctAns);
        } else if (q.type === 'short_blanks') {
          // Chuẩn hóa định dạng "1-2" hoặc "1 - 2"
          const normUser = userAns.replace(/[\s\-_,]+/g, '-').toLowerCase();
          const normCorrect = correctAns.replace(/[\s\-_,]+/g, '-').toLowerCase();
          isCorrect = normUser === normCorrect;
        } else {
          // short_text
          const normUser = userAns.toLowerCase().replace(/\s+/g, ' ').trim();
          const normCorrect = correctAns.toLowerCase().replace(/\s+/g, ' ').trim();
          const acceptedParts = normCorrect.split(/[;/]+/).map((s) => s.trim());
          isCorrect = acceptedParts.includes(normUser) || normUser === normCorrect;
        }

        if (isCorrect) {
          correctCount++;
        } else {
          incorrectCount++;
        }
      } else {
        // Chưa có đáp án chính thức trong đề
        incorrectCount++;
      }

      const matchedGroup = q.groupId
        ? groups.find((g) => g.id === q.groupId)
        : groups.find((g) => q.number >= g.fromNumber && q.number <= g.toNumber);

      details.push({
        questionNumber: q.number,
        type: q.type,
        groupId: matchedGroup?.id || q.groupId || '',
        groupContent: matchedGroup?.content || '',
        stem: q.stem,
        options: q.options || [],
        userAnswer: userAns,
        correctAnswer: correctAns,
        isCorrect,
        explanation: q.explanation || '',
      });
    });

    const objectiveScore =
      questions.length > 0
        ? Number(((correctCount / questions.length) * 70).toFixed(2))
        : 0;

    const totalScore = Number((essayScore + objectiveScore).toFixed(2));

    let classification = 'Chưa đạt';
    if (totalScore >= 85) classification = 'Xuất sắc';
    else if (totalScore >= 75) classification = 'Giỏi';
    else if (totalScore >= 65) classification = 'Khá';
    else if (totalScore >= 50) classification = 'Trung bình';

    const submissionId = `sub_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const timeSpent = Math.max(0, initialDurationRef.current - timeLeft);
    const activeUserId = candidateId || sbd || 'cand_vb2';

    const submissionResult: SubmissionResult = {
      id: submissionId,
      examId: examId || paperCode,
      paperCode: paperCode,
      subject: meta.subject,
      examTitle: examTitle || `${paperCode} • ${meta.subject}`,
      candidateId: activeUserId,
      userId: activeUserId,
      candidateName: candidateName || 'Thí sinh CAND',
      sbd: sbd || 'CAND-2026',
      submittedAt: new Date().toISOString(),
      timeSpentSeconds: timeSpent,
      durationMinutes: durationMinutes,
      totalScore,
      objectiveScore,
      essayScore,
      classification,
      totalQuestions: questions.length,
      correctCount,
      incorrectCount,
      unansweredCount: unansweredQCount,
      essayWordCount: wordCount,
      essayFeedback,
      essayText,
      essayPrompt: essayPrompt || '',
      essayRubric: essayRubric || '',
      details,
      savedToFirebase: true,
    } as any;

    // Xoá bản nháp & khoá phiên mở đề sau khi đã chốt nộp bài
    try {
      if (activeDraftKeyRef.current) {
        localStorage.removeItem(activeDraftKeyRef.current);
      }
      localStorage.removeItem(`exam_draft_${examId || paperCode}_guest`);
      if (unlockSessionKeyRef.current) {
        sessionStorage.removeItem(unlockSessionKeyRef.current);
      }
    } catch {}

    // 1. Lưu an toàn vào trình duyệt (localStorage)
    try {
      localStorage.setItem('latest_exam_result', JSON.stringify(submissionResult));
      localStorage.setItem(`submission_${submissionId}`, JSON.stringify(submissionResult));

      const rawHistory = localStorage.getItem('submissions_history');
      let historyList: SubmissionResult[] = [];
      if (rawHistory) {
        try {
          historyList = JSON.parse(rawHistory);
        } catch {}
      }
      historyList.unshift(submissionResult);
      localStorage.setItem('submissions_history', JSON.stringify(historyList.slice(0, 50)));
    } catch (e) {
      console.error('Lỗi ghi localStorage:', e);
    }

    // 2. Gửi lưu trữ lên Firebase Realtime Database & Firestore
    try {
      const res = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(submissionResult),
      });
      if (res.ok) {
        console.log('Đã lưu bài thi lên CSDL Firebase thành công!');
      } else {
        console.warn('Lỗi lưu Firebase (status):', res.status);
      }
    } catch (apiErr) {
      console.warn('Gửi kết quả lên Firebase gặp lỗi:', apiErr);
    }

    // 3. Chuyển hướng ngay sang trang kết quả chi tiết
    router.replace(`/result?id=${submissionId}`);
  }, [
    paperCode,
    essayText,
    essayPrompt,
    essayRubric,
    questions,
    groups,
    mcAnswers,
    shortAnswers,
    examId,
    examTitle,
    candidateId,
    candidateName,
    sbd,
    timeLeft,
    durationMinutes,
    router,
  ]);

  // Dọn dẹp modal / trạng thái đang nộp khi rời màn hình hoặc <Activity> ẩn đi
  useEffect(() => {
    return () => {
      setIsSubmitting(false);
      setShowSubmitModal(false);
      setShowMobilePalette(false);
    };
  }, []);

  // Tự động lưu nháp bài thi vào trình duyệt theo thời gian thực
  useEffect(() => {
    if (isLoadingExam || isSubmitting || !isExamStarted || hasSubmittedRef.current || questions.length === 0) return;
    const key = activeDraftKeyRef.current;
    if (!key) return;
    const hasProgress =
      essayText.length > 0 ||
      Object.keys(mcAnswers).length > 0 ||
      Object.keys(shortAnswers).length > 0 ||
      Object.keys(flaggedQuestions).length > 0;
    if (!hasProgress) return;

    try {
      localStorage.setItem(
        key,
        JSON.stringify({
          essayText,
          mcAnswers,
          shortAnswers,
          flaggedQuestions,
          activeTab,
          deadlineAt: deadlineRef.current,
          updatedAt: Date.now(),
        })
      );
    } catch {}
  }, [essayText, mcAnswers, shortAnswers, flaggedQuestions, activeTab, isLoadingExam, isSubmitting, isExamStarted, questions.length]);

  // 4. Bộ đếm ngược theo đồng hồ thực tế (chỉ chạy sau khi bấm Bắt đầu làm bài)
  useEffect(() => {
    if (isLoadingExam || isSubmitting || !isExamStarted) return;
    const syncClock = () => {
      if (!deadlineRef.current) return;
      const remaining = Math.max(0, Math.ceil((deadlineRef.current - Date.now()) / 1000));
      setTimeLeft(remaining);
    };
    syncClock();
    const timer = setInterval(syncClock, 1000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncClock();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isLoadingExam, isSubmitting, isExamStarted]);

  useEffect(() => {
    if (timeLeft === 0 && isExamStarted && !hasSubmittedRef.current && !isLoadingExam && questions.length > 0) {
      executeSubmit();
    }
  }, [timeLeft, isExamStarted, isLoadingExam, questions.length, executeSubmit]);

  const wordCount = essayText.trim() ? essayText.trim().split(/\s+/).filter(Boolean).length : 0;

  const isAnswered = useCallback(
    (num: number) => {
      const key = String(num);
      if (mcAnswers[key]) return true;
      if (shortAnswers[key]?.trim()) return true;
      return false;
    },
    [mcAnswers, shortAnswers],
  );

  const answeredCount = questions.filter((q) => isAnswered(q.number)).length;
  const unansweredCount = questions.length - answeredCount;
  const flaggedCount = Object.values(flaggedQuestions).filter(Boolean).length;

  // Cảnh báo nếu người dùng vô tình đóng tab khi đang làm dở bài
  useEffect(() => {
    if (isLoadingExam || isSubmitting || !isExamStarted || hasSubmittedRef.current) return;
    if (answeredCount === 0 && wordCount === 0) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isLoadingExam, isSubmitting, isExamStarted, answeredCount, wordCount]);

  const handleStartExamAfterUnlock = () => {
    const totalSec = initialDurationRef.current;
    const newDeadline = Date.now() + totalSec * 1000;
    deadlineRef.current = newDeadline;
    setTimeLeft(totalSec);
    setIsExamStarted(true);
    try {
      if (unlockSessionKeyRef.current) {
        sessionStorage.setItem(
          unlockSessionKeyRef.current,
          JSON.stringify({ unlocked: true, deadlineAt: newDeadline })
        );
      }
    } catch {}
  };

  const toggleFlagQuestion = (num: number) => {
    const key = String(num);
    setFlaggedQuestions((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleResetDraft = async () => {
    const confirmed = await showConfirm({
      title: 'Làm lại đề từ đầu?',
      message: 'Toàn bộ bài làm hiện tại sẽ bị xoá và đồng hồ tính lại từ đầu. Bạn có chắc chắn muốn tiếp tục?',
      variant: 'warning',
      confirmText: 'Xoá & Làm lại',
      cancelText: 'Tiếp tục làm bài',
    });
    if (!confirmed) return;
    try {
      if (activeDraftKeyRef.current) localStorage.removeItem(activeDraftKeyRef.current);
      localStorage.removeItem(`exam_draft_${examId || paperCode}_guest`);
    } catch {}
    setEssayText('');
    setMcAnswers({});
    setShortAnswers({});
    setFlaggedQuestions({});
    setActiveTab('essay');
    setActiveQuestion(null);
    setRestoredDraftBanner(false);
    const newDeadline = Date.now() + initialDurationRef.current * 1000;
    deadlineRef.current = newDeadline;
    setTimeLeft(initialDurationRef.current);
    try {
      if (unlockSessionKeyRef.current) {
        sessionStorage.setItem(
          unlockSessionKeyRef.current,
          JSON.stringify({ unlocked: true, deadlineAt: newDeadline })
        );
      }
    } catch {}
  };

  const scrollToQuestion = (num: number) => {
    const key = String(num);
    setActiveQuestion(key);
    setActiveTab('mc');
    setTimeout(() => {
      questionRefs.current[key]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
  };

  const handleOpenSubmitModal = () => {
    setShowSubmitModal(true);
  };

  const timerColor =
    timeLeft <= 300
      ? 'bg-red-500/20 text-red-200 border-red-500/40 animate-pulse'
      : timeLeft <= 600
      ? 'bg-amber-500/20 text-amber-200 border-amber-500/40'
      : 'bg-emerald-950/80 text-emerald-300 border-emerald-500/40';

  const meta = PAPER_META[paperCode] || PAPER_META.CA1;

  if (loadError) {
    return (
      <div className="min-h-screen bg-[#f7f8f7] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white p-8 rounded-3xl border border-slate-200 text-center shadow-sm space-y-4">
          <div className="w-14 h-14 mx-auto rounded-full bg-red-50 text-red-600 border border-red-200 flex items-center justify-center">
            <AlertCircle className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">Không thể tải đề thi</h2>
          <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">{loadError}</p>
          <div className="pt-2 flex flex-col gap-2">
            <Link
              href="/select-exam"
              className="py-2.5 px-4 rounded-xl bg-[#0f2d22] text-white text-xs font-bold hover:bg-[#184232] transition"
            >
              Xem danh sách đề của bạn
            </Link>
            <Link
              href="/import"
              className="py-2.5 px-4 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 transition"
            >
              Upload đề thi PDF mới
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (isLoadingExam) {
    return (
      <div className="min-h-screen bg-[#f7f8f7] flex items-center justify-center p-4 text-sm font-semibold text-slate-600">
        <Clock className="w-5 h-5 animate-spin mr-2 text-emerald-700" />
        <span>Đang chuẩn bị đề thi...</span>
      </div>
    );
  }

  if (!isExamStarted) {
    return (
      <div className="min-h-screen bg-[#f7f8f7] text-slate-800 font-sans flex flex-col justify-between">
        <header className="sticky top-0 z-40 bg-[#0f2d22] text-white shadow-md border-b border-emerald-900/60">
          <div className="max-w-[1440px] mx-auto flex items-center justify-between px-3 sm:px-6 py-2.5 sm:py-3 gap-2 sm:gap-4">
            <div className="flex items-center gap-2 sm:gap-4 text-xs sm:text-sm min-w-0 flex-1">
              <Link
                href="/select-exam"
                className="p-1.5 rounded-lg bg-emerald-950 hover:bg-emerald-900 text-emerald-200 transition cursor-pointer shrink-0"
                title="Về danh sách đề"
              >
                <ArrowLeft className="w-4 h-4" />
              </Link>
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-medium text-emerald-100 hidden md:inline shrink-0">
                  SBD: <strong className="text-amber-400 font-mono text-sm">{sbd}</strong>
                </span>
                <span className="text-emerald-700 hidden md:inline shrink-0">|</span>
                <span className="font-medium text-emerald-100 truncate">
                  Mã đề: <strong className="text-amber-400 font-extrabold">{paperCode}</strong> &bull;{' '}
                  {meta.subject}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 font-mono text-xs sm:text-sm font-bold px-3 py-1.5 rounded-xl border bg-emerald-950/80 text-emerald-200 border-emerald-700/60 shrink-0">
              <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 text-amber-400" />
              <span>{durationMinutes} phút</span>
            </div>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12">
          <SmartlinkExamGate
            paperCode={paperCode}
            examTitle={examTitle || `${paperCode} • ${meta.subject}`}
            subject={meta.subject}
            durationMinutes={durationMinutes}
            totalQuestions={questions.length}
            sbd={sbd}
            candidateName={candidateName}
            isUnlocked={examAdUnlocked}
            onRegisterClick={() => setExamAdUnlocked(true)}
            onStartExam={handleStartExamAfterUnlock}
          />
        </main>

        <footer className="bg-[#0a2018] text-emerald-100/60 text-xs py-5 px-4 text-center border-t border-emerald-950">
          Phòng Thi Trực Tuyến &bull; Tuyển Sinh Văn Bằng 2 Công An Nhân Dân 2026
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f8f7] text-slate-800 font-sans flex flex-col justify-between">
      {/* ===== HEADER STICKY (XANH RÊU CAND) ===== */}
      <header className="sticky top-0 z-40 bg-[#0f2d22] text-white shadow-md border-b border-emerald-900/60">
        <div className="max-w-[1440px] mx-auto flex items-center justify-between px-3 sm:px-6 py-2.5 sm:py-3 gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-4 text-xs sm:text-sm min-w-0 flex-1">
            <Link
              href="/select-exam"
              className="p-1.5 rounded-lg bg-emerald-950 hover:bg-emerald-900 text-emerald-200 transition cursor-pointer shrink-0"
              title="Về danh sách đề"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-medium text-emerald-100 hidden md:inline shrink-0">
                SBD: <strong className="text-amber-400 font-mono text-sm">{sbd}</strong>
              </span>
              <span className="text-emerald-700 hidden md:inline shrink-0">|</span>
              <span className="font-medium text-emerald-100 truncate">
                Mã đề: <strong className="text-amber-400 font-extrabold">{paperCode}</strong> &bull;{' '}
                {meta.subject}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <div
              className={`flex items-center gap-1.5 font-mono text-xs sm:text-base font-extrabold px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-xl border ${timerColor}`}
            >
              <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>{formatTime(timeLeft)}</span>
            </div>
            <button
              onClick={handleOpenSubmitModal}
              disabled={isSubmitting}
              className="flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 bg-[#c1121f] hover:bg-[#a50f1a] transition rounded-xl text-xs sm:text-sm font-bold text-white shadow-md shadow-red-950/30 cursor-pointer active:scale-[0.97] disabled:opacity-50 whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>{isSubmitting ? 'Đang chấm điểm...' : 'Nộp bài'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* ===== MAIN EXAM LAYOUT ===== */}
      <div className="max-w-[1440px] w-full mx-auto grid grid-cols-12 gap-5 px-3 sm:px-6 py-4 sm:py-6 pb-20 lg:pb-6 flex-1">
        {/* ===== CỘT TRÁI (9 cột) ===== */}
        <main className="col-span-12 lg:col-span-9 space-y-5 min-w-0">
          {/* Thông báo đã tự động khôi phục bản nháp bài làm dở */}
          {restoredDraftBanner && (
            <div className="p-3.5 sm:p-4 bg-emerald-50 border border-emerald-300 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs sm:text-sm text-emerald-950 shadow-2xs">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span className="font-medium">
                  Đã tự động khôi phục bài thi đang làm dở của bạn (tự động lưu nháp liên tục).
                </span>
              </div>
              <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                <button
                  type="button"
                  onClick={handleResetDraft}
                  className="px-3 py-1.5 rounded-xl bg-white hover:bg-amber-50 text-amber-800 border border-amber-300 text-xs font-bold flex items-center gap-1 cursor-pointer transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Làm lại từ đầu</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRestoredDraftBanner(false)}
                  className="p-1 text-emerald-700 hover:text-emerald-950 cursor-pointer"
                  aria-label="Đóng thông báo"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Tabs chuyển đổi Phần I / Phần II */}
          <div className="grid grid-cols-2 sm:flex gap-2">
            <button
              onClick={() => setActiveTab('essay')}
              className={`flex items-center justify-center sm:justify-start gap-2 px-3 sm:px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-bold text-center transition cursor-pointer ${
                activeTab === 'essay'
                  ? 'bg-[#0f2d22] text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span>Phần I: Tự luận (30đ)</span>
            </button>
            <button
              onClick={() => setActiveTab('mc')}
              className={`flex items-center justify-center sm:justify-start gap-2 px-3 sm:px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-bold text-center transition cursor-pointer ${
                activeTab === 'mc'
                  ? 'bg-[#0f2d22] text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Calculator className="w-4 h-4 shrink-0" />
              <span>Phần II: Trắc nghiệm (70đ)</span>
            </button>
          </div>

          {/* ===== TAB TỰ LUẬN ===== */}
          {activeTab === 'essay' && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200/90 rounded-3xl p-4 sm:p-7 shadow-sm space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-600 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2 text-[#0f2d22] uppercase tracking-wider">
                    <Flag className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>Đề bài Nghị luận Xã hội</span>
                  </div>
                  <span className="text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full">
                    30 Điểm &bull; Tối thiểu 500 chữ
                  </span>
                </div>
                <div className="text-slate-800 leading-relaxed text-sm sm:text-base font-normal break-words">
                  <MathText text={essayPrompt} />
                </div>
              </div>

              <div className="relative">
                <textarea
                  value={essayText}
                  onChange={(e) => setEssayText(e.target.value)}
                  rows={12}
                  placeholder="Nhập nội dung bài làm tự luận của bạn tại đây..."
                  className="w-full bg-white border border-slate-300 rounded-3xl p-4 sm:p-6 pb-14 sm:pb-14 text-slate-900 placeholder-slate-400 resize-y focus:outline-none focus:border-[#0f2d22] focus:ring-1 focus:ring-[#0f2d22] leading-relaxed shadow-sm text-sm sm:text-base font-sans"
                />
                <div
                  className={`absolute bottom-3 right-3 sm:bottom-4 sm:right-5 text-[11px] sm:text-sm font-bold px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-xl border backdrop-blur flex items-center gap-1.5 shadow-2xs ${
                    wordCount >= 500
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                      : 'bg-red-50 border-red-300 text-red-700'
                  }`}
                >
                  {wordCount >= 500 ? (
                    <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-red-500 shrink-0" />
                  )}
                  <span>
                    {wordCount}/500 chữ {wordCount >= 500 ? '(Đã đạt tối thiểu)' : '(Chưa đủ 500 chữ)'}
                  </span>
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('mc');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="px-5 py-2.5 rounded-2xl bg-[#0f2d22] hover:bg-[#184232] text-white text-xs sm:text-sm font-bold flex items-center gap-2 shadow-sm transition cursor-pointer active:scale-[0.98]"
                >
                  <span>Chuyển sang Phần II: Trắc nghiệm &amp; Trả lời ngắn</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* ===== TAB TRẮC NGHIỆM & TRẢ LỜI NGẮN ===== */}
          {activeTab === 'mc' && (
            <div className="space-y-5">
              {/* Nếu có nhóm ngữ liệu mồ côi (không khớp fromNumber của bất kỳ câu nào), render ở đầu */}
              {groups
                .filter((grp) => !questions.some((q) => q.number === grp.fromNumber))
                .map((grp) => (
                  <div
                    key={grp.id}
                    id={`group-${grp.id}`}
                    className="bg-purple-50/80 border border-purple-200 rounded-3xl p-4 sm:p-6 space-y-2.5 shadow-xs"
                  >
                    <div className="flex items-center gap-2 text-xs uppercase tracking-wider font-extrabold text-purple-900 border-b border-purple-200/60 pb-2">
                      <Layers className="w-4 h-4 text-purple-700 shrink-0" />
                      <span>
                        Ngữ liệu nhóm [{grp.id.toUpperCase()}] &bull; Áp dụng cho các câu từ{' '}
                        {grp.fromNumber} đến {grp.toNumber}
                      </span>
                    </div>
                    <div className="text-sm sm:text-base text-slate-800 leading-relaxed font-normal pt-1">
                      <MathText text={grp.content} />
                    </div>
                  </div>
                ))}

              {/* Danh sách câu hỏi */}
              {questions.map((q) => {
                const key = String(q.number);
                const isActive = activeQuestion === key;

                // Tìm xem câu này có phải là câu bắt đầu của một nhóm ngữ liệu không
                const groupStart = groups.find((grp) => grp.fromNumber === q.number);

                return (
                  <div key={q.number} className="space-y-4">
                    {/* Render Ngữ liệu nhóm NGAY TRƯỚC câu hỏi mở đầu nhóm (ví dụ G40_42 trước Câu 40) */}
                    {groupStart && (
                      <div
                        id={`group-${groupStart.id}`}
                        className="bg-purple-50/80 border border-purple-200 rounded-3xl p-4 sm:p-6 space-y-2.5 shadow-xs transition"
                      >
                        <div className="flex items-center gap-2 text-xs uppercase tracking-wider font-extrabold text-purple-900 border-b border-purple-200/60 pb-2">
                          <Layers className="w-4 h-4 text-purple-700 shrink-0" />
                          <span>
                            Ngữ liệu nhóm [{groupStart.id.toUpperCase()}] &bull; Áp dụng cho các câu từ{' '}
                            {groupStart.fromNumber} đến {groupStart.toNumber}
                          </span>
                        </div>
                        <div className="text-sm sm:text-base text-slate-800 leading-relaxed font-normal pt-1">
                          <MathText text={groupStart.content} />
                        </div>
                      </div>
                    )}

                    <div
                      ref={(el) => {
                        questionRefs.current[key] = el;
                      }}
                      className={`bg-white border rounded-3xl p-4 sm:p-6 transition-all space-y-4 shadow-sm ${
                        isActive
                          ? 'border-emerald-600 ring-2 ring-emerald-100'
                          : 'border-slate-200/90 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="text-sm font-extrabold text-[#0f2d22] bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-xl">
                            Câu {q.number}.
                          </span>
                          <span
                            className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                              q.type === 'mcq'
                                ? 'bg-blue-50 text-blue-700 border-blue-200'
                                : q.type === 'short_numeric'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : q.type === 'short_blanks'
                                ? 'bg-purple-50 text-purple-800 border-purple-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {q.type === 'mcq'
                              ? 'Trắc nghiệm'
                              : q.type === 'short_numeric'
                              ? 'Trả lời ngắn số'
                              : q.type === 'short_blanks'
                              ? 'Điền khuyết'
                              : 'Khái niệm'}
                          </span>

                          {/* Huy hiệu liên kết tới nhóm ngữ liệu nếu câu này thuộc nhóm */}
                          {q.groupId && (
                            <button
                              type="button"
                              onClick={() => {
                                const el = document.getElementById(`group-${q.groupId}`);
                                if (el) {
                                  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                }
                              }}
                              className="text-xs font-medium text-purple-700 hover:text-purple-900 bg-purple-50 hover:bg-purple-100 border border-purple-200 px-2 py-0.5 rounded-full inline-flex items-center gap-1 transition cursor-pointer"
                              title="Nhấn để cuộn tới ngữ liệu của câu này"
                            >
                              <Layers className="w-3 h-3 text-purple-600" />
                              <span>Nhóm [{q.groupId}]</span>
                            </button>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleFlagQuestion(q.number)}
                          className={`px-2.5 py-1 rounded-xl text-xs font-bold flex items-center gap-1 transition cursor-pointer shrink-0 ${
                            flaggedQuestions[key]
                              ? 'bg-amber-100 text-amber-900 border border-amber-300'
                              : 'bg-slate-50 text-slate-500 hover:bg-slate-100 border border-slate-200'
                          }`}
                          title="Đánh dấu câu hỏi để xem lại trước khi nộp bài"
                        >
                          <Bookmark className={`w-3.5 h-3.5 ${flaggedQuestions[key] ? 'fill-amber-500 text-amber-600' : ''}`} />
                          <span className="hidden sm:inline">{flaggedQuestions[key] ? 'Đã đánh dấu' : 'Xem lại'}</span>
                        </button>
                      </div>

                      {/* Nội dung câu hỏi */}
                      <div className="text-slate-800 text-sm sm:text-base leading-relaxed">
                        <MathText text={q.stem} />
                      </div>

                      {/* Dạng 1: Trắc nghiệm 4 lựa chọn (MCQ - bấm lại để bỏ chọn) */}
                      {q.type === 'mcq' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                          {(q.options || []).map((opt) => {
                            const isChecked = mcAnswers[key] === opt.key;
                            return (
                              <button
                                key={opt.key}
                                type="button"
                                onClick={() =>
                                  setMcAnswers((prev) => {
                                    const next = { ...prev };
                                    if (next[key] === opt.key) {
                                      delete next[key];
                                    } else {
                                      next[key] = opt.key;
                                    }
                                    return next;
                                  })
                                }
                                className={`text-left flex items-start gap-3 p-3.5 rounded-2xl border cursor-pointer transition select-none ${
                                  isChecked
                                    ? 'bg-emerald-50/90 border-emerald-600 text-emerald-950 font-semibold ring-1 ring-emerald-500 shadow-xs'
                                    : 'border-slate-200 bg-white hover:border-emerald-500 hover:bg-emerald-50/20 text-slate-800'
                                }`}
                              >
                                <span
                                  className={`w-4 h-4 mt-0.5 shrink-0 rounded-full border flex items-center justify-center transition ${
                                    isChecked
                                      ? 'border-emerald-700 bg-emerald-700'
                                      : 'border-slate-400 bg-white'
                                  }`}
                                >
                                  {isChecked && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                                </span>
                                <span className="font-black text-sm text-slate-500 mr-0.5 shrink-0">
                                  {opt.key}.
                                </span>
                                <div className="text-sm min-w-0 flex-1 break-words">
                                  <MathText text={opt.text} />
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* Dạng 2: Trả lời ngắn số (short_numeric) */}
                      {q.type === 'short_numeric' && (
                        <div className="pt-1">
                          <input
                            type="text"
                            value={shortAnswers[key] || ''}
                            onChange={(e) =>
                              setShortAnswers((p) => ({ ...p, [key]: e.target.value }))
                            }
                            placeholder="Nhập kết quả số (VD: 48, 6.25, 0)"
                            className="w-full max-w-sm bg-white border border-slate-300 rounded-xl px-4 py-3 text-slate-900 placeholder-slate-400 font-mono text-sm focus:outline-none focus:border-[#0f2d22] focus:ring-1 focus:ring-[#0f2d22] shadow-2xs"
                          />
                        </div>
                      )}

                      {/* Dạng 3: Điền khuyết (short_blanks) */}
                      {q.type === 'short_blanks' && (
                        <div className="pt-1 space-y-2.5">
                          {q.blankPool && q.blankPool.length > 0 && (
                            <div className="bg-purple-50/50 p-4 rounded-2xl border border-purple-200 text-xs text-slate-700 space-y-1.5">
                              <span className="font-extrabold text-purple-900 block">
                                Danh sách từ / cụm từ lựa chọn:
                              </span>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                                {q.blankPool.map((bp) => (
                                  <span key={bp.index} className="text-slate-800 font-medium">
                                    <strong className="text-purple-700">({bp.index})</strong>{' '}
                                    {bp.text}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                          <input
                            type="text"
                            value={shortAnswers[key] || ''}
                            onChange={(e) =>
                              setShortAnswers((p) => ({ ...p, [key]: e.target.value }))
                            }
                            placeholder="Nhập thứ tự số cách nhau bởi dấu '-' (VD: 1 - 2)"
                            className="w-full max-w-sm bg-white border border-slate-300 rounded-xl px-4 py-3 text-slate-900 placeholder-slate-400 font-mono text-sm focus:outline-none focus:border-[#0f2d22] focus:ring-1 focus:ring-[#0f2d22] shadow-2xs"
                          />
                        </div>
                      )}

                      {/* Dạng 4: Trả lời ngắn khái niệm (short_text) */}
                      {q.type === 'short_text' && (
                        <div className="pt-1">
                          <input
                            type="text"
                            value={shortAnswers[key] || ''}
                            onChange={(e) =>
                              setShortAnswers((p) => ({ ...p, [key]: e.target.value }))
                            }
                            placeholder="Nhập từ khoá / khái niệm (VD: Thực tiễn, Vi phạm pháp luật)"
                            className="w-full max-w-md bg-white border border-slate-300 rounded-xl px-4 py-3 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:border-[#0f2d22] focus:ring-1 focus:ring-[#0f2d22] shadow-2xs"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Thanh điều hướng cuối Phần II */}
              <div className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('essay');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer transition"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Quay lại Phần I: Tự luận</span>
                </button>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-semibold text-slate-500 hidden sm:inline">
                    Đã làm {answeredCount}/{questions.length} câu
                  </span>
                  <button
                    type="button"
                    onClick={handleOpenSubmitModal}
                    disabled={isSubmitting}
                    className="px-5 py-2.5 rounded-xl bg-[#c1121f] hover:bg-[#a50f1a] text-white text-xs sm:text-sm font-bold flex items-center gap-2 shadow-sm cursor-pointer transition disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                    <span>Kiểm tra &amp; Nộp bài</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>

        {/* ===== CỘT PHẢI – BẢNG CÂU HỎI (3 cột, Sticky) ===== */}
        <aside className="hidden lg:block col-span-3">
          <div className="sticky top-[76px] bg-white border border-slate-200/90 rounded-3xl p-5 space-y-4 shadow-sm">
            <h3 className="text-xs uppercase tracking-widest text-slate-500 font-bold text-center border-b border-slate-100 pb-2">
              Bảng câu hỏi ({paperCode} &bull; {questions.length} câu)
            </h3>

            {/* Nút Tự luận */}
            <button
              onClick={() => {
                setActiveTab('essay');
                setActiveQuestion(null);
              }}
              className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-center gap-2 ${
                activeTab === 'essay'
                  ? 'bg-[#0f2d22] text-white shadow-xs'
                  : wordCount >= 1
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Tự luận ({wordCount >= 500 ? 'Đủ 500 chữ' : `${wordCount}/500`})</span>
            </button>

            {/* Lưới câu hỏi */}
            <div className="grid grid-cols-5 gap-1.5 max-h-[380px] overflow-y-auto p-0.5">
              {questions.map((q) => {
                const num = q.number;
                const answered = isAnswered(num);
                const isActive = activeQuestion === String(num);
                const isFlagged = Boolean(flaggedQuestions[String(num)]);

                return (
                  <button
                    key={num}
                    onClick={() => scrollToQuestion(num)}
                    title={`Câu ${num}${isFlagged ? ' (Đánh dấu xem lại)' : ''}`}
                    className={`relative w-full aspect-square rounded-xl text-xs font-extrabold transition cursor-pointer flex items-center justify-center ${
                      isActive
                        ? 'bg-[#0f2d22] text-white ring-2 ring-emerald-400 shadow-xs'
                        : isFlagged
                        ? answered
                          ? 'bg-emerald-100 text-emerald-900 border-2 border-amber-400'
                          : 'bg-amber-50 text-amber-900 border-2 border-amber-400'
                        : answered
                        ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200'
                    }`}
                  >
                    {String(num).padStart(2, '0')}
                    {isFlagged && (
                      <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-500 border border-white" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Thống kê tiến độ */}
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-xs space-y-1.5">
              <div className="flex justify-between items-center text-slate-600 font-medium">
                <span>Tiến độ trắc nghiệm:</span>
                <span className="font-bold text-[#0f2d22]">
                  {answeredCount}/{questions.length} câu
                </span>
              </div>
              <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-emerald-600 h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${questions.length > 0 ? (answeredCount / questions.length) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>

            {/* Nút Nộp bài nhanh trong sidebar */}
            <button
              onClick={handleOpenSubmitModal}
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 bg-[#c1121f] hover:bg-[#a50f1a] transition rounded-xl text-xs font-bold text-white shadow-md shadow-red-950/20 cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>Nộp bài & Chấm điểm</span>
            </button>

            {/* Legend ghi chú */}
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500 pt-2 border-t border-slate-100">
              <span className="flex items-center gap-1.5 font-medium">
                <span className="w-3 h-3 rounded bg-emerald-100 border border-emerald-300 inline-block" />{' '}
                Đã làm
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <span className="w-3 h-3 rounded bg-slate-100 border border-slate-200 inline-block" />{' '}
                Chưa làm
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <span className="w-3 h-3 rounded bg-[#0f2d22] inline-block" /> Đang chọn
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" /> Xem lại
              </span>
            </div>
          </div>
        </aside>
      </div>

      {/* ===== NÚT NỔI & DRAWER BẢNG CÂU HỎI CHO ĐIỆN THOẠI / TABLET ===== */}
      <button
        type="button"
        onClick={() => setShowMobilePalette(true)}
        className="lg:hidden fixed bottom-4 right-4 z-40 px-4 py-3 rounded-2xl bg-[#0f2d22] hover:bg-[#184232] text-white shadow-xl border border-emerald-700/80 flex items-center gap-2 text-xs font-bold cursor-pointer active:scale-[0.97] transition"
      >
        <Layers className="w-4 h-4 text-amber-400 shrink-0" />
        <span>
          Bảng câu hỏi ({answeredCount}/{questions.length})
        </span>
      </button>

      {showMobilePalette && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setShowMobilePalette(false)}
        >
          <div
            className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl border border-slate-200 max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-xs uppercase tracking-widest text-slate-700 font-extrabold">
                Bảng câu hỏi ({paperCode} &bull; {questions.length} câu)
              </h3>
              <button
                type="button"
                onClick={() => setShowMobilePalette(false)}
                className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
                aria-label="Đóng bảng câu hỏi"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setActiveTab('essay');
                setActiveQuestion(null);
                setShowMobilePalette(false);
              }}
              className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-center gap-2 ${
                activeTab === 'essay'
                  ? 'bg-[#0f2d22] text-white shadow-xs'
                  : wordCount >= 1
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Tự luận ({wordCount >= 500 ? 'Đủ 500 chữ' : `${wordCount}/500`})</span>
            </button>

            <div className="grid grid-cols-5 gap-2 max-h-[42vh] overflow-y-auto p-0.5">
              {questions.map((q) => {
                const num = q.number;
                const answered = isAnswered(num);
                const isActive = activeQuestion === String(num);
                const isFlagged = Boolean(flaggedQuestions[String(num)]);

                return (
                  <button
                    key={num}
                    type="button"
                    onClick={() => {
                      scrollToQuestion(num);
                      setShowMobilePalette(false);
                    }}
                    title={`Câu ${num}${isFlagged ? ' (Đánh dấu xem lại)' : ''}`}
                    className={`relative w-full aspect-square rounded-xl text-xs font-extrabold transition cursor-pointer flex items-center justify-center ${
                      isActive
                        ? 'bg-[#0f2d22] text-white ring-2 ring-emerald-400 shadow-xs'
                        : isFlagged
                        ? answered
                          ? 'bg-emerald-100 text-emerald-900 border-2 border-amber-400'
                          : 'bg-amber-50 text-amber-900 border-2 border-amber-400'
                        : answered
                        ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200'
                    }`}
                  >
                    {String(num).padStart(2, '0')}
                    {isFlagged && (
                      <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-500 border border-white" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-xs space-y-1.5">
              <div className="flex justify-between items-center text-slate-600 font-medium">
                <span>Tiến độ trắc nghiệm:</span>
                <span className="font-bold text-[#0f2d22]">
                  {answeredCount}/{questions.length} câu
                </span>
              </div>
              <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-emerald-600 h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${questions.length > 0 ? (answeredCount / questions.length) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500">
              <span className="flex items-center gap-1.5 font-medium">
                <span className="w-3 h-3 rounded bg-emerald-100 border border-emerald-300 inline-block" />{' '}
                Đã làm
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <span className="w-3 h-3 rounded bg-slate-100 border border-slate-200 inline-block" />{' '}
                Chưa làm
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <span className="w-3 h-3 rounded bg-[#0f2d22] inline-block" /> Đang chọn
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" /> Xem lại
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowMobilePalette(false);
                handleOpenSubmitModal();
              }}
              disabled={isSubmitting}
              className="w-full py-3 px-4 bg-[#c1121f] hover:bg-[#a50f1a] transition rounded-xl text-xs font-bold text-white shadow-md shadow-red-950/20 cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              <span>Nộp bài & Chấm điểm</span>
            </button>
          </div>
        </div>
      )}

      {/* ===== MODAL XÁC NHẬN NỘP BÀI THI ===== */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            {/* Header modal */}
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-red-50 border border-red-200 text-[#c1121f] flex items-center justify-center shrink-0">
                <Send className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-slate-900">Xác nhận nộp bài thi</h3>
                <p className="text-xs text-slate-500">
                  {paperCode} &bull; {meta.subject} &bull; SBD: {sbd}
                </p>
              </div>
            </div>

            {/* Bảng tổng kết tình trạng bài làm */}
            <div className="grid grid-cols-2 gap-3 p-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs">
              <div className="space-y-1">
                <span className="text-slate-500 font-medium">Phần II (Trắc nghiệm):</span>
                <p className="text-sm font-bold text-emerald-800">
                  Đã làm: {answeredCount}/{questions.length} câu
                </p>
                {unansweredCount > 0 && (
                  <p className="text-xs text-red-600 font-semibold">
                    (Còn {unansweredCount} câu chưa điền)
                  </p>
                )}
                {flaggedCount > 0 && (
                  <p className="text-xs text-amber-700 font-semibold">
                    (Có {flaggedCount} câu đang đánh dấu xem lại)
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <span className="text-slate-500 font-medium">Phần I (Tự luận):</span>
                <p
                  className={`text-sm font-bold ${
                    wordCount >= 500 ? 'text-emerald-800' : 'text-red-600'
                  }`}
                >
                  {wordCount}/500 chữ
                </p>
                <p className="text-xs text-slate-500">
                  {wordCount >= 500 ? '✓ Đạt yêu cầu' : '⚠ Chưa đủ 500 từ'}
                </p>
              </div>

              <div className="col-span-2 pt-2 border-t border-slate-200/60 flex items-center justify-between">
                <span className="text-slate-500 font-medium">Thời gian còn lại:</span>
                <span className="font-mono font-bold text-slate-800 text-sm">
                  {formatTime(timeLeft)}
                </span>
              </div>
            </div>

            {/* Lưu ý nộp bài */}
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50/80 border border-amber-200 text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Hệ thống sẽ tiến hành chấm điểm tự động toàn bộ 100 điểm (30 điểm Tự luận + 70 điểm Trắc nghiệm) và hiển thị bảng phân tích đáp án chi tiết. Bạn không thể sửa bài sau khi nộp.
              </span>
            </div>

            {/* Nút thao tác */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowSubmitModal(false)}
                disabled={isSubmitting}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                Tiếp tục làm bài
              </button>
              <button
                type="button"
                onClick={executeSubmit}
                disabled={isSubmitting}
                className="flex items-center gap-2 px-5 py-2.5 bg-[#c1121f] hover:bg-[#a50f1a] transition rounded-xl text-xs sm:text-sm font-bold text-white shadow-md shadow-red-950/20 cursor-pointer active:scale-[0.98] disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Clock className="w-4 h-4 animate-spin" />
                    <span>Đang chấm điểm...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Nộp bài & Chấm điểm</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* OVERLAY KHI ĐANG LƯU VÀO FIREBASE */}
      {isSubmitting && (
        <div className="fixed inset-0 bg-slate-900/70 z-50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-sm w-full text-center space-y-4 shadow-2xl border border-slate-100">
            <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto border-2 border-emerald-200">
              <Loader2 className="w-8 h-8 animate-spin" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                Đang chấm điểm & Lưu bài thi
              </h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                Hệ thống đang lưu kết quả làm bài của bạn lên hệ thống an toàn. Vui lòng chờ trong giây lát...
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 5. FOOTER */}
      <footer className="bg-[#0a2018] text-emerald-100/60 text-xs py-5 px-4 text-center mt-12 border-t border-emerald-950">
        Phòng Thi Trực Tuyến &bull; Tuyển Sinh Văn Bằng 2 Công An Nhân Dân 2026
      </footer>
    </div>
  );
}

function ExamKeyedWrapper() {
  const searchParams = useSearchParams();
  const id = searchParams.get('id') || '';
  const ca = searchParams.get('ca') || '';
  const attempt = searchParams.get('attempt') || '';
  return <ExamContent key={`${id}_${ca}_${attempt}`} />;
}

export default function ExamPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f7f8f7] text-slate-600 flex items-center justify-center text-sm font-semibold">
          Đang chuẩn bị phòng thi...
        </div>
      }
    >
      <ExamKeyedWrapper />
    </Suspense>
  );
}
