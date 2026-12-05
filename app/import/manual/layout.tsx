import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'Soạn đề thi thủ công CA1 – CA4',
  robots: { index: false, follow: false },
};

export default function ManualImportLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
