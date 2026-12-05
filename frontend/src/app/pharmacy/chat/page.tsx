'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/ui/EmptyState';
import { useOrderStore } from '@/store/orderStore';
import { ListSkeleton } from '@/components/ui/Skeleton';
import Badge from '@/components/ui/Badge';
import { statusLabel, statusVariant, formatDate } from '@/lib/helpers';
import { MessageCircle } from 'lucide-react';
import { User } from '@/types';

export default function PharmacyChatListPage() {
  const { orders, fetchOrders, isLoading } = useOrderStore();

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const chatOrders = orders.filter(
    (o) => ['confirmed', 'preparing', 'out_for_delivery', 'delivered'].includes(o.status)
  );

  return (
    <div className="max-w-3xl">
      <PageHeader title="Messages" description="Conversations with patients about orders you are filling" />

      {isLoading ? (
        <ListSkeleton count={4} />
      ) : chatOrders.length === 0 ? (
        <EmptyState
          icon={MessageCircle}
          title="No conversations yet"
          description="A chat opens once a patient accepts your offer"
        />
      ) : (
        <ul className="card divide-y divide-neutral-100 overflow-hidden">
          {chatOrders.map((order) => {
            const patient = order.patientId as User;
            return (
              <li key={order._id}>
                <Link
                  href={`/pharmacy/chat/${order._id}`}
                  className="flex items-center gap-3 px-4 sm:px-5 py-3.5 hover:bg-neutral-50 transition-colors focus-visible:outline-none focus-visible:bg-neutral-50"
                >
                  <span className="w-9 h-9 shrink-0 rounded-full bg-neutral-100 text-neutral-600 text-sm font-medium inline-flex items-center justify-center" aria-hidden>
                    {(typeof patient === 'object' ? patient.name : 'P').charAt(0).toUpperCase()}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="text-sm font-medium text-neutral-900 truncate">
                        {typeof patient === 'object' ? patient.name : 'Patient'}
                      </p>
                      <p className="text-xs text-neutral-500 shrink-0 tabular-nums">{formatDate(order.createdAt)}</p>
                    </div>
                    <div className="flex items-center justify-between gap-3 mt-0.5">
                      <p className="text-sm text-neutral-600 truncate">
                        {order.medicines.length > 0 ? order.medicines.map((m) => m.name).join(', ') : 'Prescription order'}
                      </p>
                      <Badge variant={statusVariant(order.status)}>{statusLabel(order.status)}</Badge>
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
