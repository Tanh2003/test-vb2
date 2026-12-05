import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'Lịch sử & Kết quả thi',
  robots: { index: false, follow: false },
};

export default function ResultLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
