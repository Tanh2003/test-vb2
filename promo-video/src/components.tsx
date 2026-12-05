import React from 'react';
import {
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

export const C = {
  green: '#0f2d22',
  green2: '#184232',
  green3: '#0a1e16',
  amber: '#fbbf24',
  red: '#c1121f',
  bg: '#f4f6f5',
  ink: '#0f172a',
  slate: '#64748b',
  line: '#e2e8f0',
  emerald: '#059669',
  emeraldSoft: '#ecfdf5',
};

export const FONT =
  "'Segoe UI', 'Helvetica Neue', Arial, 'Noto Sans', sans-serif";

export const clamp = {
  extrapolateLeft: 'clamp' as const,
  extrapolateRight: 'clamp' as const,
};

/** Spring 0 -> 1 mượt, bắt đầu sau `delay` khung hình */
export const useEnter = (delay = 0, bouncy = false): number => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({
    frame: frame - delay,
    fps,
    config: bouncy ? { damping: 12, stiffness: 140 } : { damping: 200 },
  });
};

export const typed = (text: string, frame: number, start: number, end: number): string => {
  const n = Math.floor(interpolate(frame, [start, end], [0, text.length], clamp));
  return text.slice(0, n);
};

/** Nền + tiêu đề + phụ đề cho từng cảnh */
export const SceneFrame: React.FC<{
  duration: number;
  tag: string;
  title: string;
  caption: string;
  children: React.ReactNode;
}> = ({ duration, tag, title, caption, children }) => {
  const frame = useCurrentFrame();
  const fade = interpolate(frame, [0, 12, duration - 12, duration], [0, 1, 1, 0], clamp);
  const titleIn = interpolate(frame, [4, 22], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const capIn = interpolate(frame, [14, 32], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        opacity: fade,
        fontFamily: FONT,
        background: `radial-gradient(circle at 20% 10%, ${C.green2} 0%, ${C.green} 45%, ${C.green3} 100%)`,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          width: 900,
          height: 900,
          borderRadius: 900,
          right: -380,
          top: 700,
          background: 'rgba(251,191,36,0.07)',
        }}
      />
      {/* Tiêu đề */}
      <div
        style={{
          position: 'absolute',
          top: 110,
          left: 60,
          right: 60,
          opacity: titleIn,
          transform: `translateY(${(1 - titleIn) * 30}px)`,
        }}
      >
        <div
          style={{
            display: 'inline-block',
            background: C.amber,
            color: C.green,
            fontWeight: 900,
            fontSize: 34,
            letterSpacing: 2,
            padding: '10px 26px',
            borderRadius: 999,
          }}
        >
          {tag}
        </div>
        <div
          style={{
            marginTop: 26,
            color: '#fff',
            fontWeight: 900,
            fontSize: 78,
            lineHeight: 1.08,
          }}
        >
          {title}
        </div>
      </div>

      {/* Nội dung mô phỏng */}
      <div style={{ position: 'absolute', top: 430, left: 40, right: 40, height: 1070 }}>
        {children}
      </div>

      {/* Phụ đề */}
      <div
        style={{
          position: 'absolute',
          left: 40,
          right: 40,
          bottom: 120,
          opacity: capIn,
          transform: `translateY(${(1 - capIn) * 40}px)`,
        }}
      >
        <div
          style={{
            background: 'rgba(0,0,0,0.62)',
            border: '2px solid rgba(251,191,36,0.55)',
            borderRadius: 36,
            padding: '30px 38px',
            color: '#fff',
            fontSize: 46,
            fontWeight: 700,
            lineHeight: 1.3,
            textAlign: 'center',
          }}
        >
          {caption}
        </div>
      </div>
    </div>
  );
};

export const Card: React.FC<{
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ children, style }) => (
  <div
    style={{
      background: '#fff',
      borderRadius: 44,
      boxShadow: '0 30px 80px rgba(0,0,0,0.35)',
      color: C.ink,
      position: 'relative',
      ...style,
    }}
  >
    {children}
  </div>
);

export const Pill: React.FC<{
  children: React.ReactNode;
  bg?: string;
  color?: string;
  size?: number;
  style?: React.CSSProperties;
}> = ({ children, bg = C.emeraldSoft, color = C.green, size = 28, style }) => (
  <span
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 8,
      background: bg,
      color,
      fontWeight: 800,
      fontSize: size,
      padding: '8px 22px',
      borderRadius: 999,
      ...style,
    }}
  >
    {children}
  </span>
);

/** Con trỏ chuột di chuyển theo các điểm chốt + hiệu ứng bấm */
export const Cursor: React.FC<{
  keys: { f: number; x: number; y: number }[];
  clicks?: number[];
}> = ({ keys, clicks = [] }) => {
  const frame = useCurrentFrame();
  const frames = keys.map((k) => k.f);
  const x = interpolate(frame, frames, keys.map((k) => k.x), {
    ...clamp,
    easing: Easing.inOut(Easing.cubic),
  });
  const y = interpolate(frame, frames, keys.map((k) => k.y), {
    ...clamp,
    easing: Easing.inOut(Easing.cubic),
  });
  const appear = interpolate(frame, [frames[0] - 6, frames[0]], [0, 1], clamp);

  return (
    <div style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none', zIndex: 50 }}>
      {clicks.map((c) => {
        const t = frame - c;
        if (t < 0 || t > 22) return null;
        const s = interpolate(t, [0, 22], [0.3, 2.2], clamp);
        const o = interpolate(t, [0, 22], [0.6, 0], clamp);
        return (
          <div
            key={c}
            style={{
              position: 'absolute',
              left: x - 36,
              top: y - 36,
              width: 72,
              height: 72,
              borderRadius: 72,
              background: 'rgba(251,191,36,0.9)',
              transform: `scale(${s})`,
              opacity: o,
            }}
          />
        );
      })}
      <svg
        width="84"
        height="84"
        viewBox="0 0 24 24"
        style={{
          position: 'absolute',
          left: x - 6,
          top: y - 4,
          opacity: appear,
          filter: 'drop-shadow(0 6px 8px rgba(0,0,0,0.45))',
        }}
      >
        <path d="M4 2 L4 19 L8.5 15 L11.5 22 L14 21 L11 14.2 L17 14 Z" fill="#fff" stroke="#111" strokeWidth="1.2" />
      </svg>
    </div>
  );
};

export const ProgressBar: React.FC<{ value: number; color?: string; height?: number }> = ({
  value,
  color = C.emerald,
  height = 22,
}) => (
  <div style={{ background: C.line, borderRadius: 999, height, overflow: 'hidden' }}>
    <div
      style={{
        width: `${Math.max(0, Math.min(1, value)) * 100}%`,
        height: '100%',
        background: color,
        borderRadius: 999,
      }}
    />
  </div>
);
