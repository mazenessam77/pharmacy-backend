'use client';

import { useEffect, useRef } from 'react';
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

/**
 * The link whose href is the longest match for the current path, so nested
 * pages keep their section highlighted (/pharmacy/orders/123 → Orders) while
 * /patient/orders/new still highlights "New request", not "My orders".
 */
function activeHref(pathname: string, links: SidebarLink[]): string | undefined {
  return links
    .filter((l) => pathname === l.href || pathname.startsWith(`${l.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
}

export default function Sidebar({ links, isOpen = false, onClose }: SidebarProps) {
  const pathname = usePathname();
  const current = activeHref(pathname, links);
  const drawerRef = useRef<HTMLElement>(null);
  // Layouts pass a new inline onClose each render; read it through a ref so
  // the open-drawer effect runs once per opening (and does not steal focus).
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Mobile drawer behaves like a dialog: Escape closes it, the page behind it
  // does not scroll, and focus moves into it when it opens.
  // A closed drawer is off screen: keep its links out of the tab order and
  // away from screen readers. (React 18 has no `inert` prop, so set it here.)
  useEffect(() => {
    const el = drawerRef.current;
    if (!el) return;
    if (isOpen) el.removeAttribute('inert');
    else el.setAttribute('inert', '');
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current?.();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    drawerRef.current?.querySelector<HTMLElement>('a, button')?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKey);
    };
  }, [isOpen]);

  const navContent = (
    <nav aria-label="Main" className="flex flex-col gap-0.5">
      {links.map((link) => {
        const isActive = link.href === current;
        return (
          <Link
            key={link.href}
            href={link.href}
            onClick={onClose}
            aria-current={isActive ? 'page' : undefined}
            className={`flex items-center gap-2.5 h-10 md:h-9 px-3 rounded-lg text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/40 ${
              isActive
                ? 'bg-white text-neutral-900 font-medium shadow-[0_1px_2px_rgba(0,0,0,0.06)] ring-1 ring-neutral-200'
                : 'text-neutral-600 hover:bg-neutral-200/60 hover:text-neutral-900'
            }`}
          >
            <link.icon
              className={`w-4 h-4 shrink-0 ${isActive ? 'text-brand-600' : 'text-neutral-500'}`}
              strokeWidth={1.75}
              aria-hidden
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
        aria-hidden
        className={`md:hidden fixed inset-0 z-40 bg-neutral-900/40 transition-opacity duration-200 ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />

      {/* Mobile drawer: slides in from the start edge (left in English, right in Arabic) */}
      <aside
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        className={`md:hidden fixed top-0 start-0 h-dvh w-72 max-w-[85vw] z-50 flex flex-col p-3 bg-neutral-50 border-e border-neutral-200 transition-transform duration-200 ease-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full rtl:translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between h-11 mb-3 px-2">
          <BrandMark />
          <button
            onClick={onClose}
            aria-label="Close menu"
            className="inline-flex items-center justify-center w-10 h-10 -me-2 rounded-lg text-neutral-500 hover:text-neutral-900 hover:bg-neutral-200/60 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">{navContent}</div>
      </aside>
    </>
  );
}
