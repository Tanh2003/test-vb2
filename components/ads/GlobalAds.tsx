'use client';

import { Suspense, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { AD_CONFIG } from '@/lib/ads';

// Không chèn Popunder / Social Bar khi thí sinh đang làm bài thi, đăng nhập hoặc trong trang Admin
const EXCLUDED_PREFIXES = ['/exam', '/login', '/signup', '/register', '/admin'];

function GlobalAdsInner() {
  const pathname = usePathname() || '/';
  const injectedRef = useRef(false);

  const isExcluded = EXCLUDED_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  useEffect(() => {
    if (isExcluded || injectedRef.current) return;

    injectedRef.current = true;

    const popunderScript = document.createElement('script');
    popunderScript.src = AD_CONFIG.popunderSrc;
    popunderScript.setAttribute('data-cfasync', 'false');
    popunderScript.async = true;
    popunderScript.dataset.adRole = 'popunder';

    const socialBarScript = document.createElement('script');
    socialBarScript.src = AD_CONFIG.socialBarSrc;
    socialBarScript.setAttribute('data-cfasync', 'false');
    socialBarScript.async = true;
    socialBarScript.dataset.adRole = 'social-bar';

    document.body.appendChild(popunderScript);
    document.body.appendChild(socialBarScript);
  }, [isExcluded]);

  return null;
}

export default function GlobalAds() {
  return (
    <Suspense fallback={null}>
      <GlobalAdsInner />
    </Suspense>
  );
}
