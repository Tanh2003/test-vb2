import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Loader2 } from 'lucide-react';
import BlogListingClient from '@/components/blog/BlogListingClient';
import { SITE_URL } from '@/lib/seo-data';
import { getPublishedBlogsCached } from '@/lib/seo-server';

export const metadata: Metadata = {
  title: 'Tin tức Tuyển sinh & Cẩm nang Ôn thi Văn Bằng 2 CAND 2026',
  description:
    'Cập nhật thông báo chỉ tiêu, cấu trúc đề thi CA1–CA4 và kinh nghiệm viết bài Tự luận Nghị luận Xã hội 30 điểm Văn bằng 2 Công an nhân dân.',
  alternates: {
    canonical: '/blog',
  },
  openGraph: {
    title: 'Tin tức Tuyển sinh & Cẩm nang Ôn thi Văn Bằng 2 CAND 2026',
    description:
      'Thông báo tuyển sinh và cẩm nang ôn thi Văn bằng 2 Công an nhân dân.',
    url: `${SITE_URL}/blog`,
    type: 'website',
    locale: 'vi_VN',
    images: [
      {
        url: '/blog-default.png',
        width: 1200,
        height: 630,
        alt: 'Tin tức Tuyển sinh VB2 CAND',
      },
    ],
  },
};

async function BlogListingServer() {
  const initialBlogs = await getPublishedBlogsCached();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: 'Tin tức Tuyển sinh & Cẩm nang Ôn thi Văn Bằng 2 CAND',
        url: `${SITE_URL}/blog`,
        description:
          'Tổng hợp bài viết hướng dẫn, quy chế và bí quyết ôn thi Văn bằng 2 Công an nhân dân.',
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
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <BlogListingClient initialBlogs={initialBlogs} />
    </>
  );
}

export default function BlogListingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f7f8f7] flex items-center justify-center p-4">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-800" />
        </div>
      }
    >
      <BlogListingServer />
    </Suspense>
  );
}
