import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export default function CTASection() {
  return (
    <section className="py-20 lg:py-24 bg-neutral-50 border-y border-neutral-200">
      <div className="max-w-3xl mx-auto px-6 text-center">
        <h2 className="text-3xl sm:text-4xl font-medium text-neutral-900 leading-[1.12] tracking-tight">
          Your next prescription, priced by the pharmacies near you
        </h2>
        <p className="mt-4 text-base text-neutral-600 max-w-xl mx-auto">
          Create an account to send your first request. Pharmacy owners can register to receive requests from patients nearby.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/register"
            className="inline-flex items-center justify-center gap-2 h-12 px-5 rounded-lg bg-brand-600 text-white text-base font-medium hover:bg-brand-700 active:scale-[0.98] transition-[background-color,transform]"
          >
            Create an account
            <ArrowRight className="w-4 h-4 icon-directional" />
          </Link>
          <Link
            href="/register"
            className="inline-flex items-center justify-center h-12 px-5 rounded-lg border border-neutral-300 bg-white text-neutral-900 text-base font-medium hover:bg-neutral-50 hover:border-neutral-400 transition-colors"
          >
            Register your pharmacy
          </Link>
        </div>
      </div>
    </section>
  );
}
