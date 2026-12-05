import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Thi Online VB2 - Luyện thi Văn bằng 2 Công an nhân dân',
    short_name: 'Thi Online VB2',
    description:
      'Hệ thống luyện thi trực tuyến tuyển sinh Văn bằng 2 Công an nhân dân, chuẩn cấu trúc 4 mã đề CA1, CA2, CA3, CA4.',
    start_url: '/',
    display: 'standalone',
    background_color: '#0f2d22',
    theme_color: '#0f2d22',
    lang: 'vi',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    ],
  };
}
