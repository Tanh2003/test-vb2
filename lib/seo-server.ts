import { cacheLife, cacheTag } from 'next/cache';
import { adminDb } from '@/lib/firebase-admin';
import {
  BlogPost,
  INITIAL_BLOGS,
  PublicExamSummary,
  safeIsoDate,
} from '@/lib/seo-data';

const RTDB_URL =
  process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ||
  'https://exam-vb2-default-rtdb.asia-southeast1.firebasedatabase.app';

export async function getPublishedBlogsCached(): Promise<BlogPost[]> {
  'use cache';
  cacheLife('minutes');
  cacheTag('blogs');

  const blogMap = new Map<string, BlogPost>();

  try {
    const res = await fetch(`${RTDB_URL}/blogs.json`, {
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      const data = await res.json();
      if (data && typeof data === 'object') {
        Object.keys(data).forEach((k) => {
          if (data[k]) {
            blogMap.set(k, { ...data[k], id: data[k].id || k });
          }
        });
      }
    }
  } catch (err) {
    console.warn('[SEO Cache] Lỗi đọc RTDB blogs:', err);
  }

  try {
    if (adminDb) {
      const snap = await adminDb.collection('blogs').get();
      if (!snap.empty) {
        snap.docs.forEach((doc) => {
          const item = doc.data() as BlogPost;
          if (!blogMap.has(doc.id)) {
            blogMap.set(doc.id, { ...item, id: doc.id });
          }
        });
      }
    }
  } catch (err) {
    console.warn('[SEO Cache] Lỗi đọc Firestore blogs:', err);
  }

  if (blogMap.size === 0) {
    INITIAL_BLOGS.forEach((b) => blogMap.set(b.id, b));
  }

  return Array.from(blogMap.values())
    .filter((b) => b.isPublished !== false)
    .sort(
      (a, b) =>
        new Date(safeIsoDate(b.createdAt)).getTime() -
        new Date(safeIsoDate(a.createdAt)).getTime()
    );
}

export async function getBlogByIdCached(
  idOrSlug: string
): Promise<BlogPost | null> {
  'use cache';
  cacheLife('minutes');
  cacheTag('blogs');

  const decoded = decodeURIComponent(idOrSlug);
  const blogs = await getPublishedBlogsCached();
  const matched = blogs.find((b) => b.id === decoded || b.slug === decoded);
  if (matched) return matched;

  return (
    INITIAL_BLOGS.find((b) => b.id === decoded || b.slug === decoded) || null
  );
}

export async function getPublicExamsCached(): Promise<PublicExamSummary[]> {
  'use cache';
  cacheLife('minutes');
  cacheTag('exams');

  const examMap = new Map<string, PublicExamSummary>();

  const toSummary = (
    id: string,
    item: Record<string, unknown>
  ): PublicExamSummary => {
    const rawCode = String(
      item.paperCode || item.examCode || 'CA1'
    ).toUpperCase();
    const qs = Array.isArray(item.questions) ? item.questions : [];
    const total =
      typeof item.totalQuestions === 'number' && item.totalQuestions > 0
        ? item.totalQuestions
        : qs.length || (rawCode === 'CA3' || rawCode === 'CA4' ? 60 : 50);

    return {
      id,
      title: String(item.title || item.examTitle || `Đề thi ${rawCode}`),
      paperCode: rawCode,
      examCode: String(item.examCode || rawCode).toUpperCase(),
      subject: item.subject ? String(item.subject) : undefined,
      totalQuestions: total,
      duration: Number(item.duration || item.durationMinutes || 150),
      durationMinutes: Number(item.durationMinutes || item.duration || 150),
      ownerId: item.ownerId ? String(item.ownerId) : undefined,
      userId: item.userId ? String(item.userId) : undefined,
      ownerName: item.ownerName ? String(item.ownerName) : undefined,
      isPublic: Boolean(item.isPublic === true),
      pdfFileUrl: item.pdfFileUrl ? String(item.pdfFileUrl) : undefined,
      pdfFileName: item.pdfFileName ? String(item.pdfFileName) : undefined,
      answerPdfFileUrl: item.answerPdfFileUrl
        ? String(item.answerPdfFileUrl)
        : undefined,
      createdAt: item.createdAt ? String(item.createdAt) : undefined,
      updatedAt: item.updatedAt ? String(item.updatedAt) : undefined,
      b2UploadedAt: item.b2UploadedAt ? String(item.b2UploadedAt) : undefined,
    };
  };

  try {
    const res = await fetch(`${RTDB_URL}/exams.json`, {
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      const data = await res.json();
      if (data && typeof data === 'object') {
        Object.keys(data).forEach((key) => {
          const item = data[key];
          if (item && item.isPublic === true) {
            const id = String(item.id || key);
            examMap.set(id, toSummary(id, item));
          }
        });
      }
    }
  } catch (err) {
    console.warn('[SEO Cache] Lỗi đọc RTDB exams:', err);
  }

  try {
    if (adminDb) {
      const snapshot = await adminDb
        .collection('exams')
        .where('isPublic', '==', true)
        .get();
      snapshot.docs.forEach((doc) => {
        if (!examMap.has(doc.id)) {
          examMap.set(doc.id, toSummary(doc.id, doc.data()));
        }
      });
    }
  } catch (err) {
    console.warn('[SEO Cache] Lỗi đọc Firestore exams:', err);
  }

  return Array.from(examMap.values()).reverse();
}
