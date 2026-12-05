'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useOrderStore } from '@/store/orderStore';
import Badge from '@/components/ui/Badge';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { statusLabel, statusVariant, formatDate } from '@/lib/helpers';
import { Plus, ArrowRight, ShoppingBag } from 'lucide-react';
import MedicineIcon from '@/components/shared/MedicineIcon';
import PageHeader, { primaryLinkClass } from '@/components/shared/PageHeader';

const ACTIVE = ['pending', 'offered', 'confirmed', 'preparing', 'out_for_delivery'];

export default function PatientDashboard() {
  const { orders, fetchOrders, isLoading } = useOrderStore();

  useEffect(() => { fetchOrders({ page: 1 }); }, [fetchOrders]);

  const recentOrders = orders.slice(0, 5);
  const activeCount = orders.filter((o) => ACTIVE.includes(o.status)).length;
  const offeredCount = orders.filter((o) => o.status === 'offered').length;
  const deliveredCount = orders.filter((o) => o.status === 'delivered').length;

  const stats = [
    { label: 'In progress', value: activeCount },
    { label: 'Offers waiting for you', value: offeredCount, highlight: offeredCount > 0 },
    { label: 'Delivered', value: deliveredCount },
  ];

  return (
    <div className="max-w-5xl">
      <PageHeader
        title="Overview"
        description="Your medicine requests, the pharmacies that answered, and where each order is"
        actions={
          <Link href="/patient/orders/new" className={primaryLinkClass}>
            <Plus className="w-4 h-4" />
            New request
          </Link>
        }
      />

      {/* Figures */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {stats.map((s) => (
          <div key={s.label} className="card px-5 py-4">
            <p className="text-sm text-neutral-600">{s.label}</p>
            <p className={`mt-2 text-3xl font-medium tabular-nums ${s.highlight ? 'text-brand-700' : 'text-neutral-900'}`}>
              {s.value}
            </p>
          </div>
        ))}
      </div>

      {/* Recent orders */}
      <section className="card">
        <div className="flex items-center justify-between h-14 px-5 border-b border-neutral-200">
          <h2 className="section-title">Recent orders</h2>
          <Link
            href="/patient/orders"
            className="inline-flex items-center gap-1 text-sm text-neutral-600 hover:text-neutral-900 transition-colors"
          >
            All orders
            <ArrowRight className="w-4 h-4 icon-directional" />
          </Link>
        </div>

        {isLoading ? (
          <div className="p-5 space-y-3">{[1, 2, 3].map((i) => <CardSkeleton key={i} />)}</div>
        ) : recentOrders.length === 0 ? (
          <div className="py-16 px-5 text-center">
            <ShoppingBag className="w-6 h-6 text-neutral-400 mx-auto mb-3" strokeWidth={1.5} />
            <p className="text-sm text-neutral-900 font-medium">No requests yet</p>
            <p className="text-sm text-neutral-600 mt-1 mb-5">
              Send a medicine list or a prescription photo to nearby pharmacies
            </p>
            <Link href="/patient/orders/new" className={primaryLinkClass}>
              <Plus className="w-4 h-4" />
              New request
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-neutral-100">
            {recentOrders.map((order) => (
              <li key={order._id}>
                <Link
                  href={`/patient/orders/${order._id}`}
                  className="flex items-center gap-4 px-5 py-3.5 hover:bg-neutral-50 transition-colors group"
                >
                  <MedicineIcon name={order.medicines[0]?.name ?? 'Medicine'} size="md" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-neutral-900 truncate">
                      {order.medicines.length > 0
                        ? order.medicines.map((m) => m.name).join(', ')
                        : 'Prescription order'}
                    </p>
                    <p className="text-xs text-neutral-500 mt-0.5 tabular-nums">{formatDate(order.createdAt)}</p>
                  </div>
                  <Badge variant={statusVariant(order.status)}>{statusLabel(order.status)}</Badge>
                  <ArrowRight className="w-4 h-4 text-neutral-400 group-hover:text-neutral-700 transition-colors icon-directional" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
