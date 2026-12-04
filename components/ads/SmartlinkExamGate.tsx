'use client';

import { useRef } from 'react';
import Link from 'next/link';
import {
  ExternalLink,
  Lock,
  Unlock,
  CheckCircle2,
  Clock,
  FileText,
  PlayCircle,
  ArrowLeft,
  UserCheck,
} from 'lucide-react';
import { AD_CONFIG, REQUIRED_EXAM_AD_CLICKS } from '@/lib/ads';
import { PaperCode } from '@/types/exam';

interface SmartlinkExamGateProps {
  paperCode: PaperCode;
  examTitle: string;
  subject: string;
  durationMinutes: number;
  totalQuestions: number;
  sbd: string;
  candidateName: string;
  isUnlocked: boolean;
  onRegisterClick: () => void;
  onStartExam: () => void;
}

export default function SmartlinkExamGate({
  paperCode,
  examTitle,
  subject,
  durationMinutes,
  totalQuestions,
  sbd,
  candidateName,
  isUnlocked,
  onRegisterClick,
  onStartExam,
}: SmartlinkExamGateProps) {
  const lastClickAtRef = useRef<number>(0);

  const handleLinkClick = () => {
    const now = Date.now();
    // Chống double-trigger do nhấp đúp quá nhanh (< 300ms)
    if (now - lastClickAtRef.current < 300) return;
    lastClickAtRef.current = now;
    onRegisterClick();
  };

  return (
    <div className="w-full max-w-2xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-lg overflow-hidden">
      {/* Banner tiêu đề CAND */}
      <div className="bg-[#0f2d22] text-white px-5 sm:px-8 py-6 space-y-2 border-b border-emerald-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="px-3 py-1 rounded-xl text-xs font-black tracking-wider bg-emerald-950 text-amber-400 border border-emerald-800">
            MÃ ĐỀ: {paperCode}
          </span>
          <span className="text-xs font-semibold text-emerald-200">{subject}</span>
        </div>
        <h1 className="text-lg sm:text-2xl font-extrabold leading-snug text-white">
          {examTitle}
        </h1>
      </div>

      <div className="p-5 sm:p-8 space-y-6">
        {/* Thông tin kỳ thi */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
            <span className="text-slate-500 font-medium flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-emerald-700" />
              Thí sinh dự thi
            </span>
            <p className="font-bold text-slate-900 truncate">{candidateName}</p>
            <p className="text-[11px] font-mono text-slate-600">SBD: {sbd}</p>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
            <span className="text-slate-500 font-medium flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              Thời gian làm bài
            </span>
            <p className="text-base font-extrabold text-[#0f2d22]">{durationMinutes} phút</p>
            <p className="text-[11px] text-slate-500">Tự động lưu nháp liên tục</p>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
            <span className="text-slate-500 font-medium flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-blue-600" />
              Cấu trúc đề thi
            </span>
            <p className="font-bold text-slate-900">1 Tự luận + {totalQuestions} câu</p>
            <p className="text-[11px] text-slate-500">Thang điểm 100 (30đ + 70đ)</p>
          </div>
        </div>

        {/* Khối cổng mở khóa quảng cáo 1 lần */}
        <div
          className={`rounded-2xl p-5 border-2 transition-all space-y-4 ${
            isUnlocked
              ? 'bg-emerald-50/90 border-emerald-400 text-emerald-950'
              : 'bg-amber-50/90 border-amber-300 text-amber-950'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold ${
                isUnlocked ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-slate-950'
              }`}
            >
              {isUnlocked ? (
                <>
                  <Unlock className="w-3.5 h-3.5" />
                  <span>
                    Đã mở khóa đề thi ({REQUIRED_EXAM_AD_CLICKS}/{REQUIRED_EXAM_AD_CLICKS} lượt)
                  </span>
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5" />
                  <span>
                    Mở khóa phòng thi (0/{REQUIRED_EXAM_AD_CLICKS} lượt)
                  </span>
                </>
              )}
            </span>
          </div>

          <p className="text-xs sm:text-sm leading-relaxed opacity-95">
            {isUnlocked
              ? 'Cảm ơn bạn đã ủng hộ hệ thống duy trì phòng thi miễn phí! Hãy bấm "Bắt đầu tính giờ & Vào làm bài ngay" bên dưới để mở đề thi (sẽ không có quảng cáo làm phiền trong lúc làm bài).'
              : 'Để duy trì hệ thống phòng thi trực tuyến và chấm điểm miễn phí, bạn vui lòng bấm mở liên kết tài trợ 1 lần bên dưới để mở khóa đề thi. Đồng hồ chỉ bắt đầu tính giờ sau khi bạn bấm Bắt đầu làm bài.'}
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
            {isUnlocked ? (
              <button
                type="button"
                onClick={onStartExam}
                className="flex-1 py-3.5 px-5 rounded-2xl bg-[#0f2d22] hover:bg-[#184232] text-white font-extrabold text-xs sm:text-sm shadow-md flex items-center justify-center gap-2 transition active:scale-[0.98] cursor-pointer"
              >
                <PlayCircle className="w-5 h-5 text-amber-300 shrink-0" />
                <span>Bắt đầu tính giờ &amp; Vào làm bài ngay</span>
              </button>
            ) : (
              <a
                href={AD_CONFIG.smartlinkUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleLinkClick}
                className="flex-1 py-3.5 px-5 rounded-2xl bg-[#c1121f] hover:bg-[#a50f1a] text-white font-extrabold text-xs sm:text-sm shadow-md shadow-red-950/20 flex items-center justify-center gap-2 transition active:scale-[0.98] text-center"
              >
                <ExternalLink className="w-4 h-4 shrink-0" />
                <span>
                  Bấm mở liên kết tài trợ để mở khóa đề thi (0/{REQUIRED_EXAM_AD_CLICKS})
                </span>
              </a>
            )}

            <Link
              href="/select-exam"
              className="py-3.5 px-4 rounded-2xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Quay lại</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
