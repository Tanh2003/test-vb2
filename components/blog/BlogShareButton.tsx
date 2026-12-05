'use client';

import { Share2 } from 'lucide-react';
import { useDialog } from '@/components/common/DialogProvider';

export default function BlogShareButton({ title }: { title: string }) {
  const { showAlert } = useDialog();

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title,
          url: window.location.href,
        });
        return;
      }
      await navigator.clipboard.writeText(window.location.href);
      await showAlert({
        title: 'Đã sao chép liên kết',
        message: 'Đã sao chép liên kết bài viết vào bộ nhớ tạm để bạn dễ dàng chia sẻ.',
        variant: 'success',
        confirmText: 'Đóng',
      });
    } catch {
      // User cancelled native share or clipboard unavailable
    }
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold transition cursor-pointer shadow-2xs"
    >
      <Share2 className="w-3.5 h-3.5 text-emerald-800" />
      <span>Chia sẻ bài viết</span>
    </button>
  );
}
