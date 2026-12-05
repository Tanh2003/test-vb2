import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Loader2 } from 'lucide-react';
import HomeClient from '@/components/home/HomeClient';
import { HOME_FAQS } from '@/lib/seo-data';
import {
  getPublicExamsCached,
  getPublishedBlogsCached,
} from '@/lib/seo-server';

export const metadata: Metadata = {
  alternates: {
    canonical: '/',
  },
};

async function HomeServer() {
  const [initialPublicExams, initialBlogs] = await Promise.all([
    getPublicExamsCached(),
    getPublishedBlogsCached(),
  ]);

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: HOME_FAQS.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <HomeClient
        initialPublicExams={initialPublicExams}
        initialBlogs={initialBlogs}
      />
    </>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f7f8f7] flex items-center justify-center p-4">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-800" />
        </div>
      }
    >
      <HomeServer />
    </Suspense>
  );
}
