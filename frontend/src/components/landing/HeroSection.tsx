'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import OfferPreview from '@/components/shared/OfferPreview';

export default function HeroSection() {
  const { t } = useTranslation(['landing', 'common']);

  return (
    <section id="hero" className="bg-white border-b border-neutral-200">
      <div className="max-w-6xl mx-auto px-6 lg:px-8 pt-28 pb-16 lg:pt-36 lg:pb-24">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Copy */}
          <div className="animate-fade-in-up">
            <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-medium leading-[1.08] tracking-[-0.02em] text-neutral-900 rtl:leading-[1.35]">
              {t('hero.titleLine1')}
              <span className="block text-neutral-500">{t('hero.titleHighlight')}</span>
            </h1>

            <p className="mt-6 text-lg leading-7 text-neutral-600 max-w-xl">{t('hero.subtitle')}</p>

            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <Link
                href="/register"
                className="inline-flex items-center justify-center gap-2 h-12 px-5 rounded-lg bg-brand-600 text-white text-base font-medium hover:bg-brand-700 active:scale-[0.98] transition-[background-color,transform]"
              >
                {t('common:buttons.getStartedFree')}
                <ArrowRight className="w-4 h-4 icon-directional" />
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex items-center justify-center h-12 px-5 rounded-lg border border-neutral-300 bg-white text-neutral-900 text-base font-medium hover:bg-neutral-50 hover:border-neutral-400 transition-colors"
              >
                {t('common:buttons.seeHowItWorks')}
              </a>
            </div>
          </div>

          {/* The product, shown: one request and the offers that came back */}
          <div className="animate-fade-in-up [animation-delay:80ms] flex justify-center lg:justify-end">
            <figure className="w-full max-w-md">
              <OfferPreview />
              <figcaption className="mt-3 text-center text-xs text-neutral-500">{t('hero.previewCaption')}</figcaption>
            </figure>
          </div>
        </div>
      </div>
    </section>
  );
}
