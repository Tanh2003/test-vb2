import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  HelpCircle,
  PlayCircle,
  Shield,
  Upload,
} from 'lucide-react';
import Header from '@/components/common/Header';
import Footer from '@/components/common/Footer';
import { PAPER_META, PaperCode } from '@/types/exam';
import { CA_SEO_DATA, SITE_URL } from '@/lib/seo-data';
import { getPublicExamsCached } from '@/lib/seo-server';

interface PageProps {
  params: Promise<{ ca: string }>;
}

const VALID_CODES: PaperCode[] = ['CA1', 'CA2', 'CA3', 'CA4'];

function resolvePaperCode(raw: string): PaperCode | null {
  const upper = raw.trim().toUpperCase() as PaperCode;
  return VALID_CODES.includes(upper) ? upper : null;
}

export function generateStaticParams() {
  return VALID_CODES.map((code) => ({ ca: code.toLowerCase() }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { ca } = await params;
  const code = resolvePaperCode(ca);
  if (!code) {
    return {
      title: 'Không tìm thấy mã đề',
    };
  }

  const info = CA_SEO_DATA[code];
  return {
    title: info.seoTitle,
    description: info.seoDescription,
    keywords: info.keywords,
    alternates: {
      canonical: `/de-thi/${info.slug}`,
    },
    openGraph: {
      title: info.seoTitle,
      description: info.seoDescription,
      url: `${SITE_URL}/de-thi/${info.slug}`,
      type: 'website',
      locale: 'vi_VN',
      images: [
        {
          url: info.coverImage,
          width: 1200,
          height: 630,
          alt: `${info.code} - ${info.subject} Văn bằng 2 CAND`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: info.seoTitle,
      description: info.seoDescription,
      images: [info.coverImage],
    },
  };
}

async function SubjectPageContent({ params }: PageProps) {
  const { ca } = await params;
  const code = resolvePaperCode(ca);
  if (!code) {
    notFound();
  }

  const info = CA_SEO_DATA[code];
  const meta = PAPER_META[code];
  const shortCount = meta.expectedQuestions - meta.mcqUntil;

  const allPublicExams = await getPublicExamsCached();
  const subjectExams = allPublicExams.filter(
    (e) => (e.paperCode || e.examCode || '').toUpperCase() === code
  );
  const otherCodes = VALID_CODES.filter((c) => c !== code);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Trang chủ',
            item: SITE_URL,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Ngân hàng đề thi',
            item: `${SITE_URL}/select-exam`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: `Mã đề ${info.code} – ${info.subject}`,
            item: `${SITE_URL}/de-thi/${info.slug}`,
          },
        ],
      },
      {
        '@type': 'Course',
        name: `Luyện thi Văn bằng 2 CAND mã ${info.code} – ${info.subject}`,
        description: info.seoDescription,
        provider: {
          '@type': 'EducationalOrganization',
          name: 'Thi Online VB2 CAND',
          url: SITE_URL,
        },
      },
      {
        '@type': 'FAQPage',
        mainEntity: info.faqs.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: f.answer,
          },
        })),
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#f7f8f7] text-slate-800 font-sans flex flex-col justify-between">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Header />

      {/* Hero Section */}
      <section className="bg-[#0f2d22] text-white py-10 sm:py-14">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs text-emerald-200/80"
          >
            <Link href="/" className="hover:text-amber-300 transition">
              Trang chủ
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-emerald-400/60" />
            <Link href="/select-exam" className="hover:text-amber-300 transition">
              Ngân hàng đề thi
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-emerald-400/60" />
            <span className="text-amber-300 font-bold">
              Mã đề {info.code} – {info.subject}
            </span>
          </nav>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-4 max-w-3xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-900/90 border border-emerald-700 text-amber-300 text-xs font-extrabold uppercase tracking-wider">
                <Shield className="w-3.5 h-3.5 text-amber-400" />
                <span>
                  {info.code} &bull; {info.groupLabel}
                </span>
              </div>

              <h1 className="text-2xl sm:text-4xl font-black text-white leading-tight">
                Đề thi thử {info.code} – {info.subject} Văn Bằng 2 CAND
              </h1>

              <p className="text-sm sm:text-base text-emerald-100/90 leading-relaxed">
                {info.structureSummary}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href={`/exam?ca=${info.code}`}
                  className="px-6 py-3 rounded-xl bg-[#c1121f] hover:bg-[#a50f1a] text-white font-bold text-sm shadow-md transition active:scale-[0.98] inline-flex items-center gap-2"
                >
                  <PlayCircle className="w-4 h-4" />
                  <span>Thi thử ngay {info.code}</span>
                </Link>
                <Link
                  href={`/import?ca=${info.code}`}
                  className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-emerald-400/30 text-amber-300 font-bold text-sm transition inline-flex items-center gap-2"
                >
                  <Upload className="w-4 h-4" />
                  <span>Upload đề {info.code}</span>
                </Link>
              </div>
            </div>

            {/* Structure Summary Cards */}
            <div className="grid grid-cols-3 lg:grid-cols-1 gap-2.5 lg:w-64 shrink-0">
              <div className="bg-white/10 border border-white/15 rounded-2xl p-3.5 space-y-0.5">
                <span className="text-[11px] text-emerald-200/80 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-amber-300" />
                  Thời gian
                </span>
                <div className="text-lg font-black text-white">150 phút</div>
              </div>
              <div className="bg-white/10 border border-white/15 rounded-2xl p-3.5 space-y-0.5">
                <span className="text-[11px] text-emerald-200/80 flex items-center gap-1">
                  <Award className="w-3.5 h-3.5 text-amber-300" />
                  Thang điểm
                </span>
                <div className="text-lg font-black text-white">100 điểm</div>
              </div>
              <div className="bg-white/10 border border-white/15 rounded-2xl p-3.5 space-y-0.5">
                <span className="text-[11px] text-emerald-200/80 flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5 text-amber-300" />
                  Số câu Phần II
                </span>
                <div className="text-lg font-black text-white">
                  {meta.expectedQuestions} câu
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-10 flex-1">
        {/* Cấu trúc chi tiết & Trọng tâm kiến thức */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
            <h2 className="text-lg sm:text-xl font-extrabold text-[#0f2d22] flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-emerald-700" />
              <span>Trọng tâm kiến thức ôn tập môn {info.subject}</span>
            </h2>
            <ul className="space-y-2.5 text-sm text-slate-700">
              {info.topics.map((topic, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-1" />
                  <span>{topic}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <h2 className="text-lg sm:text-xl font-extrabold text-[#0f2d22]">
                Cấu trúc &amp; Đối tượng dự thi {info.code}
              </h2>
              <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-xs sm:text-sm text-slate-700 space-y-1">
                <div className="font-bold text-[#0f2d22]">Cơ cấu câu hỏi Phần II (70 điểm):</div>
                <p>
                  Gồm <strong>{meta.mcqUntil} câu trắc nghiệm</strong> và{' '}
                  <strong>{shortCount} câu trả lời ngắn / điền khuyết</strong>, kết hợp với Phần I Tự luận Nghị luận xã hội (30 điểm).
                </p>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-700 space-y-1">
                <div className="font-bold text-slate-900">Đối tượng phù hợp:</div>
                <p>{info.targetMajors}</p>
              </div>
            </div>

            <Link
              href={`/import/manual?ca=${info.code}`}
              className="text-xs font-bold text-[#0f2d22] hover:text-emerald-800 inline-flex items-center gap-1 underline underline-offset-2 pt-2"
            >
              <span>Tự soạn bộ đề {info.code} thủ công</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>

        {/* Danh sách đề thi thử công khai của mã CA */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-[#0f2d22]">
                Đề thi thử {info.code} – {info.subject} ({subjectExams.length} đề)
              </h2>
              <p className="text-xs text-slate-500">
                Chọn đề bên dưới để vào phòng thi ảo 150 phút và nhận bảng điểm chi tiết ngay sau khi nộp bài.
              </p>
            </div>
            <Link
              href="/select-exam"
              className="text-xs font-bold text-[#0f2d22] hover:underline inline-flex items-center gap-1"
            >
              <span>Xem tất cả ngân hàng đề</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {subjectExams.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {subjectExams.map((exam) => (
                <div
                  key={exam.id}
                  className="bg-white rounded-3xl p-5 border border-slate-200 shadow-2xs hover:shadow-md transition flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-lg bg-[#0f2d22] text-amber-300 text-xs font-black">
                        {info.code}
                      </span>
                      <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        Miễn phí
                      </span>
                    </div>
                    <h3 className="font-extrabold text-sm sm:text-base text-slate-900 line-clamp-2">
                      {exam.title}
                    </h3>
                    <div className="flex items-center gap-3 text-xs text-slate-500">
                      <span>{exam.totalQuestions} câu hỏi</span>
                      <span>&bull;</span>
                      <span>{exam.durationMinutes || exam.duration || 150} phút</span>
                    </div>
                  </div>

                  <Link
                    href={`/exam?id=${encodeURIComponent(exam.id)}&ca=${info.code}`}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#0f2d22] hover:bg-[#184232] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
                  >
                    <PlayCircle className="w-4 h-4 text-amber-300" />
                    <span>Vào thi ngay</span>
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-700">
                Hiện chưa có đề công khai riêng cho mã {info.code}, bạn có thể làm bài thi mẫu chuẩn cấu trúc {info.code} hoặc tự tải đề PDF/Word lên.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link
                  href={`/exam?ca=${info.code}`}
                  className="px-5 py-2.5 rounded-xl bg-[#0f2d22] text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <PlayCircle className="w-4 h-4 text-amber-300" />
                  <span>Làm đề mẫu {info.code}</span>
                </Link>
                <Link
                  href={`/import?ca=${info.code}`}
                  className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Upload className="w-4 h-4" />
                  <span>Upload đề {info.code} của bạn</span>
                </Link>
              </div>
            </div>
          )}
        </section>

        {/* FAQ riêng cho mã đề */}
        <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
          <h2 className="text-lg sm:text-xl font-extrabold text-[#0f2d22] flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-amber-600" />
            <span>Câu hỏi thường gặp về mã đề {info.code}</span>
          </h2>
          <div className="divide-y divide-slate-100">
            {info.faqs.map((faq, idx) => (
              <details key={idx} className="py-3.5 group" open={idx === 0}>
                <summary className="font-bold text-sm text-slate-900 cursor-pointer list-none flex items-center justify-between gap-2">
                  <span>{faq.question}</span>
                  <ChevronRight className="w-4 h-4 text-slate-400 transition-transform group-open:rotate-90 shrink-0" />
                </summary>
                <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* Liên kết sang 3 mã đề còn lại */}
        <section className="space-y-3">
          <h2 className="text-base font-extrabold text-slate-900">
            Xem thêm cấu trúc các mã đề Văn bằng 2 CAND khác
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {otherCodes.map((other) => {
              const oInfo = CA_SEO_DATA[other];
              return (
                <Link
                  key={other}
                  href={`/de-thi/${oInfo.slug}`}
                  className="bg-white p-4 rounded-2xl border border-slate-200 hover:border-emerald-500 transition flex items-center justify-between gap-3 shadow-2xs"
                >
                  <div>
                    <div className="text-xs font-black text-[#0f2d22]">
                      Mã đề {oInfo.code}
                    </div>
                    <div className="text-sm font-bold text-slate-800">
                      {oInfo.subject}
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-emerald-700 shrink-0" />
                </Link>
              );
            })}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default function SubjectLandingPage({ params }: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f7f8f7] flex items-center justify-center p-4">
          <div className="text-sm font-semibold text-slate-600">
            Đang tải thông tin mã đề...
          </div>
        </div>
      }
    >
      <SubjectPageContent params={params} />
    </Suspense>
  );
}
