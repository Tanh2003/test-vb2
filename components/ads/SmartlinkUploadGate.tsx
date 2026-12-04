'use client';

import { useRef } from 'react';
import { ExternalLink, Lock, Unlock, CheckCircle2, MousePointerClick } from 'lucide-react';
import { AD_CONFIG, REQUIRED_UPLOAD_AD_CLICKS } from '@/lib/ads';

interface SmartlinkUploadGateProps {
  clickCount: number;
  onRegisterClick: () => void;
  highlightWarning?: boolean;
}

export default function SmartlinkUploadGate({
  clickCount,
  onRegisterClick,
  highlightWarning = false,
}: SmartlinkUploadGateProps) {
  const lastClickAtRef = useRef<number>(0);
  const isUnlocked = clickCount >= REQUIRED_UPLOAD_AD_CLICKS;
  const remaining = Math.max(0, REQUIRED_UPLOAD_AD_CLICKS - clickCount);

  const handleLinkClick = () => {
    const now = Date.now();
    // Chống double-trigger do nhấp đúp quá nhanh (< 300ms) mà vẫn ghi nhận đầy đủ 2 lượt bấm thật
    if (now - lastClickAtRef.current < 300) return;
    lastClickAtRef.current = now;
    onRegisterClick();
  };

  return (
    <div
      id="smartlink-upload-gate"
      className={`rounded-3xl p-5 sm:p-6 border-2 transition-all shadow-sm ${
        isUnlocked
          ? 'bg-emerald-50/90 border-emerald-400 text-emerald-950'
          : highlightWarning
          ? 'bg-red-50 border-red-400 text-red-950 ring-4 ring-red-200/70'
          : 'bg-amber-50/95 border-amber-300 text-amber-950'
      }`}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold ${
                isUnlocked
                  ? 'bg-emerald-600 text-white'
                  : 'bg-amber-500 text-slate-950'
              }`}
            >
              {isUnlocked ? (
                <>
                  <Unlock className="w-3.5 h-3.5" />
                  <span>Đã mở khóa Upload ({REQUIRED_UPLOAD_AD_CLICKS}/{REQUIRED_UPLOAD_AD_CLICKS})</span>
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5" />
                  <span>
                    Yêu cầu xác nhận mở khóa ({clickCount}/{REQUIRED_UPLOAD_AD_CLICKS} lượt)
                  </span>
                </>
              )}
            </span>

            <div className="flex items-center gap-1.5 text-xs font-bold">
              {[1, 2].map((step) => {
                const done = clickCount >= step;
                return (
                  <span
                    key={step}
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg border text-[11px] ${
                      done
                        ? 'bg-emerald-100 border-emerald-300 text-emerald-900'
                        : 'bg-white border-amber-200 text-slate-500'
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    ) : (
                      <MousePointerClick className="w-3 h-3 text-amber-600" />
                    )}
                    <span>Lần {step}</span>
                  </span>
                );
              })}
            </div>
          </div>

          <h3 className="text-base sm:text-lg font-extrabold leading-snug">
            {isUnlocked
              ? 'Tuyệt vời! Khu vực Upload & Bóc tách đề thi đã được mở khóa'
              : 'Bấm vào liên kết tài trợ 2 lần để mở khóa Upload đề thi miễn phí'}
          </h3>

          <p className="text-xs sm:text-sm opacity-90 leading-relaxed max-w-3xl">
            {isUnlocked
              ? 'Cảm ơn bạn đã ủng hộ hệ thống duy trì máy chủ AI miễn phí. Bây giờ bạn có thể chọn tệp PDF hoặc Word đề thi, đáp án và bấm bóc tách đề ngay bên dưới.'
              : `Để duy trì chi phí hệ thống AI đọc đề PDF & Word miễn phí cho thí sinh, bạn vui lòng bấm vào nút liên kết tài trợ bên cạnh đủ ${REQUIRED_UPLOAD_AD_CLICKS} lần (còn ${remaining} lần nữa). Mỗi lần bấm sẽ mở liên kết ở tab mới và tự động cộng lượt cho bạn.`}
          </p>
        </div>

        <div className="shrink-0 flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center gap-2">
          {isUnlocked ? (
            <div className="px-5 py-3 rounded-2xl bg-emerald-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xs">
              <CheckCircle2 className="w-4 h-4" />
              <span>Đã đủ 2/2 lượt bấm</span>
            </div>
          ) : (
            <a
              href={AD_CONFIG.smartlinkUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleLinkClick}
              className="px-5 py-3.5 rounded-2xl bg-[#c1121f] hover:bg-[#a50f1a] text-white font-extrabold text-xs sm:text-sm shadow-md shadow-red-950/20 flex items-center justify-center gap-2 transition active:scale-[0.98] whitespace-nowrap"
            >
              <ExternalLink className="w-4 h-4 shrink-0" />
              <span>
                {clickCount === 0
                  ? 'Bấm mở liên kết xác nhận (Lần 1/2)'
                  : 'Bấm thêm 1 lần nữa để mở khóa (Lần 2/2)'}
              </span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
