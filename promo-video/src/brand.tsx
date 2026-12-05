import React from 'react';
import { AbsoluteFill } from 'remotion';

const FONT = "'Segoe UI', 'Helvetica Neue', Arial, 'Noto Sans', sans-serif";

/** Ngôi sao 5 cánh: trả về chuỗi points cho <polygon> */
const starPoints = (cx: number, cy: number, outer: number, inner: number): string => {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(' ');
};

const SHIELD = 'M50 0 L100 14 V54 C100 82 78 100 50 110 C22 100 0 82 0 54 V14 Z';

const Laurel: React.FC = () => {
  const leaves: { x: number; y: number; rot: number }[] = [];
  for (let i = 0; i < 8; i++) {
    const a = 108 + i * 19; // độ, vòng cung bên trái
    const rad = (a * Math.PI) / 180;
    leaves.push({
      x: 100 + 73 * Math.cos(rad),
      y: 100 + 73 * Math.sin(rad),
      rot: a + 24,
    });
  }
  const side = (
    <g>
      {leaves.map((l, i) => (
        <path
          key={i}
          d="M0 -15 Q8.5 0 0 15 Q-8.5 0 0 -15 Z"
          transform={`translate(${l.x} ${l.y}) rotate(${l.rot})`}
          fill="url(#gold)"
        />
      ))}
    </g>
  );
  return (
    <g>
      {side}
      <g transform="translate(200 0) scale(-1 1)">{side}</g>
    </g>
  );
};

/** Biểu trưng vuông, toàn bộ nền (bo góc sẽ cắt ở bước xuất file) */
export const LogoSvg: React.FC<{ detail: 'full' | 'icon' }> = ({ detail }) => {
  const full = detail === 'full';
  // full: khiên nhỏ để chừa chỗ cho vòng nguyệt quế; icon: khiên to, dễ nhìn ở 16–48px
  const sc = full ? 0.9 : 1.32;
  const sw = 100 * sc;
  const sh = 110 * sc;
  const tx = 100 - sw / 2;
  const ty = full ? 100 - sh / 2 - 2 : 100 - sh / 2 + 1;

  return (
    <svg viewBox="0 0 200 200" width="100%" height="100%" style={{ display: 'block' }}>
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1d5a42" />
          <stop offset="0.55" stopColor="#0f2d22" />
          <stop offset="1" stopColor="#081a12" />
        </linearGradient>
        <radialGradient id="glow" cx="0.5" cy="0.42" r="0.6">
          <stop offset="0" stopColor="#fbbf24" stopOpacity="0.28" />
          <stop offset="1" stopColor="#fbbf24" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fde68a" />
          <stop offset="0.5" stopColor="#fbbf24" />
          <stop offset="1" stopColor="#d97706" />
        </linearGradient>
        <linearGradient id="red" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ef2b3a" />
          <stop offset="1" stopColor="#9b0f1a" />
        </linearGradient>
        <linearGradient id="shine" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.28" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>

      <rect width="200" height="200" fill="url(#bg)" />
      <rect width="200" height="200" fill="url(#glow)" />

      {full && (
        <>
          <circle cx="100" cy="100" r="92" fill="none" stroke="url(#gold)" strokeWidth="2.6" opacity="0.9" />
          <circle cx="100" cy="100" r="86.5" fill="none" stroke="#fbbf24" strokeWidth="0.8" opacity="0.5" />
          <Laurel />
        </>
      )}

      <g transform={`translate(${tx} ${ty}) scale(${sc})`}>
        {/* đổ bóng */}
        <path d={SHIELD} fill="#000" opacity="0.28" transform="translate(2.5 4)" />
        {/* viền vàng */}
        <path d={SHIELD} fill="url(#gold)" />
        {/* thân khiên đỏ */}
        <path d={SHIELD} fill="url(#red)" transform="translate(50 55) scale(0.9) translate(-50 -55)" />
        <path d={SHIELD} fill="url(#shine)" transform="translate(50 55) scale(0.9) translate(-50 -55)" />
        {/* sao vàng */}
        <polygon
          points={full ? starPoints(50, 40, 27, 11) : starPoints(50, 50, 33, 13.5)}
          fill="url(#gold)"
          stroke="#b45309"
          strokeWidth="0.8"
          strokeLinejoin="round"
        />
        {full && (
          <text
            x="50"
            y="90"
            textAnchor="middle"
            fontSize="23"
            fontWeight="900"
            fill="#fde68a"
            fontFamily={FONT}
            letterSpacing="1"
          >
            VB2
          </text>
        )}
      </g>
    </svg>
  );
};

export const LogoComp: React.FC<{ detail: 'full' | 'icon' }> = ({ detail }) => (
  <AbsoluteFill>
    <LogoSvg detail={detail} />
  </AbsoluteFill>
);

/** Ảnh bìa 1200x630 (OG, banner, bài viết) */
export const CoverComp: React.FC<{ tag: string; title: string; subtitle: string }> = ({
  tag,
  title,
  subtitle,
}) => (
  <AbsoluteFill
    style={{
      fontFamily: FONT,
      background: 'radial-gradient(circle at 80% 45%, #1d5a42 0%, #0f2d22 45%, #081a12 100%)',
    }}
  >
    {/* khung viền */}
    <div
      style={{
        position: 'absolute',
        inset: 24,
        borderRadius: 36,
        border: '2px solid rgba(251,191,36,0.35)',
      }}
    />
    {[
      { l: 24, t: 24 },
      { r: 24, t: 24 },
      { l: 24, b: 24 },
      { r: 24, b: 24 },
    ].map((p, i) => (
      <div
        key={i}
        style={{
          position: 'absolute',
          width: 14,
          height: 14,
          borderRadius: 14,
          background: '#fbbf24',
          marginLeft: -7,
          marginTop: -7,
          left: p.l !== undefined ? p.l : undefined,
          right: p.r !== undefined ? p.r + 0 : undefined,
          top: p.t !== undefined ? p.t : undefined,
          bottom: p.b !== undefined ? p.b : undefined,
          transform: `translate(${p.r !== undefined ? 7 : 0}px, ${p.b !== undefined ? 7 : 0}px)`,
        }}
      />
    ))}

    {/* nội dung bên trái */}
    <div style={{ position: 'absolute', left: 80, top: 88, width: 650 }}>
      <div
        style={{
          display: 'inline-block',
          background: 'rgba(5,150,105,0.35)',
          border: '2px solid #34d399',
          color: '#fde68a',
          fontWeight: 800,
          fontSize: 20,
          letterSpacing: 3,
          padding: '10px 30px',
          borderRadius: 999,
        }}
      >
        {tag}
      </div>
      <div
        style={{
          marginTop: 34,
          color: '#fff',
          fontWeight: 900,
          fontSize: title.length > 24 ? 54 : 62,
          lineHeight: 1.12,
          letterSpacing: 2,
        }}
      >
        {title}
      </div>
      <div style={{ marginTop: 26, color: '#a7f3d0', fontWeight: 700, fontSize: 25, lineHeight: 1.35 }}>
        {subtitle}
      </div>
      <div
        style={{
          marginTop: 34,
          width: 220,
          height: 6,
          borderRadius: 6,
          background: 'linear-gradient(90deg,#f59e0b,#fde68a)',
        }}
      />
    </div>

    {/* logo bên phải */}
    <div
      style={{
        position: 'absolute',
        right: 96,
        top: 140,
        width: 320,
        height: 320,
        borderRadius: 72,
        overflow: 'hidden',
        boxShadow: '0 30px 80px rgba(0,0,0,0.5), 0 0 0 4px rgba(251,191,36,0.5)',
      }}
    >
      <LogoSvg detail="full" />
    </div>

    {/* chân trang */}
    <div style={{ position: 'absolute', left: 80, bottom: 70 }}>
      <div style={{ color: '#fbbf24', fontWeight: 800, fontSize: 22, letterSpacing: 2 }}>
        THI ONLINE VB2 • onthivb2.io.vn
      </div>
      <div style={{ marginTop: 8, color: '#a7f3d0', fontWeight: 500, fontSize: 18 }}>
        Chuẩn hoá 4 mã ca thi CA1 - CA2 - CA3 - CA4 Bộ Công An
      </div>
    </div>
  </AbsoluteFill>
);
