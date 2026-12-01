'use client';

import { useEffect, useRef } from 'react';
import { AD_CONFIG } from '@/lib/ads';

interface AdNativeBannerProps {
  className?: string;
}

export default function AdNativeBanner({ className = '' }: AdNativeBannerProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    wrapper.innerHTML = '';

    const container = document.createElement('div');
    container.id = AD_CONFIG.nativeBannerContainerId;
    wrapper.appendChild(container);

    const script = document.createElement('script');
    script.async = true;
    script.src = AD_CONFIG.nativeBannerSrc;
    script.setAttribute('data-cfasync', 'false');
    script.setAttribute('fetchpriority', 'high');
    wrapper.appendChild(script);

    return () => {
      wrapper.innerHTML = '';
    };
  }, []);

  return (
    <div
      className={`w-full bg-white rounded-3xl border border-slate-200/90 p-4 sm:p-5 shadow-2xs space-y-2 ${className}`}
    >
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Thông tin tài trợ
        </span>
      </div>
      <div ref={wrapperRef} className="w-full min-h-[80px]" />
    </div>
  );
}
