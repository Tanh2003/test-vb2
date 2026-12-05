import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Loader2 } from 'lucide-react';
import SelectExamClient from '@/components/exam/SelectExamClient';
import { SITE_URL } from '@/lib/seo-data';
import { getPublicExamsCached } from '@/lib/seo-server';

export const metadata: Metadata = {
  title: 'Ngân hàng Đề Thi Thử Văn Bằng 2 CAND (CA1 – CA4)',
  description:
    'Danh sách đề thi thử trực tuyến Văn bằng 2 Công an nhân dân miễn phí và kho đề cá nhân cho 4 mã CA1 Toán, CA2 Kinh tế, CA3 Triết học, CA4 Pháp luật.',
  alternates: {
    canonical: '/select-exam',
  },
  openGraph: {
    title: 'Ngân hàng Đề Thi Thử Văn Bằng 2 CAND (CA1 – CA4)',
    description:
      'Chọn đề thi chuẩn Bộ Công An 150 phút để làm bài thi thử trực tuyến và xem đáp án chi tiết.',
    url: `${SITE_URL}/select-exam`,
    type: 'website',
    locale: 'vi_VN',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Ngân hàng đề thi Văn bằng 2 CAND',
      },
    ],
  },
};

async function SelectExamServer() {
  const initialPublicExams = await getPublicExamsCached();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: 'Ngân hàng Đề Thi Thử Văn Bằng 2 CAND',
        url: `${SITE_URL}/select-exam`,
        description:
          'Kho đề thi thử tuyển sinh Văn bằng 2 Công an nhân dân chuẩn 4 mã đề CA1, CA2, CA3, CA4.',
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
            name: 'Ngân hàng đề thi',
            item: `${SITE_URL}/select-exam`,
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
      <SelectExamClient initialPublicExams={initialPublicExams} />
    </>
  );
}

export default function SelectExamPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f7f8f7] flex items-center justify-center p-4">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-800" />
        </div>
      }
    >
      <SelectExamServer />
    </Suspense>
  );
}
