'use client';

import { useMemo } from 'react';
import { AD_CONFIG } from '@/lib/ads';

interface AdBanner468x60Props {
  className?: string;
}

export default function AdBanner468x60({ className = '' }: AdBanner468x60Props) {
  // Chạy mã banner trong iframe srcDoc riêng biệt để tránh document.write làm hỏng React SPA
  const srcDoc = useMemo(() => {
    return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <base target="_blank" />
  <style>
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
      background: transparent;
    }
  </style>
</head>
<body>
  <script>
    atOptions = {
      'key' : '${AD_CONFIG.banner468x60Key}',
      'format' : 'iframe',
      'height' : 60,
      'width' : 468,
      'params' : {}
    };
  </script>
  <script data-cfasync="false" src="${AD_CONFIG.banner468x60Src}"></script>
</body>
</html>`;
  }, []);

  return (
    <div className={`w-full flex flex-col items-center justify-center ${className}`}>
      <div className="w-full max-w-[500px] bg-white/90 border border-slate-200/90 rounded-2xl px-3 py-2 shadow-2xs flex flex-col items-center gap-1">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Quảng cáo tài trợ
        </span>
        <div className="w-full overflow-x-auto flex justify-center">
          <iframe
            title="Banner quảng cáo 468x60"
            srcDoc={srcDoc}
            sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms"
            width={468}
            height={60}
            scrolling="no"
            frameBorder={0}
            className="border-0 max-w-full block"
            style={{ minWidth: 300, height: 60 }}
          />
        </div>
      </div>
    </div>
  );
}
