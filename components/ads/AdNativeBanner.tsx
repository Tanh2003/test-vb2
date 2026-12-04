'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AD_CONFIG } from '@/lib/ads';

interface AdNativeBannerProps {
  className?: string;
}

export default function AdNativeBanner({ className = '' }: AdNativeBannerProps) {
  const rawId = useId();
  const frameId = useMemo(
    () => 'adn' + rawId.replace(/[^a-zA-Z0-9]/g, ''),
    [rawId]
  );
  const [frameHeight, setFrameHeight] = useState(120);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const srcDoc = useMemo(() => {
    return `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<base target="_blank" />
<style>html,body{margin:0;padding:0;background:transparent;overflow:hidden;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}</style>
</head><body>
<div id="${AD_CONFIG.nativeBannerContainerId}"></div>
<script async data-cfasync="false" src="${AD_CONFIG.nativeBannerSrc}"></script>
<script>(function(){var n=0;function send(){var h=Math.ceil(Math.max(document.body.scrollHeight,document.documentElement.scrollHeight)||0);parent.postMessage({type:'vb2-ad-height',frameId:'${frameId}',height:h},'*');}
if(window.ResizeObserver){new ResizeObserver(send).observe(document.body);}
window.addEventListener('load',send);var t=setInterval(function(){send();if(++n>=20)clearInterval(t);},1500);send();})();</script>
</body></html>`;
  }, [frameId]);

  useEffect(() => {
    const handler = (e: MessageEvent) => {
      if (e.source !== iframeRef.current?.contentWindow) return;
      if (e.data?.type !== 'vb2-ad-height') return;
      if (e.data?.frameId !== frameId) return;
      if (typeof e.data.height !== 'number') return;
      setFrameHeight(Math.min(1200, Math.max(90, e.data.height)));
    };

    window.addEventListener('message', handler);
    return () => {
      window.removeEventListener('message', handler);
    };
  }, [frameId]);

  return (
    <div
      className={`w-full bg-white rounded-3xl border border-slate-200/90 p-4 sm:p-5 shadow-2xs space-y-2 ${className}`}
    >
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Thông tin tài trợ
        </span>
      </div>
      <iframe
        ref={iframeRef}
        title="Thông tin tài trợ"
        srcDoc={srcDoc}
        sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms"
        loading="lazy"
        scrolling="no"
        className="w-full border-0 block"
        style={{ height: frameHeight }}
      />
    </div>
  );
}
