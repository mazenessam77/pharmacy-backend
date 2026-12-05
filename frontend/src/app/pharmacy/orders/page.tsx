'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useOrderStore } from '@/store/orderStore';
import Badge from '@/components/ui/Badge';
import { ListSkeleton } from '@/components/ui/Skeleton';
import { statusLabel, statusVariant, formatDate } from '@/lib/helpers';
import { ShoppingBag } from 'lucide-react';
import PageHeader from '@/components/shared/PageHeader';
import FilterTabs from '@/components/ui/FilterTabs';
import Pagination from '@/components/ui/Pagination';
import EmptyState from '@/components/ui/EmptyState';

const FILTERS = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'preparing', label: 'Preparing' },
  { value: 'out_for_delivery', label: 'Out for delivery' },
  { value: 'delivered', label: 'Delivered' },
];

export default function PharmacyOrdersPage() {
  const { orders, fetchOrders, isLoading, pagination } = useOrderStore();
  const [filter, setFilter] = useState('');

  useEffect(() => {
    fetchOrders({ page: 1, status: filter || undefined });
  }, [fetchOrders, filter]);

  return (
    <div className="max-w-5xl">
      <PageHeader title="Orders" description="Requests from patients in your area and orders you are filling" />

      <FilterTabs label="Filter orders by status" options={FILTERS} value={filter} onChange={setFilter} className="mb-5" />

      {isLoading ? (
        <ListSkeleton count={5} />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title={filter ? 'No orders with this status' : 'No orders yet'}
          description={filter ? 'Try another filter' : 'New requests from your area appear here'}
        />
      ) : (
        <ul className="space-y-2">
          {orders.map((order) => (
            <li key={order._id}>
              <Link href={`/pharmacy/orders/${order._id}`} className="list-card">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium text-neutral-900 min-w-0 line-clamp-2">
                    {order.medicines.length > 0
                      ? order.medicines.map((m) => `${m.name} ×${m.quantity}`).join(', ')
                      : 'Prescription request, review the image'}
                  </p>
                  <Badge variant={statusVariant(order.status)}>{statusLabel(order.status)}</Badge>
                </div>
                <p className="mt-1.5 text-xs text-neutral-500 flex flex-wrap items-center gap-x-1.5">
                  <span className="figure">#{order._id.slice(-8)}</span>
                  <span aria-hidden>·</span>
                  <span className="capitalize">{order.deliveryType}</span>
                  <span aria-hidden>·</span>
                  <span className="tabular-nums">{formatDate(order.createdAt)}</span>
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Pagination
        page={pagination.page}
        pages={pagination.pages}
        onChange={(page) => fetchOrders({ page, status: filter || undefined })}
      />
    </div>
  );
}
