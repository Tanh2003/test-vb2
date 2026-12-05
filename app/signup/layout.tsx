import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'Đăng ký tài khoản ôn thi',
  robots: { index: false, follow: false },
};

export default function SignupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
