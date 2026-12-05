'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { useNotificationStore } from '@/store/notificationStore';
import { Bell, LogOut, User, ChevronDown, Menu, MessageCircle } from 'lucide-react';
import BrandMark from './BrandMark';

interface NavbarProps {
  onMenuToggle?: () => void;
}

export default function Navbar({ onMenuToggle }: NavbarProps) {
  const { user, logout } = useAuthStore();
  const { unreadCount } = useNotificationStore();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  const basePath = user?.role === 'admin' ? '/admin' : user?.role === 'pharmacy' ? '/pharmacy' : '/patient';
  // Chat exists for patients and pharmacies (not admin).
  const canChat = user?.role === 'patient' || user?.role === 'pharmacy';

  return (
    <header className="h-14 border-b border-neutral-200 bg-white/95 backdrop-blur-sm flex items-center px-4 sm:px-6 justify-between sticky top-0 z-30">
      <div className="flex items-center gap-3">
        {onMenuToggle && (
          <button
            onClick={onMenuToggle}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 -ms-2 rounded-lg text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 transition-colors"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <Link href={`${basePath}/dashboard`} className="rounded-md">
          <BrandMark />
        </Link>

        {/* Messages — quick access to conversations (patient & pharmacy) */}
        {canChat && (
          <Link
            href={`${basePath}/chat`}
            aria-label="Messages"
            className="inline-flex items-center justify-center gap-1.5 h-10 min-w-10 sm:h-8 sm:min-w-0 px-2 ms-1 sm:ms-2 rounded-lg text-sm text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100 transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span className="hidden sm:inline">Messages</span>
          </Link>
        )}
      </div>

      <div className="flex items-center gap-1">
        {/* Notifications */}
        <Link href={`${basePath}/notifications`} aria-label="Notifications" className="relative inline-flex items-center justify-center w-10 h-10 sm:w-8 sm:h-8 rounded-lg text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 transition-colors">
          <Bell className="w-4 h-4" />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 end-1.5 sm:top-0.5 sm:end-0.5 min-w-4 h-4 px-1 rounded-full bg-brand-600 text-white text-[10px] font-medium leading-4 text-center tabular-nums">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Link>

        {/* User Menu */}
        <div ref={menuRef} className="relative">
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            aria-expanded={menuOpen} aria-haspopup="menu" className="flex items-center gap-1.5 h-10 sm:h-8 px-2 rounded-lg text-sm text-neutral-700 hover:text-neutral-900 hover:bg-neutral-100 transition-colors"
          >
            <span className="max-w-24 truncate">{user?.name?.split(' ')[0]}</span>
            <ChevronDown className="w-3.5 h-3.5 shrink-0 text-neutral-500" />
          </button>

          {menuOpen && (
            <div className="animate-fade-in-up absolute end-0 top-full mt-2 w-48 p-1 bg-white border border-neutral-200 rounded-xl shadow-[0_8px_24px_rgba(0,0,0,0.08)] z-50">
              <Link
                href={`${basePath}/profile`}
                className="flex items-center gap-2 h-9 px-3 rounded-lg text-sm text-neutral-700 hover:bg-neutral-100 transition-colors"
                onClick={() => setMenuOpen(false)}
              >
                <User className="w-4 h-4 text-neutral-500" />
                Profile
              </Link>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2 h-9 px-3 rounded-lg text-sm text-neutral-700 hover:bg-neutral-100 transition-colors"
              >
                <LogOut className="w-4 h-4 text-neutral-500" />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
