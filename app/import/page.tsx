'use client';

import { useState, useRef, useEffect, useMemo, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Loader2,
  FileCheck,
  CheckCircle2,
  Upload,
  FileText,
  AlertCircle,
  HelpCircle,
  Sparkles,
  ArrowRight,
  BookOpen,
  Layers,
  Clock,
  X,
  PlayCircle,
  Cloud,
  ExternalLink,
  Edit3,
  RefreshCw,
} from 'lucide-react';
import {
  ParsedExamPreview,
  ParsedData,
  isQuestionAnswerValid,
} from '@/components/admin/ParsedExamPreview';
import { PaperCode, PAPER_META } from '@/types/exam';
import Header from '@/components/common/Header';
import SmartlinkUploadGate from '@/components/ads/SmartlinkUploadGate';
import { useDialog } from '@/components/common/DialogProvider';
import { REQUIRED_UPLOAD_AD_CLICKS } from '@/lib/ads';

const MAX_UPLOAD_SIZE_MB = 2;
const MAX_UPLOAD_SIZE_BYTES = MAX_UPLOAD_SIZE_MB * 1024 * 1024;

const ACCEPTED_DOC_ATTR =
  '.pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

function isSupportedDocFile(file: File): boolean {
  const lower = file.name.toLowerCase();
  return (
    lower.endsWith('.pdf') ||
    lower.endsWith('.docx') ||
    lower.endsWith('.doc') ||
    file.type === 'application/pdf' ||
    file.type === 'application/msword' ||
    file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  );
}

function validateUploadFile(file: File, label: string): string | null {
  if (!isSupportedDocFile(file)) {
    return `Chỉ hỗ trợ ${label} định dạng PDF (.pdf) hoặc Word (.docx, .doc)!`;
  }
  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    const sizeMb = (file.size / 1024 / 1024).toFixed(2);
    return `${label.charAt(0).toUpperCase() + label.slice(1)} có dung lượng ${sizeMb} MB, vượt quá giới hạn tối đa ${MAX_UPLOAD_SIZE_MB}MB. Vui lòng nén tệp nhỏ hơn ${MAX_UPLOAD_SIZE_MB}MB rồi thử lại!`;
  }
  return null;
}

function getFileFormatBadge(fileName?: string): 'WORD' | 'PDF' {
  const lower = (fileName || '').toLowerCase();
  return lower.endsWith('.doc') || lower.endsWith('.docx') ? 'WORD' : 'PDF';
}

interface CandidateInfo {
  uid?: string;
  id?: string;
  email?: string;
  sbd?: string;
  username?: string;
  fullName?: string;
  role?: string;
}

function checkIsAdmin(cand: CandidateInfo | null): boolean {
  if (!cand) return false;
  return Boolean(
    cand.role === 'admin' ||
      cand.username?.toLowerCase() === 'admin' ||
      cand.sbd?.toUpperCase() === 'ADMIN'
  );
}

function UploadContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showAlert, showConfirm } = useDialog();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const answerFileInputRef = useRef<HTMLInputElement>(null);
  const supplementAnswerInputRef = useRef<HTMLInputElement>(null);

  const queryCa = (searchParams.get('ca')?.toUpperCase() as PaperCode) || '';
  const initialCa = ['CA1', 'CA2', 'CA3', 'CA4'].includes(queryCa) ? queryCa : null;
  const [selectedCa, setSelectedCa] = useState<PaperCode | null>(initialCa);

  const [examFile, setExamFile] = useState<File | null>(null);
  const [answerFile, setAnswerFile] = useState<File | null>(null);

  const [examTitle, setExamTitle] = useState(
    initialCa ? `Đề thi ${initialCa} - ${PAPER_META[initialCa]?.subject || ''} Bộ Công An 2026` : ''
  );
  const [examDuration, setExamDuration] = useState('150');
  const queryPublic = searchParams.get('public') === 'true';
  const [isPublic, setIsPublic] = useState(queryPublic);

  const [isParsing, setIsParsing] = useState(false);
  const [parsingStep, setParsingStep] = useState<string>('');
  const [parsedData, setParsedData] = useState<ParsedData | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [savingStep, setSavingStep] = useState<string>('');
  const [savedExamId, setSavedExamId] = useState<string | null>(null);
  const [lastUpdatedTime, setLastUpdatedTime] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [uploadedB2Files, setUploadedB2Files] = useState<{
    examPdfUrl?: string;
    examPdfName?: string;
    answerPdfUrl?: string;
    answerPdfName?: string;
  } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorMeta, setErrorMeta] = useState<{
    title: string;
    detail: string;
    isRetryable: boolean;
  } | null>(null);
  const [candidate, setCandidate] = useState<CandidateInfo | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [adClickCount, setAdClickCount] = useState(0);
  const [showGateWarning, setShowGateWarning] = useState(false);
  const [isParsingAnswerOnly, setIsParsingAnswerOnly] = useState(false);
  const [answerMergeNotice, setAnswerMergeNotice] = useState<string | null>(null);

  const isUploadUnlocked = adClickCount >= REQUIRED_UPLOAD_AD_CLICKS;

  const handleRegisterSmartlinkClick = () => {
    setAdClickCount((prev) => {
      const next = Math.min(prev + 1, REQUIRED_UPLOAD_AD_CLICKS);
      if (next >= REQUIRED_UPLOAD_AD_CLICKS) {
        setShowGateWarning(false);
        setErrorMessage(null);
        setErrorMeta(null);
      }
      return next;
    });
  };

  const requireSmartlinkUnlock = () => {
    if (isUploadUnlocked) return true;
    setShowGateWarning(true);
    setErrorMeta(null);
    setErrorMessage(
      `Bạn cần bấm vào liên kết tài trợ đủ ${REQUIRED_UPLOAD_AD_CLICKS} lần (${adClickCount}/${REQUIRED_UPLOAD_AD_CLICKS}) để mở khóa tính năng Upload đề thi.`
    );
    const gateEl = document.getElementById('smartlink-upload-gate');
    if (gateEl) gateEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return false;
  };

  const isAdmin = checkIsAdmin(candidate);

  // Load candidate info from localStorage - Yêu cầu đăng nhập mới được upload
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
        const dest = typeof window !== 'undefined' ? window.location.pathname + window.location.search : '/import';
        router.replace(`/login?redirect=${encodeURIComponent(dest)}`);
      }
    } catch (e) {
      console.error(e);
      router.replace('/login?redirect=/import');
    }
  }, [router]);

  // Update default title when selectedCa changes
  const handleSelectCa = (ca: PaperCode) => {
    setSelectedCa(ca);
    setExamTitle(`Đề thi ${ca} - ${PAPER_META[ca]?.subject || ''} Bộ Công An 2026`);
    setErrorMessage(null);
  };

  // Tự động kiểm tra nếu tên file có chứa mã đề khác với mã đang chọn
  const checkMismatchedCa = async (file: File, currentCa: PaperCode | null) => {
    const nameUpper = file.name.toUpperCase();
    const detected = (['CA1', 'CA2', 'CA3', 'CA4'] as const).find((c) =>
      nameUpper.includes(c)
    );
    if (detected) {
      if (!currentCa) {
        handleSelectCa(detected);
      } else if (detected !== currentCa) {
        const confirmSwitch = await showConfirm({
          title: 'Phát hiện khác mã đề',
          message: `Bạn đang chọn mã đề "${currentCa}" (${PAPER_META[currentCa]?.subject || ''}) nhưng tệp tải lên là "${file.name}" (chứa mã đề ${detected} - ${PAPER_META[detected]?.subject || ''}).\n\nBạn có muốn tự động chuyển sang mã đề ${detected} không?`,
          variant: 'warning',
          confirmText: `Chuyển sang ${detected}`,
          cancelText: `Giữ ${currentCa}`,
        });
        if (confirmSwitch) {
          handleSelectCa(detected);
        }
      }
    }
  };

  // Drag & drop handlers for Exam PDF / Word
  const handleExamDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (!requireSmartlinkUnlock()) return;
    if (!selectedCa) {
      void showAlert({
        title: 'Chưa chọn mã đề thi',
        message: 'Vui lòng bấm chọn loại đề thi (CA1, CA2, CA3 hoặc CA4) ở Bước 1 trước khi tải file!',
        variant: 'warning',
      });
      return;
    }
    if (e.dataTransfer.files?.[0]) {
      const file = e.dataTransfer.files[0];
      const err = validateUploadFile(file, 'tệp đề thi');
      if (err) {
        void showAlert({
          title: 'Tệp không hợp lệ',
          message: err,
          variant: 'warning',
        });
        return;
      }
      void checkMismatchedCa(file, selectedCa);
      setExamFile(file);
      setErrorMessage(null);
    }
  };

  // Drag & drop handlers for Answer PDF / Word
  const handleAnswerDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (!requireSmartlinkUnlock()) return;
    if (!selectedCa) {
      void showAlert({
        title: 'Chưa chọn mã đề thi',
        message: 'Vui lòng bấm chọn loại đề thi (CA1, CA2, CA3 hoặc CA4) ở Bước 1 trước khi tải file đáp án!',
        variant: 'warning',
      });
      return;
    }
    if (e.dataTransfer.files?.[0]) {
      const file = e.dataTransfer.files[0];
      const err = validateUploadFile(file, 'tệp đáp án');
      if (err) {
        void showAlert({
          title: 'Tệp đáp án không hợp lệ',
          message: err,
          variant: 'warning',
        });
        return;
      }
      setAnswerFile(file);
    }
  };

  // Submit and call document extraction API (có tự động thử lại 1 lần nếu máy chủ quá tải tạm thời)
  const handleSubmit = async () => {
    if (!requireSmartlinkUnlock()) return;
    if (!selectedCa) {
      void showAlert({
        title: 'Chưa chọn mã đề thi',
        message: 'Vui lòng chọn loại đề thi (CA1, CA2, CA3 hoặc CA4) ở Bước 1 trước khi bóc tách đề!',
        variant: 'warning',
      });
      return;
    }
    if (!examFile) {
      void showAlert({
        title: 'Chưa chọn tệp đề thi',
        message: 'Vui lòng chọn hoặc kéo thả tệp đề thi PDF hoặc Word!',
        variant: 'warning',
      });
      return;
    }
    const examValidationErr = validateUploadFile(examFile, 'tệp đề thi');
    if (examValidationErr) {
      void showAlert({
        title: 'Tệp đề thi không hợp lệ',
        message: examValidationErr,
        variant: 'warning',
      });
      return;
    }
    if (answerFile) {
      const ansValidationErr = validateUploadFile(answerFile, 'tệp đáp án');
      if (ansValidationErr) {
        void showAlert({
          title: 'Tệp đáp án không hợp lệ',
          message: ansValidationErr,
          variant: 'warning',
        });
        return;
      }
    }

    setIsParsing(true);
    setErrorMessage(null);
    setErrorMeta(null);
    setParsingStep('Đang tải tệp tài liệu lên hệ thống...');

    try {
      const currentUserId = candidate?.uid || candidate?.id || candidate?.sbd || candidate?.email || '';
      const currentUserName = candidate?.fullName || candidate?.username || candidate?.sbd || '';
      const currentUserEmail = candidate?.email || '';

      const buildFormData = () => {
        const fd = new FormData();
        fd.append('file', examFile);
        if (answerFile) fd.append('answerFile', answerFile);
        fd.append('paperCode', selectedCa);
        fd.append('examTitle', examTitle);
        fd.append('durationMinutes', examDuration);
        fd.append('isPublic', String(isPublic));
        if (currentUserId) {
          fd.append('ownerId', currentUserId);
          fd.append('userId', currentUserId);
          fd.append('ownerName', currentUserName);
          fd.append('ownerEmail', currentUserEmail);
        }
        return fd;
      };

      const callParseApi = async () => {
        const res = await fetch('/api/admin/import-pdf', {
          method: 'POST',
          body: buildFormData(),
        });
        const body = await res.json().catch(() => ({}));
        return { res, body };
      };

      setParsingStep('Hệ thống đang đọc nội dung, hình ảnh và công thức trong tệp tài liệu...');

      let { res, body } = await callParseApi();

      // Nếu máy chủ tạm thời quá tải (503/429/504/502 hoặc retryable=true), tự động đợi 4s rồi thử lại 1 lần
      const isTransientStatus = [429, 502, 503, 504].includes(res.status);
      if (!res.ok && (body?.retryable === true || isTransientStatus)) {
        for (let sec = 4; sec >= 1; sec--) {
          setParsingStep(`Máy chủ đọc đề đang đông người dùng, đang tự động thử lại sau ${sec} giây...`);
          await new Promise((r) => setTimeout(r, 1000));
        }
        setParsingStep('Đang thử đọc lại tệp đề thi qua kênh dự phòng...');
        ({ res, body } = await callParseApi());
      }

      if (!res.ok) {
        const retryable = Boolean(body?.retryable || [429, 502, 503, 504].includes(res.status));
        const serverMsg =
          typeof body?.error === 'string' && body.error.trim()
            ? body.error.trim()
            : retryable
            ? 'Hệ thống đọc đề hiện đang có nhiều người truy cập cùng lúc nên tạm thời quá tải. Tệp tài liệu của bạn vẫn bình thường — bạn hãy bấm Thử lại nhé.'
            : 'Không thể đọc được nội dung từ tệp tài liệu này. Vui lòng kiểm tra xem tệp PDF/Word có bị hỏng hoặc bị khóa mật khẩu hay không.';

        setErrorMeta({
          title: retryable ? 'Hệ thống đang tạm thời quá tải' : 'Không đọc được tệp tài liệu',
          detail: serverMsg,
          isRetryable: retryable,
        });
        setErrorMessage(serverMsg);
        setParsedData(null);
        return;
      }

      setParsingStep('Đang chuẩn hóa công thức Toán và kiểm tra cấu trúc câu hỏi...');
      const data = body;

      const examId = data.id || `${selectedCa.toLowerCase()}_${Date.now()}`;
      const examPayload = {
        ...data,
        id: examId,
        paperCode: selectedCa,
        examCode: selectedCa,
        subject: PAPER_META[selectedCa]?.subject || '',
        title: examTitle || data.examTitle || `Đề thi ${selectedCa}`,
        duration: parseInt(examDuration, 10) || 150,
        durationMinutes: parseInt(examDuration, 10) || 150,
        ownerId: currentUserId || data.ownerId || 'anonymous',
        userId: currentUserId || data.userId || 'anonymous',
        ownerName: currentUserName || data.ownerName || '',
        ownerEmail: currentUserEmail || data.ownerEmail || '',
        isPublic,
      };

      setParsedData(examPayload);
      setSavedExamId(null); // Chưa lưu ngay, chờ người dùng duyệt và điền đáp án
      setAnswerMergeNotice(null);
      // Reset lượt bấm quảng cáo về 0 sau mỗi lần bóc tách PDF thành công:
      // Muốn upload file PDF tiếp theo phải bấm xem quảng cáo 2 lần nữa
      setAdClickCount(0);
      setShowGateWarning(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('Lỗi gọi API đọc đề:', msg);
      const detail =
        'Kết nối tới máy chủ tạm thời bị gián đoạn. Tệp tài liệu của bạn vẫn an toàn — vui lòng bấm Thử lại ngay bên dưới.';
      setErrorMeta({
        title: 'Kết nối tạm thời gián đoạn',
        detail,
        isRetryable: true,
      });
      setErrorMessage(detail);
      setParsedData(null);
    } finally {
      setIsParsing(false);
      setParsingStep('');
    }
  };

  // Đọc bổ sung file PDF/Word Đáp án ở Bước 3 và tự động ghép vào đề đang xem trước
  const handleSupplementAnswerFile = async (file: File) => {
    if (!parsedData) return;
    const err = validateUploadFile(file, 'tệp đáp án');
    if (err) {
      setAnswerMergeNotice(err);
      return;
    }

    setIsParsingAnswerOnly(true);
    setAnswerMergeNotice(null);
    setErrorMessage(null);

    try {
      const effectiveCa = (selectedCa || (parsedData.paperCode as PaperCode) || 'CA1') as PaperCode;
      const fd = new FormData();
      fd.append('mode', 'answer_only');
      fd.append('answerFile', file);
      fd.append('paperCode', effectiveCa);

      const res = await fetch('/api/admin/import-pdf', {
        method: 'POST',
        body: fd,
      });
      const body = await res.json().catch(() => ({}));

      if (!res.ok || !body?.success) {
        setAnswerMergeNotice(
          body?.error || 'Hệ thống đang tạm quá tải khi đọc tệp đáp án. Vui lòng thử lại sau ít giây.'
        );
        return;
      }

      const extractedList: Array<{
        number: number;
        correctOption?: string;
        rawAnswer?: string;
        explanation?: string;
      }> = body.answers || [];

      const ansMap = new Map(extractedList.map((a) => [a.number, a]));
      let mergedCount = 0;

      const updatedQuestions = (parsedData.questions || []).map((q) => {
        const keyItem = ansMap.get(q.number);
        if (!keyItem) return q;

        const next = { ...q };
        if (q.type === 'mcq' && keyItem.correctOption) {
          next.correctAnswer = keyItem.correctOption;
          mergedCount++;
        } else if (keyItem.rawAnswer) {
          next.correctAnswer = keyItem.rawAnswer;
          mergedCount++;
        }
        if (keyItem.explanation) {
          next.explanation = keyItem.explanation;
        }
        return next;
      });

      const updatedEssay = {
        ...parsedData.essay,
        ...(body.essayRubric ? { rubric: body.essayRubric } : {}),
      };

      setParsedData({
        ...parsedData,
        essay: updatedEssay,
        questions: updatedQuestions,
      });
      setAnswerFile(file);
      setIsDirty(true);
      setAnswerMergeNotice(
        `Đã đọc xong tệp "${file.name}" và ghép tự động ${mergedCount} đáp án${body.essayRubric ? ' + hướng dẫn chấm tự luận' : ''} vào đề!`
      );
    } catch {
      setAnswerMergeNotice('Kết nối tới máy chủ tạm thời gián đoạn. Vui lòng thử lại.');
    } finally {
      setIsParsingAnswerOnly(false);
    }
  };

  // Tính số lượng câu chưa có đáp án
  const missingAnswersCount = useMemo(() => {
    if (!parsedData?.questions || parsedData.questions.length === 0) return 0;
    return parsedData.questions.filter((q) => !isQuestionAnswerValid(q)).length;
  }, [parsedData]);

  // CẬP NHẬT NỘI DUNG ĐỀ THI ĐÃ LƯU (TUYỆT ĐỐI KHÔNG UPLOAD LẠI FILE PDF LÊN BACKBLAZE)
  const handleUpdateExam = async () => {
    if (!parsedData || !savedExamId) return;

    if (missingAnswersCount > 0) {
      setErrorMessage(
        `Không thể cập nhật! Hiện còn ${missingAnswersCount} câu chưa có đáp án đúng. Vui lòng bấm vào "Bảng Đáp Án Đề Thi" bên dưới để hoàn tất đáp án trước khi lưu.`
      );
      const el = document.getElementById('answer-matrix-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);
    setSavingStep('Đang cập nhật nội dung chỉnh sửa lên hệ thống...');
    try {
      const currentUserId = candidate?.uid || candidate?.id || candidate?.sbd || candidate?.email || '';
      const currentUserName = candidate?.fullName || candidate?.username || candidate?.sbd || '';
      const currentUserEmail = candidate?.email || '';

      const effectiveCa = (selectedCa || (parsedData.paperCode as PaperCode) || 'CA1') as PaperCode;
      const updatedQuestions = parsedData.questions || [];

      // Đồng bộ đáp án đúng sang các cấu trúc tương thích ngược
      const singleChoices = (parsedData.singleChoices || []).map((sc) => {
        const num = parseInt(sc.id?.replace(/\D/g, '') || '0', 10);
        const q = updatedQuestions.find((item) => item.number === num);
        return q?.correctAnswer ? { ...sc, correctAnswer: q.correctAnswer as any } : sc;
      });
      const groupQuestions = (parsedData.groupQuestions || []).map((g) => ({
        ...g,
        subQuestions: (g.subQuestions || []).map((sq) => {
          const num = parseInt(sq.id?.replace(/\D/g, '') || '0', 10);
          const q = updatedQuestions.find((item) => item.number === num);
          return q?.correctAnswer ? { ...sq, correctAnswer: q.correctAnswer as any } : sq;
        }),
      }));
      const shortAnswers = (parsedData.shortAnswers || []).map((sa) => {
        const num = parseInt(sa.id?.replace(/\D/g, '') || '0', 10);
        const q = updatedQuestions.find((item) => item.number === num);
        return q?.correctAnswer ? { ...sa, correctAnswer: q.correctAnswer } : sa;
      });

      // GIỮ NGUYÊN TẤT CẢ FILE URL TRÊN B2 TỪ LẦN LƯU TRƯỚC, KHÔNG GỌI API UPLOAD B2 NỮA
      const payload = {
        ...parsedData,
        id: savedExamId,
        paperCode: effectiveCa,
        examCode: effectiveCa,
        subject: PAPER_META[effectiveCa]?.subject || '',
        title: examTitle || parsedData.examTitle || `Đề thi ${effectiveCa}`,
        duration: parseInt(examDuration, 10) || 150,
        durationMinutes: parseInt(examDuration, 10) || 150,
        ownerId: currentUserId || parsedData.ownerId || 'anonymous',
        userId: currentUserId || parsedData.userId || 'anonymous',
        ownerName: currentUserName || parsedData.ownerName || '',
        ownerEmail: currentUserEmail || parsedData.ownerEmail || '',
        isPublic,
        // Giữ nguyên các đường dẫn PDF B2 đã lưu, tránh spam upload
        pdfFileUrl: uploadedB2Files?.examPdfUrl || parsedData.pdfFileUrl,
        pdfFileName: uploadedB2Files?.examPdfName || parsedData.pdfFileName,
        b2FileId: parsedData.b2FileId,
        answerPdfFileUrl: uploadedB2Files?.answerPdfUrl || parsedData.answerPdfFileUrl,
        answerPdfFileName: uploadedB2Files?.answerPdfName || parsedData.answerPdfFileName,
        b2UploadedAt: parsedData.b2UploadedAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        questions: updatedQuestions,
        singleChoices,
        groupQuestions,
        shortAnswers,
      };

      const res = await fetch('/api/exams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        throw new Error(`Không thể cập nhật đề thi (Mã lỗi ${res.status})`);
      }

      setParsedData(payload);
      setIsDirty(false);
      setLastUpdatedTime(new Date().toLocaleTimeString('vi-VN'));
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      console.error(e);
      setErrorMessage(`Lỗi cập nhật đề thi: ${msg}`);
    } finally {
      setIsSaving(false);
      setSavingStep('');
    }
  };

  // Save to DB (Firebase & LocalStorage)
  const handleSaveToDb = async () => {
    if (!parsedData) return;

    // Nếu đề thi đã từng được lưu, chuyển sang chế độ cập nhật, không upload lại B2
    if (savedExamId) {
      return handleUpdateExam();
    }

    // Bắt buộc phải có đáp án cho tất cả các câu hỏi
    if (missingAnswersCount > 0) {
      setErrorMessage(
        `Không thể lưu đề thi! Hiện còn ${missingAnswersCount} câu chưa có đáp án đúng. Vui lòng bấm vào "Bảng Đáp Án Đề Thi" bên dưới để hoàn tất đáp án trước khi lưu.`
      );
      const el = document.getElementById('answer-matrix-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);
    setSavingStep('Đang chuẩn bị lưu trữ đề thi...');
    try {
      const currentUserId = candidate?.uid || candidate?.id || candidate?.sbd || candidate?.email || '';
      const currentUserName = candidate?.fullName || candidate?.username || candidate?.sbd || '';
      const currentUserEmail = candidate?.email || '';

      const effectiveCa = (selectedCa || (parsedData.paperCode as PaperCode) || 'CA1') as PaperCode;
      const examId = savedExamId || `${effectiveCa.toLowerCase()}_${Date.now()}`;

      // 1. UPLOAD FILE PDF LÊN ĐÁM MÂY BACKBLAZE B2
      let examPdfUrl = parsedData.pdfFileUrl || '';
      let examPdfFileName = parsedData.pdfFileName || '';
      let examB2FileId = parsedData.b2FileId || '';

      if (examFile) {
        try {
          setSavingStep('Đang tải tệp PDF đề thi lên hệ thống...');
          const fd = new FormData();
          fd.append('file', examFile);
          fd.append('folder', 'exams');
          fd.append('examId', examId);
          fd.append('paperCode', effectiveCa);

          const upRes = await fetch('/api/upload-b2', {
            method: 'POST',
            body: fd,
          });

          if (upRes.ok) {
            const upData = await upRes.json();
            examPdfUrl = upData.proxyUrl || upData.directUrl || upData.authorizedUrl;
            examPdfFileName = examFile.name;
            examB2FileId = upData.fileId;
          } else {
            console.warn('Không thể upload examFile lên B2, tiếp tục lưu thông tin đề');
          }
        } catch (b2Err) {
          console.error('Lỗi upload examFile lên B2:', b2Err);
        }
      }

      let answerPdfUrl = parsedData.answerPdfFileUrl || '';
      let answerPdfFileName = parsedData.answerPdfFileName || '';

      if (answerFile) {
        try {
          setSavingStep('Đang tải tệp PDF đáp án lên hệ thống...');
          const fd = new FormData();
          fd.append('file', answerFile);
          fd.append('folder', 'answers');
          fd.append('examId', examId);
          fd.append('paperCode', effectiveCa);

          const upRes = await fetch('/api/upload-b2', {
            method: 'POST',
            body: fd,
          });

          if (upRes.ok) {
            const upData = await upRes.json();
            answerPdfUrl = upData.proxyUrl || upData.directUrl || upData.authorizedUrl;
            answerPdfFileName = answerFile.name;
          }
        } catch (b2Err) {
          console.error('Lỗi upload answerFile lên B2:', b2Err);
        }
      }

      setSavingStep('Đang lưu dữ liệu câu hỏi vào ngân hàng đề...');
      const updatedQuestions = parsedData.questions || [];

      // Đồng bộ đáp án đúng sang các cấu trúc tương thích ngược
      const singleChoices = (parsedData.singleChoices || []).map((sc) => {
        const num = parseInt(sc.id?.replace(/\D/g, '') || '0', 10);
        const q = updatedQuestions.find((item) => item.number === num);
        return q?.correctAnswer ? { ...sc, correctAnswer: q.correctAnswer as any } : sc;
      });
      const groupQuestions = (parsedData.groupQuestions || []).map((g) => ({
        ...g,
        subQuestions: (g.subQuestions || []).map((sq) => {
          const num = parseInt(sq.id?.replace(/\D/g, '') || '0', 10);
          const q = updatedQuestions.find((item) => item.number === num);
          return q?.correctAnswer ? { ...sq, correctAnswer: q.correctAnswer as any } : sq;
        }),
      }));
      const shortAnswers = (parsedData.shortAnswers || []).map((sa) => {
        const num = parseInt(sa.id?.replace(/\D/g, '') || '0', 10);
        const q = updatedQuestions.find((item) => item.number === num);
        return q?.correctAnswer ? { ...sa, correctAnswer: q.correctAnswer } : sa;
      });

      const payload = {
        ...parsedData,
        id: examId,
        paperCode: effectiveCa,
        examCode: effectiveCa,
        subject: PAPER_META[effectiveCa]?.subject || '',
        title: examTitle || parsedData.examTitle || `Đề thi ${effectiveCa}`,
        duration: parseInt(examDuration, 10) || 150,
        durationMinutes: parseInt(examDuration, 10) || 150,
        ownerId: currentUserId || parsedData.ownerId || 'anonymous',
        userId: currentUserId || parsedData.userId || 'anonymous',
        ownerName: currentUserName || parsedData.ownerName || '',
        ownerEmail: currentUserEmail || parsedData.ownerEmail || '',
        isPublic,
        pdfFileUrl: examPdfUrl,
        pdfFileName: examPdfFileName,
        b2FileId: examB2FileId,
        answerPdfFileUrl: answerPdfUrl,
        answerPdfFileName: answerPdfFileName,
        b2UploadedAt: examPdfUrl ? new Date().toISOString() : undefined,
        questions: updatedQuestions,
        singleChoices,
        groupQuestions,
        shortAnswers,
      };

      const res = await fetch('/api/exams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        throw new Error(`Không thể lưu đề thi lên hệ thống (Mã lỗi ${res.status})`);
      }

      setUploadedB2Files({
        examPdfUrl,
        examPdfName: examPdfFileName,
        answerPdfUrl,
        answerPdfName: answerPdfFileName,
      });

      setSavedExamId(examId);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      console.error(e);
      setErrorMessage(`Lỗi lưu đề thi: ${msg}`);
    } finally {
      setIsSaving(false);
      setSavingStep('');
    }
  };

  const meta = selectedCa ? PAPER_META[selectedCa] : null;

  if (isCheckingAuth || !candidate) {
    return (
      <div className="min-h-screen bg-[#f7f8f7] flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl p-8 max-w-md w-full border border-slate-200 shadow-sm text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">Yêu cầu đăng nhập</h3>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
              Bạn cần đăng nhập tài khoản để upload đề thi cá nhân. Đang chuyển hướng đến trang đăng nhập...
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f8f7] text-slate-800 font-sans flex flex-col justify-between">
      {/* 1. HEADER (Shared Component) */}
      <Header />

      {/* 2. MAIN CONTAINER */}
      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 flex-1">
        {/* Title & Pipeline Steps */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0f2d22] mb-2">
              Upload & Bóc Tách Đề Thi Tuyển Sinh VB2
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              Hỗ trợ 4 mã đề chuyên ngành (CA1, CA2, CA3, CA4) — đọc trực tiếp tệp <strong>PDF &amp; Word (.docx, .doc)</strong>, chuẩn hóa công thức Toán tự động.
            </p>
            <div className="mt-2.5">
              <Link
                href={selectedCa ? `/import/manual?ca=${selectedCa}` : '/import/manual'}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0f2d22] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-xl transition"
              >
                <Edit3 className="w-3.5 h-3.5 text-emerald-700" />
                <span>Hệ thống đọc đề quá tải? Soạn đề thủ công ngay</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
            <div className="flex items-center gap-2 font-bold text-[#0f2d22]">
              <span className="w-6 h-6 rounded-full bg-[#0f2d22] text-white flex items-center justify-center text-xs">
                1
              </span>
              <span>Chọn mã đề &amp; Tải PDF / Word</span>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-slate-300" />
            <div className={`flex items-center gap-2 font-bold ${isParsing ? 'text-[#0f2d22]' : 'text-slate-400'}`}>
              <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${isParsing ? 'bg-[#0f2d22] text-white' : 'bg-slate-200 text-slate-600'}`}>
                2
              </span>
              <span>AI Bóc tách</span>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-slate-300" />
            <div className={`flex items-center gap-2 font-bold ${parsedData ? 'text-[#0f2d22]' : 'text-slate-400'}`}>
              <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${parsedData ? 'bg-[#0f2d22] text-white' : 'bg-slate-200 text-slate-600'}`}>
                3
              </span>
              <span>Kiểm duyệt & Lưu</span>
            </div>
          </div>
        </div>

        {/* Notice Banner */}
        <div className="bg-[#fffbeb] border border-amber-200/90 rounded-2xl p-4 text-xs sm:text-sm text-amber-900 font-medium flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              Hệ thống đã cập nhật chuẩn cấu trúc 4 mã đề 2026: <strong>CA1 (Toán)</strong>, <strong>CA2 (Kinh tế)</strong>, <strong>CA3 (Triết học)</strong>, <strong>CA4 (Pháp luật)</strong>.
            </span>
          </div>
          <span className="shrink-0 text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full">
            Chuẩn hóa Toán &amp; Bảng biểu
          </span>
        </div>

        {/* Khối Thông tin Tài khoản Sở Hữu Đề Thi */}
        {candidate ? (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#0f2d22] text-amber-300 font-extrabold flex items-center justify-center shrink-0 shadow-xs">
                {(candidate.fullName || candidate.username || 'U')[0].toUpperCase()}
              </div>
              <div>
                <div className="font-extrabold text-[#0f2d22] flex items-center gap-2">
                  <span>Tài khoản: {candidate.fullName || candidate.username || 'Thí sinh'}</span>
                  {candidate.sbd && candidate.sbd.length <= 15 ? (
                    <span className="font-mono text-[11px] bg-emerald-200/80 text-emerald-950 font-bold px-2 py-0.5 rounded-lg">
                      SBD: {candidate.sbd}
                    </span>
                  ) : candidate.email ? (
                    <span className="text-[11px] bg-emerald-200/80 text-emerald-950 font-medium px-2 py-0.5 rounded-lg">
                      {candidate.email}
                    </span>
                  ) : null}
                </div>
                <p className="text-emerald-800/90 text-xs mt-0.5 font-medium">
                  Đề thi sau khi bóc tách sẽ được lưu riêng biệt cho tài khoản này và chỉ tài khoản của bạn mới có thể truy cập ôn luyện.
                </p>
              </div>
            </div>
            <span className="shrink-0 text-xs font-bold text-emerald-800 bg-emerald-100/90 border border-emerald-300 px-3 py-1.5 rounded-xl self-start sm:self-auto">
              Bảo mật tài khoản
            </span>
          </div>
        ) : (
          <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-6 h-6 text-amber-600 shrink-0" />
              <div>
                <div className="font-extrabold text-amber-950">
                  Bạn chưa đăng nhập tài khoản
                </div>
                <p className="text-amber-800 text-xs mt-0.5">
                  Đề thi sẽ chỉ được lưu tạm trên máy này. Hãy đăng nhập để đề thi được gắn vĩnh viễn với tài khoản cá nhân và chỉ hiển thị cho bạn.
                </p>
              </div>
            </div>
            <Link
              href="/login"
              className="shrink-0 text-xs font-bold text-white bg-[#0f2d22] hover:bg-[#184232] px-4 py-2 rounded-xl transition shadow-xs self-start sm:self-auto"
            >
              Đăng nhập ngay
            </Link>
          </div>
        )}

        {/* KHỐI 1: CHỌN MÃ ĐỀ (4 CARD CHUYÊN BIỆT) */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              1. Chọn loại đề thi cần Upload (Bắt buộc):
            </label>
            {!selectedCa ? (
              <span className="text-xs font-black px-3 py-1 rounded-full bg-red-100 text-red-700 border border-red-300 animate-pulse flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Bắt buộc: Hãy bấm chọn 1 mã đề bên dưới trước khi tải file</span>
              </span>
            ) : (
              <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>
                  Đang chọn mã đề: <strong>{selectedCa}</strong> ({meta?.subject})
                </span>
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {(['CA1', 'CA2', 'CA3', 'CA4'] as const).map((ca) => {
              const info = PAPER_META[ca];
              const isSelected = selectedCa === ca;
              return (
                <div
                  key={ca}
                  onClick={() => handleSelectCa(ca)}
                  className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between select-none ${
                    isSelected
                      ? 'border-[#0f2d22] bg-emerald-50 ring-2 ring-emerald-500/40 shadow-md'
                      : 'border-slate-200 bg-white hover:border-emerald-500 hover:shadow-xs'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-sm font-extrabold px-2.5 py-0.5 rounded-lg ${
                          isSelected
                            ? 'bg-[#0f2d22] text-amber-300'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {ca}
                      </span>
                      {isSelected ? (
                        <span className="text-[10px] font-black uppercase text-emerald-900 bg-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-700" /> Đang chọn
                        </span>
                      ) : (
                        <span className="text-[11px] font-bold text-slate-500">
                          {info.expectedQuestions} câu
                        </span>
                      )}
                    </div>
                    <h3 className="font-extrabold text-sm text-slate-900 leading-tight">
                      {info.subject}
                    </h3>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      {info.description}
                    </p>
                  </div>

                  <div className="pt-3 mt-3 border-t border-slate-200/80 flex items-center justify-between text-[11px] text-slate-600 font-medium">
                    <span>Trắc nghiệm: 1..{info.mcqUntil}</span>
                    <span>Tự luận: 30đ</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* CỔNG MỞ KHÓA UPLOAD BẮT BUỘC (2 LẦN BẤM SMARTLINK) */}
        <SmartlinkUploadGate
          clickCount={adClickCount}
          onRegisterClick={handleRegisterSmartlinkClick}
          highlightWarning={showGateWarning}
        />

        {/* KHỐI 2: FORM TẢI PDF & CẤU HÌNH */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Cột trái: Vùng Upload 2 file (Đề thi + Đáp án) & Form cấu hình */}
          <div className="lg:col-span-8 bg-white rounded-3xl p-4 sm:p-8 border border-slate-100 shadow-sm space-y-6">
            {!isUploadUnlocked ? (
              <div className="p-4 bg-red-50 border-2 border-dashed border-red-300 rounded-2xl text-red-900 flex items-center gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
                <span className="text-xs sm:text-sm font-bold">
                  Khu vực tải file đang tạm khóa ({adClickCount}/{REQUIRED_UPLOAD_AD_CLICKS}). Vui lòng bấm vào liên kết tài trợ phía trên đủ {REQUIRED_UPLOAD_AD_CLICKS} lần để mở khóa tải file PDF / Word!
                </span>
              </div>
            ) : !selectedCa && (
              <div className="p-4 bg-amber-50 border-2 border-dashed border-amber-300 rounded-2xl text-amber-900 flex items-center gap-3">
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
                <span className="text-xs sm:text-sm font-bold">
                  Khu vực tải file bị khóa. Vui lòng bấm chọn loại đề thi (CA1, CA2, CA3 hoặc CA4) ở Bước 1 trước khi tải tệp PDF / Word lên!
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Dropzone 1: File PDF/Word Đề thi chính thức (Bắt buộc) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">
                    File Đề thi — PDF hoặc Word (Bắt buộc)
                  </label>
                  {examFile && (
                    <button
                      type="button"
                      onClick={() => setExamFile(null)}
                      className="text-[11px] text-red-500 hover:underline flex items-center gap-0.5"
                    >
                      <X className="w-3 h-3" /> Xoá file
                    </button>
                  )}
                </div>
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleExamDrop}
                  onClick={() => {
                    if (!requireSmartlinkUnlock()) return;
                    if (!selectedCa) {
                      void showAlert({
                        title: 'Chưa chọn mã đề thi',
                        message: 'Vui lòng bấm chọn loại đề thi (CA1, CA2, CA3 hoặc CA4) ở Bước 1 ở trên trước khi chọn file tải lên!',
                        variant: 'warning',
                      });
                      return;
                    }
                    fileInputRef.current?.click();
                  }}
                  className={`border-2 border-dashed rounded-2xl p-6 text-center transition min-h-[170px] flex flex-col justify-center items-center ${
                    !isUploadUnlocked || !selectedCa
                      ? 'border-slate-200 bg-slate-100/70 cursor-not-allowed opacity-75'
                      : examFile
                      ? 'border-emerald-500 bg-emerald-50/50 cursor-pointer'
                      : 'border-slate-300 bg-slate-50/50 hover:bg-slate-50 cursor-pointer'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    disabled={!selectedCa || !isUploadUnlocked}
                    accept={ACCEPTED_DOC_ATTR}
                    onChange={(e) => {
                      if (!requireSmartlinkUnlock()) return;
                      if (e.target.files?.[0]) {
                        const file = e.target.files[0];
                        const err = validateUploadFile(file, 'tệp đề thi');
                        if (err) {
                          void showAlert({
                            title: 'Tệp không hợp lệ',
                            message: err,
                            variant: 'warning',
                          });
                          e.target.value = '';
                          return;
                        }
                        void checkMismatchedCa(file, selectedCa);
                        setExamFile(file);
                      }
                    }}
                    className="hidden"
                  />
                  <div className="space-y-2">
                    <div className="w-10 h-10 rounded-full bg-slate-200 text-[#0f2d22] mx-auto flex items-center justify-center">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="flex items-center justify-center gap-1.5">
                      {examFile && (
                        <span
                          className={`text-[10px] font-black px-2 py-0.5 rounded-md shrink-0 ${
                            getFileFormatBadge(examFile.name) === 'WORD'
                              ? 'bg-blue-100 text-blue-800 border border-blue-200'
                              : 'bg-red-100 text-red-800 border border-red-200'
                          }`}
                        >
                          {getFileFormatBadge(examFile.name)}
                        </span>
                      )}
                      <p className="text-sm font-bold text-slate-800 line-clamp-1">
                        {!isUploadUnlocked
                          ? `Đang khóa (${adClickCount}/${REQUIRED_UPLOAD_AD_CLICKS} lượt bấm)`
                          : !selectedCa
                          ? 'Chưa chọn loại đề thi'
                          : examFile
                          ? examFile.name
                          : `Kéo thả PDF / Word đề thi ${selectedCa}`}
                      </p>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {!isUploadUnlocked
                        ? 'Bấm mở liên kết tài trợ 2 lần ở khung phía trên để mở khóa'
                        : !selectedCa
                        ? 'Bấm chọn 1 mã đề (CA1, CA2, CA3, CA4) ở Bước 1 để mở khóa vùng upload'
                        : examFile
                        ? `${(examFile.size / 1024 / 1024).toFixed(2)} MB • Nhấp để đổi`
                        : `Nhận .pdf, .docx, .doc dưới ${MAX_UPLOAD_SIZE_MB}MB (đọc cả công thức Toán & ma trận)`}
                    </p>
                  </div>
                </div>
              </div>

              {/* Dropzone 2: File PDF/Word Đáp án & Thang điểm (Tuỳ chọn) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">
                    File Đáp án — PDF hoặc Word (Tuỳ chọn)
                  </label>
                  {answerFile && (
                    <button
                      type="button"
                      onClick={() => setAnswerFile(null)}
                      className="text-[11px] text-red-500 hover:underline flex items-center gap-0.5"
                    >
                      <X className="w-3 h-3" /> Xoá file
                    </button>
                  )}
                </div>
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleAnswerDrop}
                  onClick={() => {
                    if (!requireSmartlinkUnlock()) return;
                    if (!selectedCa) {
                      void showAlert({
                        title: 'Chưa chọn mã đề thi',
                        message: 'Vui lòng bấm chọn loại đề thi (CA1, CA2, CA3 hoặc CA4) ở Bước 1 ở trên trước khi chọn file đáp án!',
                        variant: 'warning',
                      });
                      return;
                    }
                    answerFileInputRef.current?.click();
                  }}
                  className={`border-2 border-dashed rounded-2xl p-6 text-center transition min-h-[170px] flex flex-col justify-center items-center ${
                    !isUploadUnlocked || !selectedCa
                      ? 'border-slate-200 bg-slate-100/70 cursor-not-allowed opacity-75'
                      : answerFile
                      ? 'border-blue-500 bg-blue-50/50 cursor-pointer'
                      : 'border-slate-300 bg-slate-50/50 hover:bg-slate-50 cursor-pointer'
                  }`}
                >
                  <input
                    ref={answerFileInputRef}
                    type="file"
                    disabled={!selectedCa || !isUploadUnlocked}
                    accept={ACCEPTED_DOC_ATTR}
                    onChange={(e) => {
                      if (!requireSmartlinkUnlock()) return;
                      if (e.target.files?.[0]) {
                        const file = e.target.files[0];
                        const err = validateUploadFile(file, 'tệp đáp án');
                        if (err) {
                          void showAlert({
                            title: 'Tệp đáp án không hợp lệ',
                            message: err,
                            variant: 'warning',
                          });
                          e.target.value = '';
                          return;
                        }
                        setAnswerFile(file);
                      }
                    }}
                    className="hidden"
                  />
                  <div className="space-y-2">
                    <div className="w-10 h-10 rounded-full bg-slate-200 text-blue-700 mx-auto flex items-center justify-center">
                      <FileCheck className="w-5 h-5" />
                    </div>
                    <div className="flex items-center justify-center gap-1.5">
                      {answerFile && (
                        <span
                          className={`text-[10px] font-black px-2 py-0.5 rounded-md shrink-0 ${
                            getFileFormatBadge(answerFile.name) === 'WORD'
                              ? 'bg-blue-100 text-blue-800 border border-blue-200'
                              : 'bg-red-100 text-red-800 border border-red-200'
                          }`}
                        >
                          {getFileFormatBadge(answerFile.name)}
                        </span>
                      )}
                      <p className="text-sm font-bold text-slate-800 line-clamp-1">
                        {!isUploadUnlocked
                          ? `Đang khóa (${adClickCount}/${REQUIRED_UPLOAD_AD_CLICKS} lượt bấm)`
                          : !selectedCa
                          ? 'Chưa chọn loại đề thi'
                          : answerFile
                          ? answerFile.name
                          : 'Đính kèm PDF / Word đáp án (nếu có)'}
                      </p>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {!isUploadUnlocked
                        ? 'Bấm mở liên kết tài trợ 2 lần ở khung phía trên để mở khóa'
                        : !selectedCa
                        ? 'Bấm chọn mã đề ở Bước 1 để mở khóa'
                        : answerFile
                        ? `${(answerFile.size / 1024 / 1024).toFixed(2)} MB • Nhấp để đổi`
                        : `Nhận .pdf, .docx, .doc dưới ${MAX_UPLOAD_SIZE_MB}MB • Tự động trích xuất đáp án`}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Inputs: Tên bộ đề & Thời gian thi */}
            <div className="space-y-4 pt-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Tên bộ đề hiển thị
                </label>
                <input
                  type="text"
                  value={examTitle}
                  onChange={(e) => setExamTitle(e.target.value)}
                  placeholder="VD: Đề thi CA1 - Toán cao cấp Bộ Công An 2026"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-800 focus:outline-none focus:border-[#0f2d22]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Thời gian làm bài (phút)
                  </label>
                  <input
                    type="number"
                    value={examDuration}
                    onChange={(e) => setExamDuration(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-800 focus:outline-none focus:border-[#0f2d22]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Năm tổ chức thi
                  </label>
                  <input
                    type="text"
                    defaultValue="2026"
                    disabled
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-sm text-slate-600 cursor-not-allowed"
                  />
                </div>
              </div>

              {/* Tùy chọn quyền Admin: Công khai đề thi cho mọi người */}
              {isAdmin && (
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                  <div>
                    <label htmlFor="isPublicCheck" className="text-xs font-bold text-slate-800 block cursor-pointer">
                      Đề thi công khai
                    </label>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Tích chọn nếu bạn muốn mở đề miễn phí cho toàn bộ mọi người. Nếu không chọn, đề thi được lưu riêng tư và chỉ tài khoản của bạn mới xem được.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    id="isPublicCheck"
                    checked={isPublic}
                    onChange={(e) => setIsPublic(e.target.checked)}
                    className="w-5 h-5 text-emerald-700 rounded border-slate-300 focus:ring-emerald-500 cursor-pointer ml-3 shrink-0"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Cột phải: Thông tin xử lý & Bấm bóc tách */}
          <div className="lg:col-span-4 bg-white rounded-3xl p-4 sm:p-8 border border-slate-100 shadow-sm flex flex-col justify-between">
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-2">
                Thông tin xử lý AI
              </h2>

              <div className="space-y-2.5 text-xs text-slate-600">
                <div className="flex items-center justify-between">
                  <span>Mã đề đã chọn:</span>
                  <span className={`font-extrabold ${selectedCa ? 'text-[#0f2d22]' : 'text-amber-600'}`}>
                    {selectedCa || 'Chưa chọn loại đề'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Môn thi:</span>
                  <span className="font-semibold text-slate-900">
                    {meta ? meta.subject : 'Chưa chọn'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Cấu trúc câu hỏi:</span>
                  <span className="font-semibold text-slate-900">
                    {meta ? `${meta.expectedQuestions} câu` : '---'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Thời gian thi:</span>
                  <span className="font-semibold text-slate-900">{examDuration} phút</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Quyền hiển thị:</span>
                  <span className={`font-bold px-2 py-0.5 rounded text-[11px] ${isAdmin && isPublic ? 'bg-blue-100 text-blue-900' : 'bg-amber-100 text-amber-900'}`}>
                    {isAdmin && isPublic ? 'Công khai (mọi người)' : 'Riêng tư (Chỉ bạn)'}
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100">
                <p className="text-xs text-slate-500 leading-relaxed">
                  Công nghệ Gemini AI sẽ đọc toàn bộ hình ảnh và công thức Toán/LaTeX/bảng biểu, tự động phân loại thành 4 dạng câu:
                </p>
                <ul className="mt-2 text-[11px] text-slate-600 space-y-1 list-disc list-inside">
                  <li>Trắc nghiệm đơn (MCQ)</li>
                  <li>Trả lời ngắn số / tính toán</li>
                  <li>Điền khuyết chỗ trống (Blank Pool)</li>
                  <li>Trả lời ngắn khái niệm / điều luật</li>
                </ul>
              </div>
            </div>

            <div className="mt-8 pt-4 space-y-3">
              {errorMeta ? (
                <div
                  className={`p-3.5 rounded-2xl border text-xs space-y-2.5 ${
                    errorMeta.isRetryable
                      ? 'bg-amber-50 border-amber-300 text-amber-950'
                      : 'bg-red-50 border-red-300 text-red-900'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <AlertCircle
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        errorMeta.isRetryable ? 'text-amber-600' : 'text-red-600'
                      }`}
                    />
                    <div className="space-y-1">
                      <div className="font-extrabold text-xs sm:text-sm">
                        {errorMeta.title}
                      </div>
                      <p className="font-medium leading-relaxed opacity-95">
                        {errorMeta.detail}
                      </p>
                    </div>
                  </div>
                  {errorMeta.isRetryable && !isParsing && (
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={handleSubmit}
                        className="w-full py-2 px-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-2xs"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Thử đọc lại đề ngay</span>
                      </button>
                      <Link
                        href={selectedCa ? `/import/manual?ca=${selectedCa}` : '/import/manual'}
                        className="w-full py-2 px-3 rounded-xl bg-white hover:bg-amber-100 text-amber-950 border border-amber-300 font-bold text-xs flex items-center justify-center gap-1.5 transition"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-amber-700" />
                        <span>Hoặc nhập đề thủ công ngay</span>
                      </Link>
                    </div>
                  )}
                </div>
              ) : errorMessage ? (
                <div className="p-3 bg-red-50 border border-red-300 rounded-xl text-red-900 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span className="font-medium leading-relaxed">{errorMessage}</span>
                </div>
              ) : null}

              {isParsing && (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-blue-800 text-xs flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin shrink-0 text-blue-600" />
                  <span className="font-medium">{parsingStep}</span>
                </div>
              )}

              <button
                type="button"
                onClick={handleSubmit}
                disabled={isUploadUnlocked && (!selectedCa || isParsing || (!examFile && !parsedData))}
                className="w-full py-3.5 px-4 bg-[#c1121f] hover:bg-[#a50f1a] font-bold rounded-xl text-sm sm:text-base text-white shadow-md shadow-red-950/20 transition active:scale-[0.98] cursor-pointer disabled:opacity-50"
              >
                {isParsing ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Đang đọc & bóc tách đề...</span>
                  </span>
                ) : !isUploadUnlocked ? (
                  `Bấm liên kết 2 lần để mở khóa (${adClickCount}/${REQUIRED_UPLOAD_AD_CLICKS})`
                ) : !selectedCa ? (
                  'Vui lòng chọn loại đề thi ở Bước 1'
                ) : (
                  `Bóc tách đề ${selectedCa} tự động`
                )}
              </button>

              <p className="text-[11px] text-slate-400 text-center leading-normal">
                Quá trình xử lý kéo dài từ 20 đến 45 giây tuỳ độ dài tệp tài liệu.
              </p>
            </div>
          </div>
        </div>

        {/* KHỐI 3: KHU VỰC XEM TRƯỚC, CHỈNH SỬA & LƯU CSDL */}
        {parsedData && (
          <div className="mt-10 pt-8 border-t-2 border-slate-200 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full">
                  Bước 3: Kiểm duyệt & Lưu trữ
                </span>
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#0f2d22] mt-2">
                  Dữ Liệu Bóc Tách Đề {parsedData.paperCode || selectedCa}
                </h2>
                <p className="text-xs sm:text-sm text-slate-500">
                  Bạn có thể trực tiếp chỉnh sửa nội dung câu hỏi, công thức LaTeX, phương án và đáp án đúng trước khi lưu.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <input
                  ref={supplementAnswerInputRef}
                  type="file"
                  accept={ACCEPTED_DOC_ATTR}
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      handleSupplementAnswerFile(file);
                    }
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => supplementAnswerInputRef.current?.click()}
                  disabled={isParsingAnswerOnly || isSaving}
                  className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 transition cursor-pointer disabled:opacity-50 flex items-center gap-2"
                >
                  {isParsingAnswerOnly ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-blue-700" />
                      <span>Đang đọc file đáp án...</span>
                    </>
                  ) : (
                    <>
                      <FileCheck className="w-4 h-4 text-blue-700" />
                      <span>Đọc bổ sung file Đáp án</span>
                    </>
                  )}
                </button>

                {savedExamId ? (
                  <button
                    type="button"
                    onClick={handleUpdateExam}
                    disabled={isSaving}
                    className="px-6 py-2.5 font-bold rounded-xl text-sm shadow-md transition cursor-pointer disabled:opacity-50 flex items-center gap-2 bg-[#0f2d22] hover:bg-[#184232] text-white active:scale-[0.98]"
                  >
                    {isSaving ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Đang cập nhật...</span>
                      </>
                    ) : (
                      <>
                        <Edit3 className="w-4 h-4 text-amber-300" />
                        <span>Cập nhật chỉnh sửa</span>
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSaveToDb}
                    disabled={isSaving}
                    className={`px-6 py-2.5 font-bold rounded-xl text-sm shadow-md transition cursor-pointer disabled:opacity-50 flex items-center gap-2 ${
                      missingAnswersCount > 0
                        ? 'bg-amber-600 hover:bg-amber-700 text-white'
                        : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                    }`}
                  >
                    {isSaving ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>{savingStep || 'Đang lưu đề thi...'}</span>
                      </>
                    ) : missingAnswersCount > 0 ? (
                      <>
                        <AlertCircle className="w-4 h-4" />
                        <span>Lưu đề (Thiếu {missingAnswersCount} đáp án)</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Lưu Ngân hàng Đề</span>
                      </>
                    )}
                  </button>
                )}

                {savedExamId && (
                  <button
                    type="button"
                    onClick={() => router.push(`/exam?id=${savedExamId}`)}
                    className="px-5 py-2.5 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl text-sm shadow-md transition cursor-pointer flex items-center gap-2 active:scale-[0.98]"
                  >
                    <PlayCircle className="w-4 h-4" />
                    <span>Vào Thi Ngay</span>
                  </button>
                )}
              </div>
            </div>

            {/* Trạng thái đang lưu & upload Backblaze B2 */}
            {isSaving && savingStep && (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-2xl text-blue-900 text-xs sm:text-sm flex items-center gap-3 shadow-xs animate-pulse">
                <Loader2 className="w-5 h-5 text-blue-600 animate-spin shrink-0" />
                <div className="flex-1">
                  <span className="font-bold block text-blue-950">Đang thực hiện lưu trữ đám mây:</span>
                  <span className="text-blue-800 font-medium">{savingStep}</span>
                </div>
                <Cloud className="w-5 h-5 text-blue-500 shrink-0" />
              </div>
            )}

            {/* Thông báo ghép bổ sung PDF đáp án */}
            {answerMergeNotice && (
              <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-2xl text-blue-950 text-xs sm:text-sm flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                  <span className="font-medium">{answerMergeNotice}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setAnswerMergeNotice(null)}
                  className="text-blue-700 hover:text-blue-950 p-1 cursor-pointer"
                  aria-label="Đóng thông báo"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Thông báo tình trạng đáp án trước khi lưu */}
            {!savedExamId && !isSaving && missingAnswersCount > 0 && (
              <div className="p-4 bg-amber-50 border border-amber-300 rounded-2xl text-amber-900 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <span className="font-bold text-amber-950 block">
                      Yêu cầu hoàn tất đáp án: Còn {missingAnswersCount} câu hỏi chưa có đáp án đúng!
                    </span>
                    <p className="text-xs text-amber-800 leading-relaxed">
                      {answerFile
                        ? `File đáp án bóc tách chưa nhận diện đủ toàn bộ các câu trong đề.`
                        : `Bạn chưa đính kèm tệp đáp án PDF / Word.`}
                      {' '}Bạn có thể bấm <strong>Đọc bổ sung file Đáp án</strong> hoặc dán/chọn nhanh ở <strong>Bảng Đáp Án Đề Thi</strong> bên dưới để hoàn tất lưu đề thi.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => supplementAnswerInputRef.current?.click()}
                  disabled={isParsingAnswerOnly}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shrink-0 cursor-pointer flex items-center gap-1.5 self-start sm:self-auto disabled:opacity-50"
                >
                  {isParsingAnswerOnly ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <FileCheck className="w-3.5 h-3.5" />
                  )}
                  <span>Tải file Đáp án ngay</span>
                </button>
              </div>
            )}

            {!savedExamId && !isSaving && missingAnswersCount === 0 && (
              <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-2xl text-emerald-900 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span className="text-xs sm:text-sm font-medium">
                    Đã hoàn thành 100% đáp án cho toàn bộ {parsedData.questions?.length || 50} câu hỏi. Khi bấm <strong>&quot;Lưu Ngân hàng Đề&quot;</strong>, hệ thống sẽ tự động lưu trữ tệp đề thi và đưa đề thi vào kho đề của bạn.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleSaveToDb}
                  disabled={isSaving}
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs shrink-0 cursor-pointer"
                >
                  Lưu đề ngay
                </button>
              </div>
            )}

            {savedExamId && (
              <div className="p-5 bg-emerald-50 border-2 border-emerald-300 rounded-2xl text-emerald-900 text-sm space-y-3 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 font-medium">
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                    <div>
                      <span className="font-extrabold text-emerald-950 text-base block">
                        {lastUpdatedTime
                          ? `Đã cập nhật nội dung đề thi thành công (lúc ${lastUpdatedTime})!`
                          : 'Đề thi & Tệp tài liệu đã được lưu trữ thành công!'}
                      </span>
                      <span className="text-xs text-emerald-800">
                        Mã đề: <strong>{savedExamId}</strong> &bull; Tài khoản:{' '}
                        <strong className="text-emerald-950">
                          {candidate?.fullName || candidate?.username || (candidate?.sbd && candidate.sbd.length <= 15 ? `SBD ${candidate.sbd}` : '') || candidate?.email || 'Tài khoản của bạn'}
                        </strong>
                        {' '}&bull; Quyền truy cập:{' '}
                        <strong>
                          {isAdmin && isPublic ? 'Công khai (Mọi thí sinh)' : 'Riêng tư (Chỉ bạn xem được)'}
                        </strong>
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleUpdateExam}
                      disabled={isSaving}
                      className="text-xs font-bold text-emerald-950 bg-emerald-200 hover:bg-emerald-300 px-3.5 py-2 rounded-xl shrink-0 cursor-pointer transition flex items-center gap-1.5 active:scale-[0.98]"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Cập nhật chỉnh sửa</span>
                    </button>
                    <Link
                      href="/upload-history"
                      className="text-xs font-bold text-emerald-900 bg-white border border-emerald-300 hover:bg-emerald-50 px-3.5 py-2 rounded-xl shrink-0 transition shadow-2xs flex items-center gap-1"
                    >
                      <FileText className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Lịch sử upload</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => router.push('/select-exam')}
                      className="text-xs font-bold text-white bg-emerald-800 hover:bg-emerald-900 px-4 py-2 rounded-xl shrink-0 cursor-pointer transition shadow-xs"
                    >
                      Vào Ngân hàng đề thi &rarr;
                    </button>
                  </div>
                </div>

                {/* Khối hiển thị liên kết lưu trữ Backblaze B2 */}
                {(uploadedB2Files?.examPdfUrl || parsedData.pdfFileUrl) && (
                  <div className="pt-3 border-t border-emerald-200/80 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2 text-emerald-900">
                      <Cloud className="w-4 h-4 text-emerald-700" />
                      <span>
                        Tệp tài liệu gốc đã được lưu an toàn trên hệ thống. Mọi chỉnh sửa nội dung sẽ <strong>chỉ cập nhật dữ liệu đề thi mà không tải lại tệp cũ</strong>.
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      {(uploadedB2Files?.examPdfUrl || parsedData.pdfFileUrl) && (
                        <a
                          href={uploadedB2Files?.examPdfUrl || parsedData.pdfFileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-bold text-emerald-800 hover:text-emerald-950 underline flex items-center gap-1"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>
                            {getFileFormatBadge(
                              uploadedB2Files?.examPdfName ||
                                parsedData.pdfFileName ||
                                uploadedB2Files?.examPdfUrl ||
                                parsedData.pdfFileUrl
                            ) === 'WORD'
                              ? 'Tải tệp Word Đề thi gốc'
                              : 'Xem tệp PDF Đề thi gốc'}
                          </span>
                        </a>
                      )}
                      {(uploadedB2Files?.answerPdfUrl || parsedData.answerPdfFileUrl) && (
                        <a
                          href={uploadedB2Files?.answerPdfUrl || parsedData.answerPdfFileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-bold text-blue-800 hover:text-blue-950 underline flex items-center gap-1"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>
                            {getFileFormatBadge(
                              uploadedB2Files?.answerPdfName ||
                                parsedData.answerPdfFileName ||
                                uploadedB2Files?.answerPdfUrl ||
                                parsedData.answerPdfFileUrl
                            ) === 'WORD'
                              ? 'Tải tệp Word Đáp án gốc'
                              : 'Xem tệp PDF Đáp án gốc'}
                          </span>
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Component Xem trước và chỉnh sửa 4 dạng câu hỏi */}
            <ParsedExamPreview
              data={parsedData}
              onChange={(updated) => {
                setParsedData(updated);
                setIsDirty(true);
              }}
            />
          </div>
        )}
      </main>

      {/* 3. FOOTER */}
      <footer className="bg-[#0a2018] text-emerald-100/60 text-xs py-6 px-4 text-center mt-12 border-t border-emerald-950">
        Hệ Thống Luyện Thi Trực Tuyến Tuyển Sinh Văn Bằng 2 Công An Nhân Dân &bull; Chuẩn hoá cấu trúc 4 mã đề CA1 - CA2 - CA3 - CA4
      </footer>
    </div>
  );
}

export default function AdminImportPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f7f8f7] flex items-center justify-center text-slate-500 text-sm">
          <Loader2 className="w-6 h-6 animate-spin text-emerald-700 mr-2" />
          <span>Đang tải giao diện Upload đề...</span>
        </div>
      }
    >
      <UploadContent />
    </Suspense>
  );
}
