import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'Upload đề thi PDF / Word bằng AI',
  robots: { index: false, follow: false },
};

export default function ImportLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
