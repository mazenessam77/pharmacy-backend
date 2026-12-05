'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuthStore } from '@/store/authStore';
import BrandMark from '@/components/shared/BrandMark';
import OfferPreview from '@/components/shared/OfferPreview';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (isAuthenticated && user) {
      const routes: Record<string, string> = {
        patient: '/patient/dashboard',
        pharmacy: '/pharmacy/dashboard',
        admin: '/admin/dashboard',
      };
      router.replace(routes[user.role] || '/');
    }
  }, [isAuthenticated, user, router]);

  return (
    <div className="min-h-screen flex bg-white">
      {/* Side panel: what the product does, shown rather than told */}
      <aside className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 bg-neutral-50 border-e border-neutral-200">
        <Link href="/" className="self-start rounded-md">
          <BrandMark />
        </Link>
        <div className="flex flex-col items-center">
          <OfferPreview />
          <p className="mt-8 max-w-md text-center text-sm text-neutral-600">
            Send a medicine list or a prescription photo. Pharmacies nearby reply with prices, and you choose one.
          </p>
        </div>
        <p className="text-xs text-neutral-500">Pharmacies across Egypt</p>
      </aside>

      {/* Form */}
      <main className="w-full lg:w-1/2 flex items-center justify-center px-5 py-10 sm:px-10 sm:py-16 lg:px-16 overflow-y-auto">
        <div className="w-full max-w-sm">
          <Link href="/" className="inline-flex mb-10 lg:hidden rounded-md">
            <BrandMark />
          </Link>
          {children}
        </div>
      </main>
    </div>
  );
}
