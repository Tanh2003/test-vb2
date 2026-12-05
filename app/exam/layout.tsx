import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'Phòng Thi Thử Trực Tuyến 150 Phút (CA1 – CA4)',
  description:
    'Làm bài thi thử Văn bằng 2 Công an nhân dân với đồng hồ đếm ngược 150 phút, tự luận 30 điểm + chuyên ngành 70 điểm và chấm điểm tức thì.',
  alternates: {
    canonical: '/exam',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function ExamLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
