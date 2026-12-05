'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useOrderStore } from '@/store/orderStore';
import Badge from '@/components/ui/Badge';
import { ListSkeleton } from '@/components/ui/Skeleton';
import FilterTabs from '@/components/ui/FilterTabs';
import Pagination from '@/components/ui/Pagination';
import EmptyState from '@/components/ui/EmptyState';
import PageHeader, { primaryLinkClass } from '@/components/shared/PageHeader';
import { statusLabel, statusVariant, formatDate } from '@/lib/helpers';
import { Plus, ShoppingBag, Truck, Store } from 'lucide-react';

const STATUS_FILTERS = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'offered', label: 'Offers available' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'preparing', label: 'Preparing' },
  { value: 'out_for_delivery', label: 'Out for delivery' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

export default function PatientOrdersPage() {
  const { orders, fetchOrders, isLoading, pagination } = useOrderStore();
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    fetchOrders({ page: 1, status: statusFilter || undefined });
  }, [fetchOrders, statusFilter]);

  const newRequest = (
    <Link href="/patient/orders/new" className={primaryLinkClass}>
      <Plus className="w-4 h-4" />
      New request
    </Link>
  );

  return (
    <div className="max-w-5xl">
      <PageHeader title="My orders" description="Requests you sent and the orders pharmacies are filling" actions={newRequest} />

      <FilterTabs label="Filter orders by status" options={STATUS_FILTERS} value={statusFilter} onChange={setStatusFilter} className="mb-5" />

      {isLoading ? (
        <ListSkeleton count={5} />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title={statusFilter ? 'No orders with this status' : 'No requests yet'}
          description={statusFilter ? 'Try another filter' : 'Send a request and pharmacies in your area reply with offers'}
          action={statusFilter ? undefined : newRequest}
        />
      ) : (
        <ul className="space-y-2">
          {orders.map((order) => (
            <li key={order._id}>
              <Link href={`/patient/orders/${order._id}`} className="list-card">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium text-neutral-900 min-w-0 line-clamp-2">
                    {order.medicines.length > 0
                      ? order.medicines.map((m) => `${m.name} ×${m.quantity}`).join(', ')
                      : 'Prescription request'}
                  </p>
                  <Badge variant={statusVariant(order.status)}>{statusLabel(order.status)}</Badge>
                </div>
                <p className="mt-1.5 text-xs text-neutral-500 flex flex-wrap items-center gap-x-1.5">
                  <span className="figure">#{order._id.slice(-8)}</span>
                  <span aria-hidden>·</span>
                  <span className="inline-flex items-center gap-1 capitalize">
                    {order.deliveryType === 'delivery' ? <Truck className="w-3.5 h-3.5" aria-hidden /> : <Store className="w-3.5 h-3.5" aria-hidden />}
                    {order.deliveryType}
                  </span>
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
        onChange={(page) => fetchOrders({ page, status: statusFilter || undefined })}
      />
    </div>
  );
}
