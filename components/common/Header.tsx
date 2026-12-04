'use client';

import { useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import {
  LogOut,
  Menu,
  X,
  ChevronDown,
  FolderClock,
  FileCheck,
  Info,
  BookOpen,
  Upload,
  Shield,
  LayoutGrid,
  Newspaper,
  User,
  ChevronRight,
  Edit3,
} from 'lucide-react';

// ====================================================================
// SHARED HEADER COMPONENT – CAND THI ONLINE VB2
// Giao diện kính mờ hiện đại, cân đối 3 vùng Trái - Giữa - Phải
// ====================================================================

interface CandidateInfo {
  uid?: string;
  id?: string;
  email?: string;
  sbd?: string;
  username?: string;
  fullName?: string;
  role?: string;
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface HeaderProps {
  variant?: 'default' | 'compact';
  compactTitle?: string;
  compactSubtitle?: string;
  leftContent?: React.ReactNode;
  rightContent?: React.ReactNode;
}

// ===================== Logo (Website & Brand) =====================
function LogoSvg({ className = 'w-9 h-9 sm:w-10 sm:h-10' }: { className?: string }) {
  return (
    <div
      className={`${className} relative flex items-center justify-center shrink-0 rounded-xl bg-white/10 border border-amber-400/25 p-1 shadow-inner transition group-hover:border-amber-400/60 group-hover:bg-white/15`}
    >
      <Image
        src="/logo.png"
        alt="Logo Thi Online VB2 CAND"
        width={44}
        height={44}
        className="w-full h-full object-contain drop-shadow shrink-0"
        priority
      />
    </div>
  );
}

export default function Header({
  variant = 'default',
  compactTitle,
  compactSubtitle,
  leftContent,
  rightContent,
}: HeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [candidate, setCandidate] = useState<CandidateInfo | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  // Load candidate info from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem('candidate_info');
      if (stored) {
        setCandidate(JSON.parse(stored));
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  // Track scroll depth for subtle glass elevation
  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close menus when route changes
  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsUserMenuOpen(false);
  }, [pathname]);

  // Close dropdown on outside click or Escape key
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (isUserMenuOpen && !target.closest('[data-user-menu]')) {
        setIsUserMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsUserMenuOpen(false);
        setIsMobileMenuOpen(false);
      }
    };
    document.addEventListener('click', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('click', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isUserMenuOpen]);

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);
      try {
        await signOut(auth);
      } catch {}
      await fetch('/api/auth/logout', { method: 'POST' });
      localStorage.removeItem('candidate_info');
      setCandidate(null);
      setIsUserMenuOpen(false);
      setIsMobileMenuOpen(false);
      router.push('/login');
      router.refresh();
    } catch (e) {
      console.error('Logout error:', e);
      router.push('/login');
    } finally {
      setIsLoggingOut(false);
    }
  };

  const isActiveLink = (href: string) => {
    if (href === '/' || href === '/import') return pathname === href;
    return pathname.startsWith(href);
  };

  const displayName = candidate?.fullName || candidate?.username || candidate?.sbd || 'TÀI KHOẢN';
  const avatarInitial = displayName.trim().charAt(0).toUpperCase() || 'U';

  const isAdmin = Boolean(
    candidate?.role === 'admin' ||
      candidate?.username?.toLowerCase() === 'admin' ||
      candidate?.sbd?.toUpperCase() === 'ADMIN' ||
      candidate?.email?.toLowerCase().includes('admin')
  );

  // Điều hướng trung tâm gọn gàng, không trùng lặp với menu tài khoản
  const centerNavItems: NavItem[] = [
    { href: '/', label: 'Thư viện đề', icon: LayoutGrid },
    { href: '/select-exam', label: 'Ngân hàng đề', icon: BookOpen },
    ...(candidate ? [{ href: '/result', label: 'Lịch sử thi', icon: FileCheck }] : []),
    { href: '/blog', label: 'Tin tức', icon: Newspaper },
    { href: '/about', label: 'Giới thiệu', icon: Info },
  ];

  // Danh sách đầy đủ cho Mobile drawer
  const mobileNavItems: NavItem[] = [
    { href: '/', label: 'Thư viện đề', icon: LayoutGrid },
    { href: '/select-exam', label: 'Ngân hàng đề thi', icon: BookOpen },
    ...(candidate
      ? [
          { href: '/import', label: 'Upload đề PDF mới', icon: Upload },
          { href: '/import/manual', label: 'Soạn đề thủ công', icon: Edit3 },
          { href: '/upload-history', label: 'Lịch sử upload đề', icon: FolderClock },
          { href: '/result', label: 'Lịch sử & kết quả thi', icon: FileCheck },
        ]
      : []),
    { href: '/blog', label: 'Tin tức & Kinh nghiệm', icon: Newspaper },
    { href: '/about', label: 'Giới thiệu hệ thống', icon: Info },
  ];

  const headerSurfaceClass = `sticky top-0 z-50 text-white backdrop-blur-md transition-all duration-200 border-b border-emerald-400/15 ${
    isScrolled ? 'bg-[#0a1e16]/96 shadow-lg shadow-black/25' : 'bg-[#0b231a]/92 shadow-sm'
  }`;

  // ===================== COMPACT VARIANT =====================
  if (variant === 'compact') {
    return (
      <header className={headerSurfaceClass}>
        <div className="h-[2px] w-full bg-gradient-to-r from-emerald-500/0 via-amber-400/75 to-emerald-500/0" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {leftContent}
            <div className="min-w-0">
              {compactSubtitle && (
                <span className="text-[11px] font-bold text-amber-400 uppercase tracking-widest block truncate">
                  {compactSubtitle}
                </span>
              )}
              {compactTitle && (
                <h1 className="text-base sm:text-lg font-extrabold text-white leading-tight truncate">
                  {compactTitle}
                </h1>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm font-medium shrink-0">
            {rightContent}
            <Link
              href="/"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-emerald-100/85 hover:text-white hover:bg-white/10 transition whitespace-nowrap"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Thư viện đề</span>
            </Link>
            <Link
              href="/select-exam"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-emerald-100/85 hover:text-white hover:bg-white/10 transition whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Ngân hàng đề</span>
            </Link>
            {candidate ? (
              <Link
                href="/profile"
                className="hidden md:inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-amber-300 font-semibold text-xs transition whitespace-nowrap"
              >
                <span className="w-5 h-5 rounded-full bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 flex items-center justify-center text-[10px] font-black">
                  {avatarInitial}
                </span>
                <span className="max-w-[120px] truncate uppercase">{displayName}</span>
              </Link>
            ) : (
              <div className="hidden md:flex items-center gap-2 shrink-0">
                <Link
                  href="/login"
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-amber-300 font-semibold text-xs transition whitespace-nowrap"
                >
                  Đăng nhập
                </Link>
                <Link
                  href="/signup"
                  className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#c1121f] to-[#dc2626] hover:from-[#a50f1a] hover:to-[#b91c1c] text-white font-bold text-xs transition whitespace-nowrap"
                >
                  Đăng ký
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>
    );
  }

  // ===================== DEFAULT VARIANT (Cân đối 3 vùng) =====================
  return (
    <header className={headerSurfaceClass}>
      {/* Dải viền ánh kim mảnh ở mép trên */}
      <div className="h-[2px] w-full bg-gradient-to-r from-emerald-500/0 via-amber-400/75 to-emerald-500/0" />

      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* 1. VÙNG TRÁI: LOGO & THƯƠNG HIỆU */}
        <Link href="/" className="group flex items-center gap-2.5 sm:gap-3 shrink-0">
          <LogoSvg />
          <div className="shrink-0">
            <div className="text-sm sm:text-[15px] font-black uppercase tracking-wide bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-200 bg-clip-text text-transparent leading-tight whitespace-nowrap">
              THI ONLINE VB2
            </div>
            <div className="text-[11px] text-emerald-100/75 font-medium whitespace-nowrap leading-tight">
              Công an nhân dân
            </div>
          </div>
        </Link>

        {/* 2. VÙNG GIỮA: THANH ĐIỀU HƯỚNG DẠNG PILL GLASS (DESKTOP) */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden lg:flex items-center gap-0.5 bg-emerald-950/75 border border-emerald-700/40 rounded-2xl p-1 shadow-inner"
        >
          {centerNavItems.map((item) => {
            const IconComp = item.icon;
            const active = isActiveLink(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap shrink-0 px-3 py-1.5 rounded-xl text-xs xl:text-[13px] transition-all flex items-center gap-1.5 ${
                  active
                    ? 'bg-white/15 text-amber-300 font-bold ring-1 ring-amber-400/35 shadow-xs'
                    : 'text-emerald-100/80 hover:text-white hover:bg-white/6 font-medium'
                }`}
              >
                <IconComp
                  className={`w-3.5 h-3.5 shrink-0 ${
                    active ? 'text-amber-300' : 'text-emerald-300/70'
                  }`}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* 3. VÙNG PHẢI: CTA & TÀI KHOẢN (DESKTOP) */}
        <div className="hidden lg:flex items-center gap-2 shrink-0">
          {candidate ? (
            <>
              {/* CTA Upload đề nổi bật */}
              <Link
                href="/import"
                className={`whitespace-nowrap shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold text-white transition-all flex items-center gap-1.5 shadow-md shadow-red-950/30 active:scale-[0.98] ${
                  isActiveLink('/import')
                    ? 'bg-[#a50f1a] ring-2 ring-amber-300/80'
                    : 'bg-gradient-to-r from-[#c1121f] to-[#dc2626] hover:from-[#a50f1a] hover:to-[#b91c1c] ring-1 ring-white/15'
                }`}
              >
                <Upload className="w-3.5 h-3.5 shrink-0" />
                <span>Upload đề</span>
              </Link>

              {/* Nút Quản trị Admin (chỉ hiện với Admin) */}
              {isAdmin && (
                <Link
                  href="/admin"
                  className={`whitespace-nowrap shrink-0 px-3 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 active:scale-[0.98] ${
                    isActiveLink('/admin')
                      ? 'bg-amber-400 text-slate-950 border-amber-300 shadow-xs'
                      : 'bg-amber-400/15 border-amber-400/40 text-amber-300 hover:bg-amber-400 hover:text-slate-950'
                  }`}
                  title="Bảng điều khiển Quản trị viên"
                >
                  <Shield className="w-3.5 h-3.5 shrink-0" />
                  <span>Quản trị</span>
                </Link>
              )}

              {/* Dropdown Tài khoản duy nhất (không bao giờ bị đè menu) */}
              <div className="relative shrink-0" data-user-menu>
                <button
                  type="button"
                  onClick={() => setIsUserMenuOpen((prev) => !prev)}
                  aria-expanded={isUserMenuOpen}
                  className={`whitespace-nowrap shrink-0 flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full border transition-all cursor-pointer ${
                    isUserMenuOpen
                      ? 'bg-white/15 border-amber-400/60 text-white shadow-sm'
                      : 'bg-white/8 hover:bg-white/14 border-white/15 text-emerald-50'
                  }`}
                >
                  <span className="relative w-7 h-7 rounded-full bg-gradient-to-br from-amber-300 via-amber-400 to-amber-500 text-slate-950 flex items-center justify-center text-xs font-black shrink-0 shadow-xs">
                    {avatarInitial}
                    <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#0b231a]" />
                  </span>
                  <span className="truncate max-w-[110px] xl:max-w-[140px] text-xs font-bold tracking-wide uppercase text-amber-300">
                    {displayName}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-amber-300/90 transition-transform duration-200 shrink-0 ${
                      isUserMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isUserMenuOpen && (
                  <div className="absolute right-0 top-full mt-2.5 w-72 bg-white rounded-2xl border border-slate-200/90 shadow-2xl shadow-slate-950/25 overflow-hidden z-50">
                    {/* Thẻ thông tin người dùng đầu menu */}
                    <div className="bg-gradient-to-br from-[#0f2d22] to-[#174232] text-white px-4 py-3.5 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 font-black text-sm flex items-center justify-center shrink-0 shadow-sm">
                        {avatarInitial}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-sm text-white truncate">
                            {candidate.fullName || candidate.username || 'Thí sinh'}
                          </span>
                          {isAdmin && (
                            <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 shrink-0">
                              Admin
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-emerald-100/80 truncate mt-0.5">
                          {candidate.email || candidate.sbd || 'Tài khoản thí sinh'}
                        </div>
                      </div>
                    </div>

                    {/* Danh sách chức năng tài khoản */}
                    <div className="p-1.5 space-y-0.5 text-slate-700">
                      <Link
                        href="/profile"
                        onClick={() => setIsUserMenuOpen(false)}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition group ${
                          isActiveLink('/profile') ? 'bg-emerald-50 text-emerald-950' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="w-8 h-8 rounded-lg bg-emerald-100/80 text-emerald-800 flex items-center justify-center shrink-0">
                          <User className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-slate-900">Thông tin cá nhân</div>
                          <div className="text-[11px] text-slate-500 truncate">
                            Cập nhật hồ sơ &amp; SBD
                          </div>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-500" />
                      </Link>

                      <Link
                        href="/upload-history"
                        onClick={() => setIsUserMenuOpen(false)}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition group ${
                          isActiveLink('/upload-history')
                            ? 'bg-emerald-50 text-emerald-950'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="w-8 h-8 rounded-lg bg-blue-100/80 text-blue-700 flex items-center justify-center shrink-0">
                          <FolderClock className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-slate-900">Lịch sử upload đề</div>
                          <div className="text-[11px] text-slate-500 truncate">
                            Quản lý các tệp đề PDF đã tải
                          </div>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-500" />
                      </Link>

                      <Link
                        href="/import/manual"
                        onClick={() => setIsUserMenuOpen(false)}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition group ${
                          isActiveLink('/import/manual')
                            ? 'bg-emerald-50 text-emerald-950'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="w-8 h-8 rounded-lg bg-purple-100/80 text-purple-700 flex items-center justify-center shrink-0">
                          <Edit3 className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-slate-900">Soạn đề thủ công</div>
                          <div className="text-[11px] text-slate-500 truncate">
                            Nhập trực tiếp 4 mã đề CA1–CA4
                          </div>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-500" />
                      </Link>

                      <Link
                        href="/result"
                        onClick={() => setIsUserMenuOpen(false)}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition group ${
                          isActiveLink('/result') ? 'bg-emerald-50 text-emerald-950' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="w-8 h-8 rounded-lg bg-amber-100/80 text-amber-700 flex items-center justify-center shrink-0">
                          <FileCheck className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-slate-900">
                            Lịch sử &amp; kết quả thi
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            Xem lại bảng điểm &amp; lời giải
                          </div>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-500" />
                      </Link>

                      {isAdmin && (
                        <Link
                          href="/admin"
                          onClick={() => setIsUserMenuOpen(false)}
                          className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition group ${
                            isActiveLink('/admin') ? 'bg-amber-50 text-amber-950' : 'hover:bg-amber-50/70'
                          }`}
                        >
                          <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                            <Shield className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-amber-950">
                              Bảng điều khiển Admin
                            </div>
                            <div className="text-[11px] text-amber-700 truncate">
                              Quản lý đề thi &amp; người dùng
                            </div>
                          </div>
                          <ChevronRight className="w-3.5 h-3.5 text-amber-400" />
                        </Link>
                      )}
                    </div>

                    {/* Chân menu: Đăng xuất */}
                    <div className="border-t border-slate-100 p-1.5 bg-slate-50/60">
                      <button
                        type="button"
                        onClick={handleLogout}
                        disabled={isLoggingOut}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-red-600 hover:bg-red-50 transition cursor-pointer disabled:opacity-50"
                      >
                        <LogOut className="w-4 h-4 shrink-0" />
                        <span>{isLoggingOut ? 'Đang đăng xuất...' : 'Đăng xuất'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2 shrink-0">
              <Link
                href="/login"
                className="whitespace-nowrap px-3.5 py-2 rounded-xl bg-white/8 hover:bg-white/14 border border-white/15 text-amber-300 font-semibold text-xs transition"
              >
                Đăng nhập
              </Link>
              <Link
                href="/signup"
                className="whitespace-nowrap px-4 py-2 rounded-xl bg-gradient-to-r from-[#c1121f] to-[#dc2626] hover:from-[#a50f1a] hover:to-[#b91c1c] text-white font-bold text-xs shadow-md shadow-red-950/30 ring-1 ring-white/15 transition active:scale-[0.98]"
              >
                Đăng ký
              </Link>
            </div>
          )}
        </div>

        {/* 4. MOBILE BAR ACTIONS (< lg) */}
        <div className="flex lg:hidden items-center gap-2 shrink-0">
          {candidate ? (
            <Link
              href="/import"
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#c1121f] to-[#dc2626] text-white font-bold text-xs flex items-center gap-1 shadow-sm active:scale-[0.98]"
            >
              <Upload className="w-3.5 h-3.5 shrink-0" />
              <span>Upload</span>
            </Link>
          ) : (
            <Link
              href="/login"
              className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-amber-300 font-bold text-xs"
            >
              Đăng nhập
            </Link>
          )}

          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            className="p-2 rounded-xl bg-white/8 hover:bg-white/15 border border-white/10 text-emerald-50 transition cursor-pointer shrink-0"
            aria-label="Mở hoặc đóng menu"
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* MOBILE DRAWER MENU */}
      {isMobileMenuOpen && (
        <div className="lg:hidden bg-[#0b231a]/98 backdrop-blur-lg border-t border-emerald-400/15 px-4 py-4 space-y-3 shadow-2xl max-h-[82vh] overflow-y-auto">
          {/* Thẻ tài khoản hoặc Đăng nhập/Đăng ký trên Mobile */}
          {candidate ? (
            <Link
              href="/profile"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-3 p-3 rounded-2xl bg-white/8 border border-white/10 hover:bg-white/12 transition"
            >
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 font-black text-sm flex items-center justify-center shrink-0">
                {avatarInitial}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-amber-300 truncate">{displayName}</div>
                <div className="text-[11px] text-emerald-100/75 truncate">
                  {candidate.email || candidate.sbd || 'Xem hồ sơ cá nhân'}
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-emerald-200/70 shrink-0" />
            </Link>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href="/login"
                onClick={() => setIsMobileMenuOpen(false)}
                className="py-2.5 rounded-xl text-center text-xs font-bold text-amber-300 bg-white/8 border border-white/15 hover:bg-white/14 transition"
              >
                Đăng nhập
              </Link>
              <Link
                href="/signup"
                onClick={() => setIsMobileMenuOpen(false)}
                className="py-2.5 rounded-xl text-center text-xs font-bold bg-gradient-to-r from-[#c1121f] to-[#dc2626] text-white shadow-sm transition"
              >
                Đăng ký tài khoản
              </Link>
            </div>
          )}

          {/* 2 Ô thao tác nhanh */}
          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/select-exam"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-emerald-900/60 border border-emerald-700/50 text-emerald-50 text-xs font-bold"
            >
              <BookOpen className="w-3.5 h-3.5 text-amber-300" />
              <span>Ngân hàng đề</span>
            </Link>
            <Link
              href={candidate ? '/import' : '/login?redirect=/import'}
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-red-600/20 border border-red-400/35 text-red-100 text-xs font-bold"
            >
              <Upload className="w-3.5 h-3.5 text-red-300" />
              <span>Upload đề PDF</span>
            </Link>
          </div>

          {/* Danh sách điều hướng */}
          <div className="space-y-1">
            {mobileNavItems.map((item) => {
              const IconComp = item.icon;
              const active = isActiveLink(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition ${
                    active
                      ? 'bg-white/14 text-amber-300 font-bold ring-1 ring-amber-400/30'
                      : 'text-emerald-100/85 hover:text-white hover:bg-white/8 font-medium'
                  }`}
                >
                  <IconComp
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-amber-300' : 'text-emerald-300/75'
                    }`}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>

          {/* Admin + Đăng xuất */}
          {candidate && (
            <div className="border-t border-emerald-400/15 pt-3 space-y-1.5">
              {isAdmin && (
                <Link
                  href="/admin"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black bg-amber-400 text-slate-950 shadow-xs"
                >
                  <Shield className="w-4 h-4" />
                  <span>BẢNG ĐIỀU KHIỂN QUẢN TRỊ VIÊN</span>
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-red-300 hover:bg-red-500/15 transition cursor-pointer"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>{isLoggingOut ? 'Đang thoát...' : 'Đăng xuất'}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}

// Re-export cho các trang import thuận tiện
export { LogoSvg };
export type { CandidateInfo, HeaderProps };
