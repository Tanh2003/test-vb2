import Link from 'next/link';
import Image from 'next/image';

export default function Footer() {
  return (
    <footer className="bg-[#0a2018] text-emerald-100/80 border-t border-emerald-950 mt-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-xs">
        {/* 1. Thương hiệu */}
        <div className="space-y-3">
          <Link href="/" className="inline-flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-white/10 border border-amber-400/30 p-1 flex items-center justify-center shrink-0">
              <Image
                src="/logo.png"
                alt="Logo Thi Online VB2 CAND"
                width={36}
                height={36}
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <div className="text-sm font-extrabold text-amber-400 tracking-wide">
                THI ONLINE VB2
              </div>
              <div className="text-[11px] text-emerald-200/75">
                Văn bằng 2 Công an nhân dân
              </div>
            </div>
          </Link>
          <p className="text-emerald-100/65 leading-relaxed">
            Hệ thống luyện thi trực tuyến Văn bằng 2 Công an nhân dân chuẩn 4 mã đề CA1 – CA4 của Bộ Công An.
          </p>
        </div>

        {/* 2. 4 Mã Đề Thi Chuẩn */}
        <nav aria-label="4 Mã đề thi chuẩn" className="space-y-2.5">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
            4 Mã Đề Thi Chuẩn
          </h2>
          <ul className="space-y-2 text-emerald-100/75">
            <li>
              <Link href="/de-thi/ca1" className="hover:text-amber-300 transition">
                Mã CA1 – Toán cao cấp
              </Link>
            </li>
            <li>
              <Link href="/de-thi/ca2" className="hover:text-amber-300 transition">
                Mã CA2 – Kinh tế vĩ mô
              </Link>
            </li>
            <li>
              <Link href="/de-thi/ca3" className="hover:text-amber-300 transition">
                Mã CA3 – Triết học Mác - Lênin
              </Link>
            </li>
            <li>
              <Link href="/de-thi/ca4" className="hover:text-amber-300 transition">
                Mã CA4 – Nhà nước và Pháp luật
              </Link>
            </li>
          </ul>
        </nav>

        {/* 3. Khám Phá */}
        <nav aria-label="Khám phá" className="space-y-2.5">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
            Khám Phá
          </h2>
          <ul className="space-y-2 text-emerald-100/75">
            <li>
              <Link href="/" className="hover:text-amber-300 transition">
                Thư viện đề
              </Link>
            </li>
            <li>
              <Link href="/select-exam" className="hover:text-amber-300 transition">
                Ngân hàng đề thi
              </Link>
            </li>
            <li>
              <Link href="/blog" className="hover:text-amber-300 transition">
                Tin tức &amp; Kinh nghiệm ôn thi
              </Link>
            </li>
            <li>
              <Link href="/about" className="hover:text-amber-300 transition">
                Giới thiệu hệ thống
              </Link>
            </li>
          </ul>
        </nav>

        {/* 4. Công Cụ Ôn Thi */}
        <nav aria-label="Công cụ ôn thi" className="space-y-2.5">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
            Công Cụ Ôn Thi
          </h2>
          <ul className="space-y-2 text-emerald-100/75">
            <li>
              <Link href="/import" className="hover:text-amber-300 transition">
                Upload đề PDF/Word bằng AI
              </Link>
            </li>
            <li>
              <Link href="/import/manual" className="hover:text-amber-300 transition">
                Soạn đề thi thủ công
              </Link>
            </li>
            <li>
              <Link href="/result" className="hover:text-amber-300 transition">
                Lịch sử &amp; Kết quả thi
              </Link>
            </li>
          </ul>
        </nav>
      </div>

      <div className="border-t border-emerald-950/80 py-4 px-4 text-center text-[11px] text-emerald-100/55">
        &copy; 2026 Thi Online VB2 &bull; onthivb2.io.vn &bull; Chuẩn hoá cấu trúc 4 mã đề CA1 - CA2 - CA3 - CA4 Bộ Công An
      </div>
    </footer>
  );
}
