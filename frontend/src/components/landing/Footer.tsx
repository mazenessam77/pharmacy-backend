'use client';

import Link from 'next/link';
import BrandMark from '@/components/shared/BrandMark';
import { useTranslation } from 'react-i18next';

export default function Footer() {
  const { t } = useTranslation('footer');


  const links = [
    { label: t('links.signIn'), href: '/login' },
    { label: t('links.registerPatient'), href: '/register' },
    { label: t('links.registerPharmacy'), href: '/register' },
  ];

  return (
    <footer className="bg-neutral-900 text-white">
      <div className="max-w-7xl mx-auto px-6 lg:px-12 py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
          <div className="md:col-span-2">
            <BrandMark tone="light" className="mb-4" />
            <p className="text-sm text-neutral-400 leading-relaxed max-w-sm">
              {t('tagline')}
            </p>
          </div>

          <div>
            <h4 className="text-sm font-medium text-white mb-4">{t('platform')}</h4>
            <div className="space-y-3">
              {links.map((link) => (
                <Link key={link.label} href={link.href} className="block text-sm text-neutral-400 hover:text-white transition-colors duration-200">
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-6 lg:px-12 py-5 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-neutral-400">{t('copyright', { year: new Date().getFullYear() })}</p>
          <p className="text-xs text-neutral-400">{t('slogan')}</p>
        </div>
      </div>
    </footer>
  );
}
