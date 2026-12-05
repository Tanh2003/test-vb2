import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { adminDb } from '@/lib/firebase-admin';
import { BlogPost, INITIAL_BLOGS } from '@/lib/seo-data';

export type { BlogPost } from '@/lib/seo-data';

const RTDB_URL =
  process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ||
  'https://exam-vb2-default-rtdb.asia-southeast1.firebasedatabase.app';

// Helper đồng bộ dữ liệu mẫu vào RTDB nếu trống
async function ensureInitialBlogsInRTDB(existingBlogs: Record<string, BlogPost>) {
  if (Object.keys(existingBlogs).length === 0) {
    try {
      const updates: Record<string, BlogPost> = {};
      INITIAL_BLOGS.forEach((b) => {
        updates[b.id] = b;
      });
      await fetch(`${RTDB_URL}/blogs.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      return updates;
    } catch {}
  }
  return existingBlogs;
}

// GET: Lấy danh sách bài viết hoặc chi tiết 1 bài viết
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const blogId = searchParams.get('id') || searchParams.get('slug');
    const category = searchParams.get('category');
    const adminOnly = searchParams.get('adminOnly') === 'true';

    const blogMap = new Map<string, BlogPost>();

    // 1. Đọc từ Realtime Database
    try {
      const res = await fetch(`${RTDB_URL}/blogs.json`, {
        cache: 'no-store',
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) {
        let data = await res.json();
        if (!data || typeof data !== 'object' || Object.keys(data).length === 0) {
          data = await ensureInitialBlogsInRTDB({});
        }
        if (data && typeof data === 'object') {
          Object.keys(data).forEach((k) => {
            if (data[k]) {
              blogMap.set(k, { ...data[k], id: data[k].id || k });
            }
          });
        }
      }
    } catch (rtdbErr) {
      console.warn('Lỗi đọc RTDB blogs:', rtdbErr);
    }

    // 2. Đọc bổ sung từ Firestore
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
    } catch (fsErr) {
      console.warn('Lỗi đọc Firestore blogs:', fsErr);
    }

    // Nếu cả 2 nơi đều rỗng, nạp dữ liệu mẫu
    if (blogMap.size === 0) {
      INITIAL_BLOGS.forEach((b) => blogMap.set(b.id, b));
    }

    let allBlogs = Array.from(blogMap.values());

    // 3. Nếu tìm 1 bài viết cụ thể
    if (blogId) {
      const matched = allBlogs.find(
        (b) => b.id === blogId || b.slug === blogId
      );
      if (!matched) {
        return NextResponse.json({ error: 'Không tìm thấy bài viết' }, { status: 404 });
      }
      return NextResponse.json(matched);
    }

    // 4. Lọc bài viết
    if (!adminOnly) {
      // Người dùng chỉ xem bài đã xuất bản
      allBlogs = allBlogs.filter((b) => b.isPublished !== false);
    }

    if (category && category !== 'ALL') {
      allBlogs = allBlogs.filter((b) => b.category === category);
    }

    // Sắp xếp bài mới nhất lên đầu
    allBlogs.sort(
      (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    );

    return NextResponse.json(allBlogs);
  } catch (error: any) {
    console.error('Lỗi API Blogs:', error);
    return NextResponse.json(
      { error: error?.message || 'Lỗi xử lý bài viết' },
      { status: 500 }
    );
  }
}

// POST: Tạo hoặc cập nhật bài viết (dành cho Admin)
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      id,
      title,
      summary,
      content,
      coverImage,
      category = 'TIN_TUYEN_SINH',
      author = 'Ban Quản Trị',
      authorRole = 'Admin',
      isPublished = true,
      featured = false,
    } = body;

    if (!title || !content) {
      return NextResponse.json(
        { error: 'Tiêu đề và nội dung bài viết không được để trống' },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const blogId =
      id ||
      `post_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    // Tạo slug tiếng Việt không dấu đơn giản
    const slug =
      body.slug ||
      title
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[đĐ]/g, 'd')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') ||
      blogId;

    const blogPost: BlogPost = {
      id: blogId,
      slug,
      title,
      summary: summary || title,
      content,
      coverImage: coverImage || '/blog-default.png',
      category,
      author,
      authorRole,
      isPublished: Boolean(isPublished),
      featured: Boolean(featured),
      views: body.views || 0,
      createdAt: body.createdAt || now,
      updatedAt: now,
    };

    // 1. Lưu vào Realtime Database
    try {
      await fetch(`${RTDB_URL}/blogs/${blogId}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(blogPost),
      });
    } catch (rtdbErr) {
      console.warn('Lỗi ghi RTDB blog:', rtdbErr);
    }

    // 2. Lưu vào Firestore
    try {
      if (adminDb) {
        await adminDb.collection('blogs').doc(blogId).set(blogPost, { merge: true });
      }
    } catch (fsErr) {
      console.warn('Lỗi ghi Firestore blog:', fsErr);
    }

    try {
      revalidateTag('blogs', 'max');
    } catch {}

    return NextResponse.json({ success: true, blog: blogPost });
  } catch (error: any) {
    console.error('Lỗi tạo bài viết:', error);
    return NextResponse.json(
      { error: error?.message || 'Không thể lưu bài viết' },
      { status: 500 }
    );
  }
}

// DELETE: Xóa bài viết
export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Thiếu mã bài viết cần xóa' }, { status: 400 });
    }

    // 1. Xóa khỏi RTDB
    try {
      await fetch(`${RTDB_URL}/blogs/${id}.json`, {
        method: 'DELETE',
      });
    } catch {}

    // 2. Xóa khỏi Firestore
    try {
      if (adminDb) {
        await adminDb.collection('blogs').doc(id).delete();
      }
    } catch {}

    try {
      revalidateTag('blogs', 'max');
    } catch {}

    return NextResponse.json({ success: true, id });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || 'Lỗi xóa bài viết' }, { status: 500 });
  }
}
