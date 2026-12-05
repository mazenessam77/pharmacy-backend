'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { adminService } from '@/lib/services/adminService';
import { Order } from '@/types';
import Badge from '@/components/ui/Badge';
import { ListSkeleton } from '@/components/ui/Skeleton';
import { statusLabel, statusVariant, formatDate } from '@/lib/helpers';
import { ShoppingBag, Trash2 } from 'lucide-react';
import PageHeader from '@/components/shared/PageHeader';
import FilterTabs from '@/components/ui/FilterTabs';
import Pagination from '@/components/ui/Pagination';
import EmptyState from '@/components/ui/EmptyState';
import toast from 'react-hot-toast';

const FILTERS = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'offered', label: 'Offered' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'preparing', label: 'Preparing' },
  { value: 'out_for_delivery', label: 'Out for delivery' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [pagination, setPagination] = useState({ page: 1, pages: 1 });

  const fetchOrders = async (page = 1) => {
    setLoading(true);
    try {
      const res = await adminService.getOrders({ page, status: filter || undefined });
      setOrders(res.data.data?.orders || res.data.data || []);
      setPagination(res.data.pagination || { page: 1, pages: 1 });
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [filter]);

  const handleDelete = async (orderId: string, e: React.MouseEvent) => {
    e.preventDefault();
    if (!confirm('Delete this order and its messages? This cannot be undone.')) return;
    try {
      await adminService.deleteOrder(orderId);
      setOrders(orders.filter((o) => o._id !== orderId));
      toast.success('Order deleted');
    } catch {
      toast.error('Delete failed');
    }
  };

  const medicinesText = (order: Order) =>
    order.medicines.length > 0 ? order.medicines.map((m) => m.name).join(', ') : 'Prescription order';

  const deleteButton = (order: Order) => (
    <button
      type="button"
      onClick={(e) => handleDelete(order._id, e)}
      aria-label={`Delete order #${order._id.slice(-8)}`}
      title="Delete order"
      className="inline-flex items-center justify-center w-10 h-10 sm:w-8 sm:h-8 rounded-lg text-neutral-500 hover:text-red-600 hover:bg-red-50 transition-colors"
    >
      <Trash2 className="w-4 h-4" />
    </button>
  );

  return (
    <div className="max-w-6xl">
      <PageHeader title="Orders" description="Every order on PharmaLink, across all pharmacies" />

      <FilterTabs label="Filter orders by status" options={FILTERS} value={filter} onChange={setFilter} className="mb-5" />

      {loading ? (
        <ListSkeleton count={5} />
      ) : orders.length === 0 ? (
        <EmptyState icon={ShoppingBag} title={filter ? 'No orders with this status' : 'No orders yet'} />
      ) : (
        <div className="card overflow-hidden">
          <table className="hidden md:table w-full text-sm">
            <thead className="bg-neutral-50 border-b border-neutral-200">
              <tr className="text-xs text-neutral-500">
                <th scope="col" className="px-5 h-10 font-normal text-start">Order</th>
                <th scope="col" className="px-3 h-10 font-normal text-start">Medicines</th>
                <th scope="col" className="px-3 h-10 font-normal text-start">Type</th>
                <th scope="col" className="px-3 h-10 font-normal text-start">Status</th>
                <th scope="col" className="px-3 h-10 font-normal text-start">Date</th>
                <th scope="col" className="px-5 h-10"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {orders.map((order) => (
                <tr key={order._id} className="hover:bg-neutral-50/60 transition-colors">
                  <td className="px-5 py-3">
                    <Link href={`/admin/orders/${order._id}`} className="figure text-neutral-900 hover:underline underline-offset-2">
                      #{order._id.slice(-8)}
                    </Link>
                  </td>
                  <td className="px-3 py-3 text-neutral-700 max-w-[18rem] truncate">{medicinesText(order)}</td>
                  <td className="px-3 py-3 text-neutral-700 capitalize">{order.deliveryType}</td>
                  <td className="px-3 py-3"><Badge variant={statusVariant(order.status)}>{statusLabel(order.status)}</Badge></td>
                  <td className="px-3 py-3 text-neutral-600 tabular-nums whitespace-nowrap">{formatDate(order.createdAt)}</td>
                  <td className="px-5 py-2 text-end">{deleteButton(order)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <ul className="md:hidden divide-y divide-neutral-100">
            {orders.map((order) => (
              <li key={order._id} className="flex items-start gap-2 pe-2">
                <Link href={`/admin/orders/${order._id}`} className="flex-1 min-w-0 ps-4 py-3 hover:bg-neutral-50 transition-colors">
                  <div className="flex items-center justify-between gap-2">
                    <span className="figure text-sm text-neutral-900">#{order._id.slice(-8)}</span>
                    <Badge variant={statusVariant(order.status)}>{statusLabel(order.status)}</Badge>
                  </div>
                  <p className="text-sm text-neutral-700 truncate mt-1">{medicinesText(order)}</p>
                  <p className="text-xs text-neutral-500 mt-1">
                    <span className="capitalize">{order.deliveryType}</span> · <span className="tabular-nums">{formatDate(order.createdAt)}</span>
                  </p>
                </Link>
                <div className="pt-2">{deleteButton(order)}</div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Pagination page={pagination.page} pages={pagination.pages} onChange={(page) => fetchOrders(page)} />
    </div>
  );
}
