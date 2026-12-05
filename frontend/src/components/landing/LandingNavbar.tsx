'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import BrandMark from '@/components/shared/BrandMark';
import { Menu, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import LanguageSwitcher from '@/components/shared/LanguageSwitcher';

const navLinks = [
  { key: 'links.features', href: '#features' },
  { key: 'links.categories', href: '#categories' },
  { key: 'links.howItWorks', href: '#how-it-works' },
  { key: 'links.news', href: '#news' },
  { key: 'links.about', href: '#about' },
] as const;

export default function LandingNavbar() {
  const { t } = useTranslation('nav');
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollTo = (href: string) => {
    setMobileOpen(false);
    const el = document.querySelector(href);
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <>
      <header
        className={`fixed top-0 start-0 end-0 z-50 transition-[background-color,border-color] duration-300 ${
          scrolled
            ? 'bg-white/90 backdrop-blur-md border-b border-neutral-200/70 shadow-[0_1px_2px_rgba(15,23,42,0.04)]'
            : 'bg-transparent'
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 lg:px-12 flex items-center justify-between h-16 lg:h-20">
          {/* Logo */}
          <button
            onClick={() => scrollTo('#hero')}
            aria-label={t('aria.home')}
            className="flex items-center gap-2.5 group"
          >
            <BrandMark className="text-lg" />
          </button>

          {/* Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-1">
            {navLinks.map((link) => (
              <button
                key={link.href}
                onClick={() => scrollTo(link.href)}
                className="px-3.5 py-2 rounded-lg text-sm font-medium text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100 transition-colors duration-200"
              >
                {t(link.key)}
              </button>
            ))}
          </nav>

          {/* CTA Buttons */}
          <div className="hidden lg:flex items-center gap-2">
            <LanguageSwitcher variant="full" />
            <Link
              href="/login"
              className="text-sm font-medium text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100 px-3 h-9 inline-flex items-center rounded-lg transition-colors duration-200"
            >
              {t('actions.signIn')}
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center h-9 px-4 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg active:scale-[0.98] transition-[background-color,transform]"
            >
              {t('actions.getStarted')}
            </Link>
          </div>

          {/* Mobile: switcher + hamburger */}
          <div className="lg:hidden flex items-center gap-1">
            <LanguageSwitcher variant="compact" />
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label={mobileOpen ? t('aria.closeMenu') : t('aria.openMenu')}
              aria-expanded={mobileOpen}
              className="p-2 rounded-full text-neutral-700 hover:bg-neutral-100 transition-colors"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Menu */}
        {mobileOpen && (
          <div
            className="animate-fade-in-up fixed inset-x-0 top-16 z-40 bg-white border-b border-neutral-200/70 shadow-[0_16px_32px_-16px_rgba(15,23,42,0.12)] px-6 py-6"
          >
            <div className="flex flex-col gap-1 mb-6">
              {navLinks.map((link) => (
                <button
                  key={link.href}
                  onClick={() => scrollTo(link.href)}
                  className="text-start px-4 py-3 text-sm font-medium text-neutral-700 hover:text-neutral-900 hover:bg-neutral-100 rounded-lg transition-colors"
                >
                  {t(link.key)}
                </button>
              ))}
            </div>
            <div className="flex flex-col gap-3 pt-4 border-t border-neutral-200/70">
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="w-full py-3 text-center text-sm font-medium text-neutral-700 border border-neutral-300 rounded-lg hover:border-neutral-400 hover:text-neutral-900 transition-colors"
              >
                {t('actions.signIn')}
              </Link>
              <Link
                href="/register"
                onClick={() => setMobileOpen(false)}
                className="w-full py-3 text-center text-sm font-medium text-white bg-brand-600 hover:bg-brand-700 rounded-lg transition-colors"
              >
                {t('actions.getStartedFree')}
              </Link>
            </div>
          </div>
        )}
    </>
  );
}
