'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { adminService } from '@/lib/services/adminService';
import { AdminStats } from '@/types';
import { CardSkeleton } from '@/components/ui/Skeleton';
import PageHeader from '@/components/shared/PageHeader';

const fmt = (n: number | undefined) => (typeof n === 'number' ? n.toLocaleString('en-US') : '—');

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    adminService
      .getStats()
      .then((res) => setStats(res.data.data?.stats || res.data.data))
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="max-w-5xl space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[1, 2, 3, 4].map((i) => <CardSkeleton key={i} />)}
        </div>
        <CardSkeleton />
      </div>
    );
  }

  if (failed || !stats) {
    return (
      <div className="max-w-5xl">
        <PageHeader title="Overview" />
        <div className="card p-5 text-sm text-neutral-700">The numbers could not be loaded. Refresh to try again</div>
      </div>
    );
  }

  const today = stats.ordersToday ?? stats.todayOrders;
  const rate = stats.totalOrders > 0 ? Math.round((stats.deliveredOrders / stats.totalOrders) * 100) : 0;

  const counts = [
    { label: 'Patients', value: stats.totalPatients },
    { label: 'Pharmacies', value: stats.totalPharmacies },
    { label: 'Orders', value: stats.totalOrders },
    { label: 'Orders today', value: today, highlight: true },
  ];

  const shortcuts = [
    { href: '/admin/pharmacies', label: 'Verify pharmacies' },
    { href: '/admin/side-effects', label: 'Review side effect reports' },
    { href: '/admin/orders', label: 'All orders' },
  ];

  return (
    <div className="max-w-5xl">
      <PageHeader title="Overview" description="PharmaLink across all governorates" />

      <dl className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-4">
        {counts.map((c) => (
          <div key={c.label} className="card px-4 py-3 sm:px-5 sm:py-4">
            <dt className="text-sm text-neutral-600">{c.label}</dt>
            <dd className={`mt-1.5 sm:mt-2 text-2xl sm:text-3xl font-medium tabular-nums ${c.highlight ? 'text-brand-700' : 'text-neutral-900'}`}>
              {fmt(c.value)}
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-4 lg:grid-cols-3 items-start">
        <section className="card p-4 sm:p-5 lg:col-span-2" aria-labelledby="delivery-rate">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="delivery-rate" className="section-title">Delivered</h2>
            <p className="text-3xl font-medium tabular-nums text-neutral-900">{rate}%</p>
          </div>
          <div
            className="mt-4 h-2 rounded-full bg-neutral-100 overflow-hidden"
            role="progressbar"
            aria-valuenow={rate}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-labelledby="delivery-rate"
          >
            <div className="h-full rounded-full bg-brand-600" style={{ width: `${rate}%` }} />
          </div>
          <p className="mt-3 text-sm text-neutral-600">
            <span className="tabular-nums text-neutral-900">{fmt(stats.deliveredOrders)}</span> of{' '}
            <span className="tabular-nums text-neutral-900">{fmt(stats.totalOrders)}</span> orders delivered, all time
          </p>
        </section>

        <nav className="card overflow-hidden" aria-label="Shortcuts">
          <ul className="divide-y divide-neutral-100">
            {shortcuts.map((s) => (
              <li key={s.href}>
                <Link
                  href={s.href}
                  className="flex items-center justify-between gap-3 h-12 px-4 sm:px-5 text-sm text-neutral-800 hover:bg-neutral-50 transition-colors group"
                >
                  {s.label}
                  <ArrowRight className="w-4 h-4 text-neutral-400 group-hover:text-neutral-700 transition-colors icon-directional" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}
