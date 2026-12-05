'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Clock,
  HelpCircle,
  PlayCircle,
  Sparkles,
  AlertCircle,
  RefreshCw,
  Plus,
  BookOpen,
  FileText,
  Cloud,
  ExternalLink,
  Search,
  RotateCcw,
} from 'lucide-react';
import { PAPER_META, PaperCode } from '@/types/exam';
import AdNativeBanner from '@/components/ads/AdNativeBanner';
import Footer from '@/components/common/Footer';
import type { PublicExamSummary } from '@/lib/seo-data';

interface CandidateInfo {
  uid?: string;
  id?: string;
  email?: string;
  sbd?: string;
  username?: string;
  fullName?: string;
}

interface SelectExamClientProps {
  initialPublicExams: PublicExamSummary[];
}

export default function SelectExamClient({
  initialPublicExams,
}: SelectExamClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';

  const [exams, setExams] = useState<PublicExamSummary[]>(initialPublicExams);
  const [isLoading, setIsLoading] = useState(initialPublicExams.length === 0);
  const [candidate, setCandidate] = useState<CandidateInfo | null>(null);
  const [selectedFilter, setSelectedFilter] = useState<
    'ALL' | 'CA1' | 'CA2' | 'CA3' | 'CA4'
  >('ALL');
  const [scopeFilter, setScopeFilter] = useState<'ALL' | 'USER' | 'SYSTEM'>(
    'ALL'
  );
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [draftMap, setDraftMap] = useState<Record<string, boolean>>({});

  // Sync URL ?q= updates
  useEffect(() => {
    const qParam = searchParams.get('q');
    if (qParam !== null) {
      setSearchQuery(qParam);
    }
  }, [searchParams]);

  // Load candidate info
  useEffect(() => {
    try {
      const stored = localStorage.getItem('candidate_info');
      if (stored) {
        setCandidate(JSON.parse(stored));
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  const currentUserId =
    candidate?.uid || candidate?.id || candidate?.sbd || candidate?.email || '';
  const currentUserEmail = candidate?.email || '';

  const fetchExams = useCallback(
    async (silent = false) => {
      if (!silent) setIsLoading(true);
      try {
        const params = new URLSearchParams();
        if (currentUserId) params.set('userId', currentUserId);
        if (currentUserEmail) params.set('email', currentUserEmail);

        const url = params.toString()
          ? `/api/exams?${params.toString()}`
          : '/api/exams';
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) throw new Error('Failed to fetch');
        const data = await res.json();
        if (Array.isArray(data)) {
          setExams(data);
        }
      } catch {
        // Keep initial SSR exams if network fails
      } finally {
        setIsLoading(false);
      }
    },
    [currentUserId, currentUserEmail]
  );

  useEffect(() => {
    void fetchExams(initialPublicExams.length > 0);
  }, [fetchExams, initialPublicExams.length]);

  // Kiểm tra các đề đang có bài làm dở còn thời gian trong trình duyệt
  useEffect(() => {
    if (exams.length === 0) return;
    const nextDrafts: Record<string, boolean> = {};
    for (const exam of exams) {
      try {
        const candidateKeys = currentUserId
          ? [
              `exam_draft_${exam.id}_${currentUserId}`,
              `exam_draft_${exam.id}_guest`,
            ]
          : [`exam_draft_${exam.id}_guest`];
        for (const k of candidateKeys) {
          const raw = localStorage.getItem(k);
          if (!raw) continue;
          const draft = JSON.parse(raw);
          const hasWork =
            Boolean(draft.essayText) ||
            Object.keys(draft.mcAnswers || {}).length > 0 ||
            Object.keys(draft.shortAnswers || {}).length > 0;
          if (
            hasWork &&
            typeof draft.deadlineAt === 'number' &&
            draft.deadlineAt > Date.now() + 5000
          ) {
            nextDrafts[exam.id] = true;
            break;
          }
        }
      } catch {}
    }
    setDraftMap(nextDrafts);
  }, [exams, currentUserId]);

  const filteredExams = exams.filter((e) => {
    if (selectedFilter !== 'ALL') {
      const code = (e.paperCode || e.examCode)?.toUpperCase();
      if (code !== selectedFilter) return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      const hay =
        `${e.title || ''} ${e.subject || ''} ${e.paperCode || ''} ${e.examCode || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }

    const isOwner = Boolean(
      currentUserId &&
        (e.ownerId === currentUserId || e.userId === currentUserId)
    );
    if (scopeFilter === 'USER') {
      return isOwner;
    }
    if (scopeFilter === 'SYSTEM') {
      return e.isPublic === true;
    }

    return true;
  });

  return (
    <div className="min-h-screen bg-[#f7f8f7] text-slate-800 font-sans flex flex-col justify-between">
      {/* 1. HEADER (XANH RÊU CAND ĐẶC TRƯNG) */}
      <header className="bg-[#0f2d22] text-white sticky top-0 z-40 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-2 sm:gap-4 border-b border-emerald-900/60">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <Link
              href="/"
              className="p-2 rounded-xl bg-emerald-950/80 text-emerald-100 hover:text-white hover:bg-emerald-900 transition cursor-pointer shrink-0"
              title="Quay lại trang chủ"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div className="min-w-0">
              <span className="text-[10px] sm:text-xs font-bold text-amber-400 uppercase tracking-wider block truncate">
                NGÂN HÀNG ĐỀ THI TRỰC TUYẾN
              </span>
              <h1 className="text-sm sm:text-lg font-extrabold text-white leading-tight truncate">
                DANH SÁCH ĐỀ THI TUYỂN SINH VB2 CAND
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {candidate ? (
              <>
                <Link
                  href="/upload-history"
                  className="hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-950/80 hover:bg-emerald-900 text-emerald-100 transition cursor-pointer whitespace-nowrap"
                >
                  <FileText className="w-3.5 h-3.5 text-amber-300" />
                  <span>Lịch sử upload</span>
                </Link>
                <Link
                  href="/import"
                  className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-xs font-bold bg-[#c1121f] hover:bg-[#a50f1a] text-white transition cursor-pointer shadow-sm active:scale-[0.98] whitespace-nowrap"
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  <span>Upload đề mới</span>
                </Link>
              </>
            ) : (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <Link
                  href="/login"
                  className="px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-xs font-bold text-amber-300 hover:text-amber-200 transition whitespace-nowrap"
                >
                  Đăng nhập
                </Link>
                <Link
                  href="/signup"
                  className="px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-xs font-bold bg-[#c1121f] hover:bg-[#a50f1a] text-white transition shadow-sm active:scale-[0.98] whitespace-nowrap"
                >
                  Đăng ký
                </Link>
              </div>
            )}
            <button
              onClick={() => fetchExams(false)}
              disabled={isLoading}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl text-xs font-semibold bg-emerald-950/80 hover:bg-emerald-900 text-emerald-100 transition cursor-pointer shrink-0"
              title="Làm mới"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
              />
              <span className="hidden sm:inline">Làm mới</span>
            </button>
          </div>
        </div>
      </header>

      {/* 2. MAIN CONTENT (NỀN SÁNG ĐẸP MẮT) */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Banner thông tin tài khoản đang đăng nhập */}
        {candidate ? (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm shadow-xs">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-[#0f2d22] text-amber-300 font-extrabold flex items-center justify-center shrink-0">
                {(candidate.fullName || candidate.username || 'U')[0].toUpperCase()}
              </div>
              <div>
                <div className="font-extrabold text-[#0f2d22] flex items-center gap-2">
                  <span>
                    Tài khoản:{' '}
                    {candidate.fullName || candidate.username || 'Thí sinh'}
                  </span>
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
                <p className="text-emerald-800 text-xs mt-0.5">
                  Đang hiển thị các đề thi của bạn cùng với các bộ đề thi chuẩn của Bộ Công An.
                </p>
              </div>
            </div>
            <Link
              href="/import"
              className="shrink-0 text-xs font-bold text-white bg-[#0f2d22] hover:bg-[#184232] px-3.5 py-1.5 rounded-xl transition self-start sm:self-auto flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Upload thêm đề</span>
            </Link>
          </div>
        ) : (
          <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
              <span className="text-amber-900 font-medium">
                Bạn chưa đăng nhập. Chỉ đề mẫu công khai được hiển thị.{' '}
                <Link
                  href="/login"
                  className="font-bold underline text-amber-950 hover:text-black"
                >
                  Đăng nhập
                </Link>{' '}
                để xem và làm các đề thi riêng của bạn.
              </span>
            </div>
          </div>
        )}

        {/* Bộ lọc 4 mã đề, Nguồn đề & Tìm kiếm */}
        <div className="space-y-3 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-sm">
          {/* Ô tìm kiếm nhanh */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm kiếm nhanh theo tên đề, môn thi hoặc mã đề (CA1, CA2, CA3, CA4)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-[#0f2d22] focus:outline-none text-xs sm:text-sm text-slate-800 transition"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            {/* Lọc nguồn đề */}
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500 font-semibold mr-1">Nguồn:</span>
              <button
                onClick={() => setScopeFilter('ALL')}
                className={`px-3 py-1.5 rounded-xl font-bold transition cursor-pointer ${
                  scopeFilter === 'ALL'
                    ? 'bg-[#0f2d22] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Tất cả ({exams.length})
              </button>
              {currentUserId && (
                <button
                  onClick={() => setScopeFilter('USER')}
                  className={`px-3 py-1.5 rounded-xl font-bold transition cursor-pointer ${
                    scopeFilter === 'USER'
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                  }`}
                >
                  ⭐ Đề của bạn (
                  {
                    exams.filter(
                      (e) =>
                        e.ownerId === currentUserId ||
                        e.userId === currentUserId
                    ).length
                  }
                  )
                </button>
              )}
              <button
                onClick={() => setScopeFilter('SYSTEM')}
                className={`px-3 py-1.5 rounded-xl font-bold transition cursor-pointer ${
                  scopeFilter === 'SYSTEM'
                    ? 'bg-emerald-800 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Đề chuẩn Bộ CA
              </button>
            </div>

            <span className="text-xs text-slate-500 font-bold">
              Hiển thị {filteredExams.length} đề thi
            </span>
          </div>

          {/* Lọc 4 mã Ca */}
          <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
            <span className="text-slate-500 font-semibold mr-1">Mã đề:</span>
            {(['ALL', 'CA1', 'CA2', 'CA3', 'CA4'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setSelectedFilter(tab)}
                className={`px-3 py-1.5 rounded-xl font-bold transition cursor-pointer ${
                  selectedFilter === tab
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {tab === 'ALL'
                  ? 'Tất cả mã đề'
                  : `${tab} - ${PAPER_META[tab]?.subject || ''}`}
              </button>
            ))}
          </div>

          {/* Lối vào nhanh trang cấu trúc & trọng tâm từng mã đề */}
          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
            <BookOpen className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <span className="font-semibold">
              Xem cấu trúc &amp; trọng tâm từng mã đề:
            </span>
            {(['CA1', 'CA2', 'CA3', 'CA4'] as const).map((c) => (
              <Link
                key={c}
                href={`/de-thi/${c.toLowerCase()}`}
                className="font-bold text-[#0f2d22] hover:text-emerald-700 underline underline-offset-2"
              >
                {c} ({PAPER_META[c].subject})
              </Link>
            ))}
          </div>
        </div>

        {/* Loading Skeletons */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="bg-white border border-slate-200 rounded-3xl p-6 animate-pulse space-y-4 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <div className="h-6 w-20 bg-slate-200 rounded-full" />
                  <div className="h-5 w-24 bg-slate-200 rounded-md" />
                </div>
                <div className="h-6 w-3/4 bg-slate-200 rounded" />
                <div className="space-y-2 py-2">
                  <div className="h-4 w-1/2 bg-slate-200 rounded" />
                  <div className="h-4 w-2/3 bg-slate-200 rounded" />
                </div>
                <div className="h-10 w-full bg-slate-200 rounded-xl" />
              </div>
            ))}
          </div>
        ) : filteredExams.length === 0 ? (
          <div className="max-w-md mx-auto text-center py-16 px-6 bg-white border border-slate-200 rounded-3xl shadow-sm">
            <div className="w-14 h-14 mx-auto rounded-full bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center mb-4">
              <AlertCircle className="w-7 h-7" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 mb-2">
              Chưa có đề thi phù hợp
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mb-6 leading-relaxed">
              {currentUserId
                ? 'Chưa tìm thấy đề phù hợp bộ lọc. Bạn có thể xóa bộ lọc hoặc upload đề PDF/Word mới để bắt đầu ôn luyện.'
                : 'Hiện tại chưa có đề thi công khai khớp điều kiện tìm kiếm. Vui lòng thử lại hoặc đăng nhập để xem đề cá nhân.'}
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="/import"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm bg-[#c1121f] hover:bg-[#a50f1a] text-white shadow-sm transition"
              >
                <Plus className="w-4 h-4" />
                <span>Upload đề PDF / Word</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredExams.map((exam) => {
              const pCode =
                ((exam.paperCode || exam.examCode)?.toUpperCase() as PaperCode) ||
                'CA1';
              const subjectName =
                exam.subject ||
                PAPER_META[pCode]?.subject ||
                'Môn thi chuyên ngành';
              const isMyExam = Boolean(
                currentUserId &&
                  (exam.ownerId === currentUserId ||
                    exam.userId === currentUserId)
              );

              return (
                <div
                  key={exam.id}
                  className={`group bg-white border rounded-3xl p-6 flex flex-col justify-between transition-all duration-300 shadow-sm hover:shadow-md hover:-translate-y-1 ${
                    isMyExam
                      ? 'border-amber-300 ring-1 ring-amber-300/60'
                      : 'border-slate-200/90 hover:border-emerald-700/50'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-3 py-1 rounded-xl text-xs font-black bg-[#0f2d22] text-amber-400 shadow-2xs tracking-wider">
                        MÃ ĐỀ: {pCode}
                      </span>
                      <div className="flex items-center gap-1.5 flex-wrap justify-end">
                        {draftMap[exam.id] && (
                          <span className="text-[10px] font-extrabold text-emerald-900 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-full">
                            Đang làm dở
                          </span>
                        )}
                        {isMyExam ? (
                          <span className="flex items-center gap-1 text-[11px] font-extrabold text-amber-900 bg-amber-100 border border-amber-300 px-2.5 py-1 rounded-full">
                            ⭐ Đề của bạn
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                            Chuẩn Bộ CA
                          </span>
                        )}
                      </div>
                    </div>

                    <div>
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                        {subjectName}
                      </span>
                      <h2 className="text-base font-extrabold text-slate-900 group-hover:text-emerald-800 transition leading-snug line-clamp-2 mt-0.5">
                        {exam.title}
                      </h2>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100 text-xs text-slate-600">
                      <div className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                        <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                        <span className="font-semibold">
                          {exam.duration || 150} Phút
                        </span>
                      </div>
                      <div className="flex items-center gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
                        <HelpCircle className="w-4 h-4 text-blue-600 shrink-0" />
                        <span className="font-semibold">
                          {exam.totalQuestions || 50} Câu hỏi
                        </span>
                      </div>
                    </div>

                    {exam.pdfFileUrl &&
                      (() => {
                        const isWord = /\.(docx?)(\?|$)/i.test(
                          exam.pdfFileName || exam.pdfFileUrl
                        );
                        return (
                          <div className="pt-2 flex items-center justify-between text-[11px] text-emerald-800 bg-emerald-50/70 p-2 rounded-xl border border-emerald-100">
                            <span className="flex items-center gap-1 font-semibold text-emerald-950">
                              <Cloud className="w-3.5 h-3.5 text-emerald-700" />{' '}
                              {isWord ? 'Tệp Word đề thi gốc' : 'Tệp PDF đề thi gốc'}
                            </span>
                            <a
                              href={exam.pdfFileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-bold text-emerald-700 hover:text-emerald-900 underline flex items-center gap-1"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span>{isWord ? 'Tải Word' : 'Xem PDF'}</span>
                            </a>
                          </div>
                        );
                      })()}
                  </div>

                  {draftMap[exam.id] ? (
                    <div className="mt-6 flex items-center gap-2">
                      <button
                        onClick={() =>
                          router.push(`/exam?id=${exam.id}&ca=${pCode}`)
                        }
                        className="flex-1 py-3 px-3 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl shadow-sm flex items-center justify-center gap-1.5 transition cursor-pointer active:scale-[0.98] text-xs sm:text-sm"
                      >
                        <PlayCircle className="w-4 h-4 shrink-0" />
                        <span>Tiếp tục làm bài</span>
                      </button>
                      <button
                        onClick={() =>
                          router.push(
                            `/exam?id=${exam.id}&ca=${pCode}&attempt=${Date.now()}`
                          )
                        }
                        title="Xoá nháp và thi lại từ đầu"
                        className="py-3 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl border border-slate-200 flex items-center justify-center gap-1 transition cursor-pointer text-xs shrink-0"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Thi mới</span>
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() =>
                        router.push(`/exam?id=${exam.id}&ca=${pCode}`)
                      }
                      className="mt-6 w-full py-3 px-4 bg-[#c1121f] hover:bg-[#a50f1a] text-white font-bold rounded-xl shadow-sm flex items-center justify-center gap-2 transition cursor-pointer active:scale-[0.98]"
                    >
                      <PlayCircle className="w-4 h-4" />
                      <span>Vào Thi Ngay</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Native Banner cuối danh sách đề */}
        <AdNativeBanner />
      </main>

      <Footer />
    </div>
  );
}
