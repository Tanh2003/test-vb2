import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  Calendar,
  Loader2,
  Sparkles,
} from 'lucide-react';
import Header from '@/components/common/Header';
import Footer from '@/components/common/Footer';
import AdNativeBanner from '@/components/ads/AdNativeBanner';
import BlogShareButton from '@/components/blog/BlogShareButton';
import { INITIAL_BLOGS, SITE_URL, safeIsoDate } from '@/lib/seo-data';
import {
  getBlogByIdCached,
  getPublishedBlogsCached,
} from '@/lib/seo-server';

interface PageProps {
  params: Promise<{ id: string }>;
}

export function generateStaticParams() {
  return INITIAL_BLOGS.map((b) => ({ id: b.slug || b.id }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;
  const post = await getBlogByIdCached(id);

  if (!post) {
    return {
      title: 'Không tìm thấy bài viết',
      robots: { index: false, follow: false },
    };
  }

  const slugOrId = encodeURIComponent(post.slug || post.id);
  const cover = post.coverImage || '/blog-default.png';

  return {
    title: post.title,
    description: post.summary || post.title,
    alternates: {
      canonical: `/blog/${slugOrId}`,
    },
    openGraph: {
      title: post.title,
      description: post.summary || post.title,
      url: `${SITE_URL}/blog/${slugOrId}`,
      type: 'article',
      locale: 'vi_VN',
      publishedTime: safeIsoDate(post.createdAt),
      modifiedTime: safeIsoDate(post.updatedAt || post.createdAt),
      authors: [post.author || 'Ban Quản Trị Thi Online VB2'],
      images: [
        {
          url: cover,
          width: 1200,
          height: 630,
          alt: post.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.summary || post.title,
      images: [cover],
    },
  };
}

function renderContent(content: string) {
  const lines = content.split('\n');
  return lines.map((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return <div key={idx} className="h-4" />;
    }

    if (trimmed.startsWith('### ')) {
      return (
        <h3 key={idx} className="text-lg font-bold text-slate-900 mt-5 mb-2">
          {trimmed.replace('### ', '')}
        </h3>
      );
    }
    if (trimmed.startsWith('## ')) {
      return (
        <h2
          key={idx}
          className="text-xl font-extrabold text-[#0f2d22] mt-7 mb-3 border-b border-emerald-950/10 pb-2"
        >
          {trimmed.replace('## ', '')}
        </h2>
      );
    }
    if (trimmed.startsWith('# ')) {
      return (
        <h2
          key={idx}
          className="text-2xl font-black text-[#0f2d22] mt-8 mb-4"
        >
          {trimmed.replace('# ', '')}
        </h2>
      );
    }

    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      return (
        <li
          key={idx}
          className="ml-5 list-disc text-slate-700 leading-relaxed text-sm sm:text-base my-1"
        >
          {trimmed.substring(2)}
        </li>
      );
    }

    return (
      <p
        key={idx}
        className="text-slate-700 leading-relaxed text-sm sm:text-base my-2 font-normal"
      >
        {trimmed}
      </p>
    );
  });
}

async function BlogDetailServer({ params }: PageProps) {
  const { id: postId } = await params;
  const [post, allList] = await Promise.all([
    getBlogByIdCached(postId),
    getPublishedBlogsCached(),
  ]);

  if (!post) {
    notFound();
  }

  const relatedPosts = allList
    .filter((p) => p.id !== post.id && p.slug !== post.slug)
    .slice(0, 3);

  const slugOrId = encodeURIComponent(post.slug || post.id);
  const coverUrl = (post.coverImage || '/blog-default.png').startsWith('http')
    ? post.coverImage || '/blog-default.png'
    : `${SITE_URL}${post.coverImage || '/blog-default.png'}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: post.title,
        description: post.summary || post.title,
        image: coverUrl,
        datePublished: safeIsoDate(post.createdAt),
        dateModified: safeIsoDate(post.updatedAt || post.createdAt),
        author: {
          '@type': 'Organization',
          name: post.author || 'Ban Quản Trị Thi Online VB2 CAND',
        },
        publisher: {
          '@type': 'EducationalOrganization',
          name: 'Thi Online VB2 CAND',
          logo: {
            '@type': 'ImageObject',
            url: `${SITE_URL}/logo.png`,
          },
        },
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': `${SITE_URL}/blog/${slugOrId}`,
        },
      },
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
            name: 'Tin tức & Kinh nghiệm',
            item: `${SITE_URL}/blog`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: post.title,
            item: `${SITE_URL}/blog/${slugOrId}`,
          },
        ],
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

      <main className="max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8 flex-1">
        {/* Navigation & Breadcrumb */}
        <div className="flex items-center justify-between text-xs text-slate-500">
          <Link
            href="/blog"
            className="inline-flex items-center gap-1.5 font-bold text-[#0f2d22] hover:text-emerald-950 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Danh sách bài viết</span>
          </Link>

          <BlogShareButton title={post.title} />
        </div>

        {/* Khối Tiêu đề & Metadata */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-900 border border-emerald-300">
              {post.category === 'TIN_TUYEN_SINH'
                ? 'Tin Tuyển Sinh CAND'
                : post.category === 'KINH_NGHIEM_THI'
                  ? 'Kinh Nghiệm Ôn Thi'
                  : 'Quy Chế & Đề Thi'}
            </span>
            <span className="text-xs text-slate-400">&bull;</span>
            <span className="text-xs text-slate-500 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              {new Date(safeIsoDate(post.createdAt)).toLocaleDateString('vi-VN', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black text-slate-900 leading-tight">
            {post.title}
          </h1>

          <div className="p-4 bg-emerald-50/70 border-l-4 border-emerald-700 rounded-r-2xl text-xs sm:text-sm text-emerald-950 font-medium leading-relaxed">
            {post.summary}
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-600 font-medium pt-1">
            <div className="w-7 h-7 rounded-full bg-[#0f2d22] text-amber-300 font-bold flex items-center justify-center text-xs">
              AD
            </div>
            <span>
              Tác giả: <strong>{post.author}</strong>
            </span>
          </div>
        </div>

        {/* Ảnh bìa lớn */}
        <div className="rounded-3xl overflow-hidden shadow-md max-h-[440px] w-full bg-slate-100 border border-slate-200">
          <img
            src={post.coverImage || '/blog-default.png'}
            alt={post.title}
            className="w-full h-full object-cover"
          />
        </div>

        {/* Nội dung chi tiết bài viết */}
        <article className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-sm text-slate-800 leading-relaxed space-y-4">
          {renderContent(post.content)}
        </article>

        <AdNativeBanner />

        {/* Khối Kêu gọi Thí sinh Thi thử */}
        <div className="bg-[#0f2d22] text-white rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-lg">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-400">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>LUYỆN ĐỀ CHUẨN BỘ CÔNG AN 2026</span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-white">
              Vào làm bài thi thử trực tuyến 150 phút ngay
            </h2>
            <p className="text-xs text-emerald-100/80">
              Áp dụng ngay các bí quyết vừa đọc vào 4 mã đề CA1 - CA2 - CA3 - CA4 với hệ thống chấm điểm tự động.
            </p>
          </div>

          <Link
            href="/select-exam"
            className="shrink-0 px-6 py-3 rounded-xl bg-[#c1121f] hover:bg-[#a50f1a] font-bold text-white text-xs sm:text-sm shadow-md transition active:scale-[0.98] text-center"
          >
            Làm bài thi ngay &rarr;
          </Link>
        </div>

        {/* Các bài viết liên quan */}
        {relatedPosts.length > 0 && (
          <div className="space-y-4 pt-4 border-t border-slate-200">
            <h2 className="text-base sm:text-lg font-black text-slate-900">
              Bài viết cùng chuyên mục
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {relatedPosts.map((rel) => (
                <Link
                  key={rel.id}
                  href={`/blog/${rel.slug || rel.id}`}
                  className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-md transition space-y-2 group block"
                >
                  <h3 className="font-bold text-xs sm:text-sm text-slate-900 group-hover:text-emerald-900 leading-snug line-clamp-2">
                    {rel.title}
                  </h3>
                  <span className="text-[11px] text-slate-400 block">
                    {new Date(safeIsoDate(rel.createdAt)).toLocaleDateString('vi-VN')}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default function BlogDetailPage({ params }: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f7f8f7] flex items-center justify-center p-4">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-800" />
        </div>
      }
    >
      <BlogDetailServer params={params} />
    </Suspense>
  );
}
