import React from 'react';
import { Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import {
  C,
  FONT,
  Card,
  Cursor,
  Pill,
  ProgressBar,
  SceneFrame,
  clamp,
  typed,
  useEnter,
} from './components';

/* ───────────── CẢNH 1: GIỚI THIỆU ───────────── */
export const SceneIntro: React.FC<{ duration: number }> = ({ duration }) => {
  const frame = useCurrentFrame();
  const fade = interpolate(frame, [0, 10, duration - 12, duration], [0, 1, 1, 0], clamp);
  const logo = useEnter(4, true);
  const t1 = useEnter(24);
  const t2 = useEnter(40);
  const t3 = useEnter(58);
  const pulse = 1 + Math.sin(frame / 8) * 0.012;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        opacity: fade,
        fontFamily: FONT,
        background: `radial-gradient(circle at 50% 30%, ${C.green2} 0%, ${C.green} 50%, ${C.green3} 100%)`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: 60,
      }}
    >
      <div
        style={{
          width: 320,
          height: 320,
          borderRadius: 320,
          background: 'rgba(255,255,255,0.08)',
          border: '4px solid rgba(251,191,36,0.6)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transform: `scale(${logo * pulse})`,
          boxShadow: '0 0 120px rgba(251,191,36,0.35)',
        }}
      >
        <Img src={staticFile('logo.png')} style={{ width: 230, height: 230, objectFit: 'contain' }} />
      </div>

      <div
        style={{
          marginTop: 60,
          color: C.amber,
          fontSize: 120,
          fontWeight: 900,
          letterSpacing: 4,
          opacity: t1,
          transform: `translateY(${(1 - t1) * 50}px)`,
        }}
      >
        THI ONLINE VB2
      </div>
      <div
        style={{
          marginTop: 14,
          color: '#fff',
          fontSize: 54,
          fontWeight: 700,
          opacity: t2,
          transform: `translateY(${(1 - t2) * 40}px)`,
        }}
      >
        Văn bằng 2 • Công an nhân dân
      </div>
      <div
        style={{
          marginTop: 70,
          background: 'rgba(0,0,0,0.5)',
          border: '2px solid rgba(251,191,36,0.55)',
          borderRadius: 36,
          padding: '28px 40px',
          color: '#fff',
          fontSize: 48,
          fontWeight: 700,
          lineHeight: 1.3,
          opacity: t3,
          transform: `translateY(${(1 - t3) * 40}px)`,
        }}
      >
        Ôn thi Văn bằng 2 CAND chưa bao giờ dễ đến thế!
      </div>
    </div>
  );
};

/* ───────────── CẢNH 2: 4 MÃ ĐỀ ───────────── */
const EXAMS = [
  { code: 'CA1', name: 'Toán cao cấp', q: 50, color: '#2563eb' },
  { code: 'CA2', name: 'Kinh tế vĩ mô', q: 50, color: '#059669' },
  { code: 'CA3', name: 'Triết học Mác - Lênin', q: 60, color: '#7c3aed' },
  { code: 'CA4', name: 'Nhà nước và pháp luật', q: 60, color: '#d97706' },
];

export const SceneLibrary: React.FC<{ duration: number }> = ({ duration }) => {
  const frame = useCurrentFrame();
  return (
    <SceneFrame
      duration={duration}
      tag="THƯ VIỆN ĐỀ"
      title="Đủ 4 mã đề CA1 – CA4"
      caption="Chuẩn cấu trúc đề Bộ Công An: Toán, Kinh tế, Triết học, Pháp luật"
    >
      <Card style={{ padding: 40, height: 1070 }}>
        <div
          style={{
            background: C.bg,
            border: `2px solid ${C.line}`,
            borderRadius: 24,
            padding: '22px 28px',
            fontSize: 34,
            color: C.slate,
            fontWeight: 600,
          }}
        >
          🔍 {typed('Tìm đề thi theo mã hoặc tên...', frame, 10, 70)}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 28, marginTop: 36 }}>
          {EXAMS.map((e, i) => {
            const p = useEnter(26 + i * 12, true);
            return (
              <div
                key={e.code}
                style={{
                  borderRadius: 32,
                  border: `3px solid ${e.color}`,
                  background: '#fff',
                  padding: 32,
                  height: 380,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  transform: `scale(${0.6 + p * 0.4})`,
                  opacity: p,
                  boxShadow: '0 14px 40px rgba(0,0,0,0.12)',
                }}
              >
                <div
                  style={{
                    background: e.color,
                    color: '#fff',
                    fontSize: 64,
                    fontWeight: 900,
                    borderRadius: 24,
                    padding: '12px 0',
                    textAlign: 'center',
                  }}
                >
                  {e.code}
                </div>
                <div style={{ fontSize: 44, fontWeight: 800, lineHeight: 1.15 }}>{e.name}</div>
                <Pill bg={C.emeraldSoft} size={30}>
                  {e.q} câu hỏi • 150 phút
                </Pill>
              </div>
            );
          })}
        </div>
        <div style={{ marginTop: 34, display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <Pill bg="#fef3c7" color="#92400e">Đề công khai</Pill>
          <Pill bg="#e0e7ff" color="#3730a3">Đề riêng tư của bạn</Pill>
          <Pill bg="#fee2e2" color="#991b1b">Có file đáp án</Pill>
        </div>
      </Card>
    </SceneFrame>
  );
};

/* ───────────── CẢNH 3: LÀM BÀI THI ───────────── */
export const SceneExam: React.FC<{ duration: number }> = ({ duration }) => {
  const frame = useCurrentFrame();
  const secs = 150 * 60 - Math.floor(frame / 30) * 7;
  const mm = String(Math.floor(secs / 60)).padStart(2, '0');
  const ss = String(secs % 60).padStart(2, '0');
  const chosen = frame >= 120;
  const saved = frame >= 150;
  const answered = Math.floor(interpolate(frame, [100, 330], [11, 44], clamp));

  const opts = [
    { k: 'A', t: '1' },
    { k: 'B', t: '5' },
    { k: 'C', t: '7' },
    { k: 'D', t: '9' },
  ];

  return (
    <SceneFrame
      duration={duration}
      tag="LÀM BÀI THI"
      title="Thi thử như thi thật"
      caption="Đồng hồ đếm ngược, tự lưu nháp liên tục – mở lại không mất bài"
    >
      <Card style={{ padding: 40, height: 1070 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Pill bg={C.green} color={C.amber} size={34}>CA1 • Toán cao cấp</Pill>
          <Pill bg="#fee2e2" color={C.red} size={40}>⏱ {mm}:{ss}</Pill>
        </div>

        <div style={{ marginTop: 34 }}>
          <div style={{ fontSize: 30, fontWeight: 800, color: C.slate }}>Câu 12 / 50</div>
          <ProgressBar value={answered / 50} />
        </div>

        <div style={{ marginTop: 34, fontSize: 48, fontWeight: 800, lineHeight: 1.3 }}>
          Giá trị lớn nhất của hàm số y = 2x + 1 trên đoạn [0; 3] là?
        </div>

        <div style={{ marginTop: 34, display: 'flex', flexDirection: 'column', gap: 20 }}>
          {opts.map((o) => {
            const sel = chosen && o.k === 'C';
            return (
              <div
                key={o.k}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 24,
                  padding: '22px 28px',
                  borderRadius: 26,
                  border: `3px solid ${sel ? C.emerald : C.line}`,
                  background: sel ? C.emeraldSoft : '#fff',
                  fontSize: 44,
                  fontWeight: 700,
                }}
              >
                <span
                  style={{
                    width: 66,
                    height: 66,
                    borderRadius: 66,
                    background: sel ? C.emerald : C.line,
                    color: sel ? '#fff' : C.slate,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 900,
                  }}
                >
                  {o.k}
                </span>
                {o.t}
              </div>
            );
          })}
        </div>

        <div style={{ marginTop: 34, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Pill
            bg={saved ? C.emeraldSoft : '#f1f5f9'}
            color={saved ? C.emerald : C.slate}
            size={30}
          >
            {saved ? '✓ Đã tự lưu nháp' : 'Đang làm bài...'}
          </Pill>
          <Pill bg={C.red} color="#fff" size={34} style={{ padding: '14px 40px' }}>
            Nộp bài
          </Pill>
        </div>

        <Cursor
          keys={[
            { f: 40, x: 880, y: 160 },
            { f: 105, x: 200, y: 800 },
            { f: 330, x: 800, y: 975 },
          ]}
          clicks={[120, 320]}
        />
      </Card>
    </SceneFrame>
  );
};

/* ───────────── CẢNH 4: KẾT QUẢ ───────────── */
export const SceneResult: React.FC<{ duration: number }> = ({ duration }) => {
  const frame = useCurrentFrame();
  const score = Math.round(interpolate(frame, [20, 110], [0, 86], clamp));
  const R = 190;
  const circ = 2 * Math.PI * R;
  const dash = circ * (score / 100);
  const row1 = useEnter(90);
  const row2 = useEnter(104);
  const row3 = useEnter(120, true);

  return (
    <SceneFrame
      duration={duration}
      tag="KẾT QUẢ"
      title="Chấm điểm tức thì"
      caption="Điểm thang 100 (Tự luận 30đ + Trắc nghiệm 70đ), kèm lời giải từng câu"
    >
      <Card style={{ padding: 44, height: 1070 }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 10 }}>
          <svg width="480" height="480" viewBox="0 0 480 480">
            <circle cx="240" cy="240" r={R} stroke={C.line} strokeWidth="38" fill="none" />
            <circle
              cx="240"
              cy="240"
              r={R}
              stroke={C.emerald}
              strokeWidth="38"
              fill="none"
              strokeLinecap="round"
              strokeDasharray={`${dash} ${circ}`}
              transform="rotate(-90 240 240)"
            />
            <text x="240" y="262" textAnchor="middle" fontSize="150" fontWeight="900" fill={C.green} fontFamily={FONT}>
              {score}
            </text>
            <text x="240" y="330" textAnchor="middle" fontSize="44" fontWeight="700" fill={C.slate} fontFamily={FONT}>
              / 100 điểm
            </text>
          </svg>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 22, marginTop: 20 }}>
          {[
            { l: 'Phần I: Tự luận xã hội', v: '24 / 30', p: row1, c: '#d97706' },
            { l: 'Phần II: Trắc nghiệm & điền khuyết', v: '62 / 70', p: row2, c: C.emerald },
          ].map((r) => (
            <div
              key={r.l}
              style={{
                opacity: r.p,
                transform: `translateX(${(1 - r.p) * 80}px)`,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '26px 32px',
                borderRadius: 26,
                background: C.bg,
                fontSize: 38,
                fontWeight: 800,
              }}
            >
              <span>{r.l}</span>
              <span style={{ color: r.c }}>{r.v}</span>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 30, textAlign: 'center', opacity: row3, transform: `scale(${0.7 + row3 * 0.3})` }}>
          <Pill bg={C.green} color={C.amber} size={42} style={{ padding: '18px 44px' }}>
            📖 Xem lời giải chi tiết
          </Pill>
        </div>
      </Card>
    </SceneFrame>
  );
};

/* ───────────── CẢNH 5: UPLOAD ĐỀ ───────────── */
export const SceneUpload: React.FC<{ duration: number }> = ({ duration }) => {
  const frame = useCurrentFrame();
  const fileIn = interpolate(frame, [30, 70], [0, 1], clamp);
  const prog = interpolate(frame, [110, 250], [0, 1], clamp);
  const done = frame >= 255;
  const steps = [
    { t: 'Đang đọc nội dung tệp...', at: 110 },
    { t: 'Nhận diện công thức Toán & bảng biểu...', at: 160 },
    { t: 'Bóc tách 50 câu hỏi, đáp án...', at: 205 },
  ];
  const current = [...steps].reverse().find((s) => frame >= s.at);
  const statP0 = useEnter(258, true);
  const statP1 = useEnter(266, true);
  const statP2 = useEnter(274, true);
  const statPs = [statP0, statP1, statP2];

  return (
    <SceneFrame
      duration={duration}
      tag="UPLOAD ĐỀ BẰNG AI"
      title="Tải đề PDF / Word lên"
      caption="Hỗ trợ PDF và Word (.docx, .doc) dưới 2MB – AI tự bóc tách từng câu hỏi"
    >
      <Card style={{ padding: 44, height: 1070 }}>
        <div
          style={{
            border: `5px dashed ${frame < 70 ? C.amber : C.emerald}`,
            borderRadius: 40,
            height: 360,
            background: frame < 70 ? '#fffbeb' : C.emeraldSoft,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 16,
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <div style={{ fontSize: 90 }}>{frame < 70 ? '☁️' : '📄'}</div>
          <div style={{ fontSize: 38, fontWeight: 800, color: C.green, opacity: 1 - fileIn }}>
            Kéo thả hoặc chọn tệp đề thi
          </div>
          <div style={{ fontSize: 28, color: C.slate, fontWeight: 600, opacity: 1 - fileIn }}>
            PDF • Word (.docx, .doc) • Tối đa 2MB
          </div>
          <div
            style={{
              position: 'absolute',
              left: 200 + (1 - fileIn) * 600,
              top: 255,
              opacity: fileIn,
              transform: `rotate(${(1 - fileIn) * 14}deg)`,
              background: '#fff',
              border: `3px solid ${C.emerald}`,
              borderRadius: 22,
              padding: '14px 28px',
              fontSize: 32,
              fontWeight: 800,
              color: C.green,
              boxShadow: '0 10px 30px rgba(0,0,0,0.18)',
            }}
          >
            📎 De-thi-CA1.docx · 1.4 MB
          </div>
        </div>

        <div style={{ marginTop: 38 }}>
          <div style={{ fontSize: 36, fontWeight: 800, marginBottom: 16, color: C.green }}>
            {done ? '✓ Bóc tách hoàn tất' : current ? current.t : 'Sẵn sàng bóc tách...'}
          </div>
          <ProgressBar value={done ? 1 : prog} height={30} color={done ? C.emerald : C.amber} />
        </div>

        {done && (
          <div style={{ marginTop: 40, display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr 1fr',
                gap: 18,
              }}
            >
              {[
                { l: 'Trắc nghiệm', v: '45 câu', c: '#2563eb' },
                { l: 'Trả lời ngắn', v: '5 câu', c: '#059669' },
                { l: 'Đủ chuẩn', v: '50/50', c: '#d97706' },
              ].map((s, i) => {
                const p = statPs[i];
                return (
                  <div
                    key={s.l}
                    style={{
                      background: C.bg,
                      borderRadius: 24,
                      padding: '24px 10px',
                      textAlign: 'center',
                      transform: `scale(${0.6 + p * 0.4})`,
                      opacity: p,
                    }}
                  >
                    <div style={{ fontSize: 26, fontWeight: 700, color: C.slate }}>{s.l}</div>
                    <div style={{ fontSize: 48, fontWeight: 900, color: s.c }}>{s.v}</div>
                  </div>
                );
              })}
            </div>
            <Pill bg={C.green} color={C.amber} size={38} style={{ alignSelf: 'center', padding: '16px 44px' }}>
              💾 Lưu vào kho đề của bạn
            </Pill>
          </div>
        )}
      </Card>
    </SceneFrame>
  );
};

/* ───────────── CẢNH 6: SOẠN ĐỀ THỦ CÔNG + CÔNG THỨC ───────────── */
const Frac: React.FC<{ n: string; d: string; size?: number }> = ({ n, d, size = 56 }) => (
  <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', verticalAlign: 'middle', margin: '0 8px', fontSize: size, fontWeight: 700, lineHeight: 1.05 }}>
    <span style={{ padding: '0 8px', borderBottom: `4px solid ${C.ink}` }}>{n}</span>
    <span style={{ padding: '0 8px' }}>{d}</span>
  </span>
);

export const SceneManual: React.FC<{ duration: number }> = ({ duration }) => {
  const frame = useCurrentFrame();
  const dialogIn = interpolate(frame, [130, 160], [0, 1], clamp);
  const dialogOut = interpolate(frame, [275, 295], [1, 0], clamp);
  const dlg = Math.min(dialogIn, dialogOut);
  const inserted = frame >= 290;
  const fillPlaceholder = frame >= 190;

  return (
    <SceneFrame
      duration={duration}
      tag="SOẠN ĐỀ THỦ CÔNG"
      title="Gõ công thức Toán dễ dàng"
      caption="Hệ thống bận? Tự soạn cả 4 mã đề, gõ công thức trực quan như viết ra giấy"
    >
      <Card style={{ padding: 40, height: 1070, overflow: 'hidden' }}>
        <div style={{ display: 'flex', gap: 14 }}>
          {['CA1', 'CA2', 'CA3', 'CA4'].map((c) => (
            <div
              key={c}
              style={{
                flex: 1,
                textAlign: 'center',
                padding: '16px 0',
                borderRadius: 22,
                fontSize: 36,
                fontWeight: 900,
                background: c === 'CA1' ? C.green : C.bg,
                color: c === 'CA1' ? C.amber : C.slate,
              }}
            >
              {c}
            </div>
          ))}
        </div>

        <div style={{ marginTop: 34, fontSize: 32, fontWeight: 800, color: C.slate }}>
          Nội dung câu hỏi
        </div>

        <div style={{ display: 'flex', gap: 12, marginTop: 14, alignItems: 'center' }}>
          <span
            style={{
              background: C.green,
              color: C.amber,
              borderRadius: 18,
              padding: '12px 26px',
              fontSize: 34,
              fontWeight: 900,
            }}
          >
            ∑ Công thức
          </span>
          {['a/b', 'x²', '√', '∫'].map((s) => (
            <span key={s} style={{ background: '#f1f5f9', borderRadius: 16, padding: '12px 20px', fontSize: 32, fontWeight: 800, border: `2px solid ${C.line}` }}>
              {s}
            </span>
          ))}
        </div>

        <div
          style={{
            marginTop: 20,
            border: `3px solid ${C.line}`,
            borderRadius: 26,
            background: C.bg,
            padding: 30,
            minHeight: 230,
            fontSize: 46,
            fontWeight: 700,
            lineHeight: 1.7,
          }}
        >
          {typed('Tính tích phân sau: ', frame, 10, 70)}
          {inserted && (
            <span style={{ fontSize: 50 }}>
              ∫₀¹ x² dx = <Frac n="1" d="3" size={50} />
            </span>
          )}
        </div>

        <div style={{ marginTop: 30, display: 'flex', flexDirection: 'column', gap: 16 }}>
          {['A. 1/2', 'B. 1/3', 'C. 2/3', 'D. 1'].map((o, i) => (
            <div
              key={o}
              style={{
                padding: '18px 26px',
                borderRadius: 22,
                border: `3px solid ${i === 1 && inserted ? C.emerald : C.line}`,
                background: i === 1 && inserted ? C.emeraldSoft : '#fff',
                fontSize: 38,
                fontWeight: 700,
              }}
            >
              {o}
            </div>
          ))}
        </div>

        {/* Hộp thoại gõ công thức */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `rgba(15,23,42,${0.55 * dlg})`,
            display: dlg > 0 ? 'flex' : 'none',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 44,
          }}
        >
          <div
            style={{
              width: 860,
              background: '#fff',
              borderRadius: 40,
              padding: 40,
              boxShadow: '0 30px 90px rgba(0,0,0,0.45)',
              transform: `scale(${0.8 + dlg * 0.2}) translateY(${(1 - dlg) * 60}px)`,
              opacity: dlg,
            }}
          >
            <div style={{ fontSize: 40, fontWeight: 900, color: C.green }}>Chèn công thức Toán</div>
            <div
              style={{
                marginTop: 24,
                border: `3px solid #cbd5e1`,
                borderRadius: 26,
                padding: '30px 20px',
                textAlign: 'center',
                minHeight: 170,
                fontSize: 64,
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {fillPlaceholder ? (
                <span>
                  ∫₀¹ x² dx = <Frac n="1" d="3" />
                </span>
              ) : (
                <span style={{ color: '#94a3b8' }}>
                  ∫ ▢ dx = <Frac n="▢" d="▢" />
                </span>
              )}
            </div>
            <div style={{ marginTop: 24, display: 'flex', gap: 14, flexWrap: 'wrap' }}>
              {['a/b', 'xⁿ', '√', '∫', 'lim', '{ hệ', '[ ]', 'π'].map((s) => (
                <span key={s} style={{ background: '#f1f5f9', border: `2px solid ${C.line}`, borderRadius: 16, padding: '12px 22px', fontSize: 34, fontWeight: 800 }}>
                  {s}
                </span>
              ))}
            </div>
            <div style={{ marginTop: 28, textAlign: 'right' }}>
              <Pill bg={C.green} color="#fff" size={34} style={{ padding: '14px 36px' }}>
                Chèn vào câu hỏi
              </Pill>
            </div>
          </div>
        </div>

        <Cursor
          keys={[
            { f: 70, x: 150, y: 270 },
            { f: 110, x: 170, y: 255 },
            { f: 200, x: 800, y: 700 },
            { f: 262, x: 800, y: 740 },
          ]}
          clicks={[120, 275]}
        />
      </Card>
    </SceneFrame>
  );
};

/* ───────────── CẢNH 7: KHO ĐỀ & LỊCH SỬ ───────────── */
export const SceneHistory: React.FC<{ duration: number }> = ({ duration }) => {
  const rows = [
    { code: 'CA2', t: 'Đề thi CA2 - Kinh tế vĩ mô', s: 'Riêng tư (Chỉ bạn)', score: '86', color: '#059669' },
    { code: 'CA1', t: 'Đề thi CA1 - Toán cao cấp', s: 'Riêng tư (Chỉ bạn)', score: '78', color: '#2563eb' },
    { code: 'CA3', t: 'Đề ôn CA3 - Triết học', s: 'Riêng tư (Chỉ bạn)', score: '91', color: '#7c3aed' },
  ];
  return (
    <SceneFrame
      duration={duration}
      tag="KHO ĐỀ CÁ NHÂN"
      title="Lưu trữ & theo dõi tiến bộ"
      caption="Đề của bạn được bảo mật riêng tư, xem lại điểm và lời giải bất cứ lúc nào"
    >
      <Card style={{ padding: 40, height: 1070 }}>
        <div style={{ fontSize: 40, fontWeight: 900, color: C.green, marginBottom: 24 }}>
          🔒 Kho đề của bạn
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {rows.map((r, i) => {
            const p = useEnter(14 + i * 14, true);
            return (
              <div
                key={r.t}
                style={{
                  borderRadius: 30,
                  border: `3px solid ${C.line}`,
                  padding: 28,
                  display: 'flex',
                  gap: 24,
                  alignItems: 'center',
                  opacity: p,
                  transform: `translateX(${(1 - p) * 120}px)`,
                  background: '#fff',
                  boxShadow: '0 10px 30px rgba(0,0,0,0.08)',
                }}
              >
                <div
                  style={{
                    width: 120,
                    height: 120,
                    borderRadius: 28,
                    background: r.color,
                    color: '#fff',
                    fontSize: 46,
                    fontWeight: 900,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {r.code}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 38, fontWeight: 800, lineHeight: 1.15 }}>{r.t}</div>
                  <div style={{ marginTop: 10 }}>
                    <Pill bg="#fef3c7" color="#92400e" size={24}>{r.s}</Pill>
                  </div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 56, fontWeight: 900, color: r.color }}>{r.score}</div>
                  <div style={{ fontSize: 24, fontWeight: 700, color: C.slate }}>điểm</div>
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ marginTop: 34, display: 'flex', gap: 18, flexWrap: 'wrap' }}>
          <Pill bg={C.green} color={C.amber} size={34} style={{ padding: '14px 34px' }}>▶ Vào thi ngay</Pill>
          <Pill bg="#f1f5f9" color={C.green} size={34} style={{ padding: '14px 34px' }}>Xem chi tiết</Pill>
          <Pill bg="#fee2e2" color={C.red} size={34} style={{ padding: '14px 34px' }}>🗑 Xoá đề</Pill>
        </div>
      </Card>
    </SceneFrame>
  );
};

/* ───────────── CẢNH 8: KÊU GỌI HÀNH ĐỘNG ───────────── */
export const SceneOutro: React.FC<{ duration: number }> = ({ duration }) => {
  const frame = useCurrentFrame();
  const fade = interpolate(frame, [0, 12, duration - 20, duration], [0, 1, 1, 0], clamp);
  const logo = useEnter(4, true);
  const items = [
    '4 mã đề CA1 – CA2 – CA3 – CA4',
    'Làm bài, chấm điểm & lời giải tức thì',
    'Upload đề PDF / Word bằng AI',
    'Soạn đề thủ công, gõ công thức Toán',
    'Chạy mượt trên điện thoại',
  ];
  const cta = useEnter(90, true);
  const pulse = 1 + Math.sin(frame / 5) * 0.03;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        opacity: fade,
        fontFamily: FONT,
        background: `radial-gradient(circle at 50% 25%, ${C.green2} 0%, ${C.green} 55%, ${C.green3} 100%)`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '260px 60px 0',
        textAlign: 'center',
      }}
    >
      <Img
        src={staticFile('logo.png')}
        style={{ width: 220, height: 220, objectFit: 'contain', transform: `scale(${logo})` }}
      />
      <div style={{ marginTop: 24, color: C.amber, fontSize: 96, fontWeight: 900, letterSpacing: 3 }}>
        THI ONLINE VB2
      </div>
      <div style={{ color: '#fff', fontSize: 46, fontWeight: 700, marginTop: 6 }}>
        Ôn thi Văn bằng 2 Công an nhân dân
      </div>

      <div style={{ marginTop: 56, display: 'flex', flexDirection: 'column', gap: 22, alignItems: 'flex-start' }}>
        {items.map((t, i) => {
          const p = useEnter(18 + i * 10);
          return (
            <div
              key={t}
              style={{
                color: '#fff',
                fontSize: 44,
                fontWeight: 700,
                opacity: p,
                transform: `translateX(${(1 - p) * 70}px)`,
                display: 'flex',
                gap: 18,
                alignItems: 'center',
              }}
            >
              <span style={{ color: C.amber, fontSize: 52 }}>✔</span>
              {t}
            </div>
          );
        })}
      </div>

      <div
        style={{
          marginTop: 80,
          background: C.red,
          color: '#fff',
          fontSize: 56,
          fontWeight: 900,
          padding: '34px 70px',
          borderRadius: 999,
          boxShadow: '0 20px 60px rgba(193,18,31,0.55)',
          opacity: cta,
          transform: `scale(${(0.7 + cta * 0.3) * pulse})`,
        }}
      >
        Thi thử ngay – Miễn phí!
      </div>
      <div
        style={{
          marginTop: 36,
          color: C.amber,
          fontSize: 62,
          fontWeight: 900,
          opacity: cta,
          letterSpacing: 1,
        }}
      >
        onthivb2.io.vn
      </div>
    </div>
  );
};
