'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LucideIcon, X } from 'lucide-react';
import BrandMark from './BrandMark';

export interface SidebarLink {
  href: string;
  label: string;
  icon: LucideIcon;
}

interface SidebarProps {
  links: SidebarLink[];
  /** Legacy prop: both values now render the same sidebar. */
  variant?: 'dark' | 'indigo';
  isOpen?: boolean;
  onClose?: () => void;
}

export default function Sidebar({ links, isOpen = false, onClose }: SidebarProps) {
  const pathname = usePathname();

  const navContent = (
    <nav className="flex flex-col gap-0.5">
      {links.map((link) => {
        const isActive = pathname === link.href;
        return (
          <Link
            key={link.href}
            href={link.href}
            onClick={onClose}
            aria-current={isActive ? 'page' : undefined}
            className={`relative flex items-center gap-2.5 h-9 px-3 rounded-lg text-sm transition-colors ${
              isActive
                ? 'bg-white text-neutral-900 font-medium shadow-[0_1px_2px_rgba(0,0,0,0.06)] ring-1 ring-neutral-200'
                : 'text-neutral-600 hover:bg-neutral-200/60 hover:text-neutral-900'
            }`}
          >
            <link.icon
              className={`w-4 h-4 shrink-0 ${isActive ? 'text-brand-600' : 'text-neutral-500'}`}
              strokeWidth={1.75}
            />
            <span className="truncate">{link.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden md:block w-60 shrink-0 border-e border-neutral-200 bg-neutral-50">
        <div className="sticky top-14 p-3 pt-6">{navContent}</div>
      </aside>

      {/* Mobile drawer backdrop */}
      <div
        className={`md:hidden fixed inset-0 z-40 bg-neutral-900/40 transition-opacity duration-200 ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />

      {/* Mobile drawer: slides in from the start edge (left in English, right in Arabic) */}
      <aside
        className={`md:hidden fixed top-0 start-0 h-full w-72 z-50 flex flex-col p-3 bg-neutral-50 border-e border-neutral-200 transition-transform duration-300 ${
          isOpen ? 'translate-x-0' : '-translate-x-full rtl:translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between h-11 mb-3 px-2">
          <BrandMark />
          <button
            onClick={onClose}
            aria-label="Close menu"
            className="p-2 -me-2 rounded-lg text-neutral-500 hover:text-neutral-900 hover:bg-neutral-200/60 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">{navContent}</div>
      </aside>
    </>
  );
}
