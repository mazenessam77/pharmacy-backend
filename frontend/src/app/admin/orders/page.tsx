'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { adminService } from '@/lib/services/adminService';
import { Order } from '@/types';
import Badge from '@/components/ui/Badge';
import { ListSkeleton } from '@/components/ui/Skeleton';
import { statusLabel, statusVariant, formatDate } from '@/lib/helpers';
import { ShoppingBag, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

const FILTERS = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'offered', label: 'Offered' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'preparing', label: 'Preparing' },
  { value: 'out_for_delivery', label: 'In Transit' },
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

  return (
    <div className="max-w-5xl">
      <p className="text-xs text-neutral-500 mb-1">Oversight</p>
      <h1 className="page-title mb-8">All Orders</h1>

      <div className="flex gap-2 mb-6 flex-wrap">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={`px-4 py-2 text-xs   border transition-colors duration-200 ${
              filter === f.value
                ? 'bg-neutral-900 text-white border-neutral-900'
                : 'bg-white text-neutral-500 border-neutral-200 hover:border-neutral-900'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <ListSkeleton count={5} />
      ) : orders.length === 0 ? (
        <div className="border border-neutral-200 p-16 text-center rounded-xl bg-white">
          <ShoppingBag className="w-8 h-8 text-neutral-300 mx-auto mb-3" />
          <p className="text-xs text-neutral-500">No orders found</p>
        </div>
      ) : (
        <div className="border border-neutral-200 rounded-xl bg-white">
          <div className="grid grid-cols-12 gap-4 px-5 py-3 border-b border-neutral-200 bg-neutral-50">
            <div className="col-span-2 text-xs text-neutral-500">ID</div>
            <div className="col-span-3 text-xs text-neutral-500">Medicines</div>
            <div className="col-span-2 text-xs text-neutral-500">Type</div>
            <div className="col-span-2 text-xs text-neutral-500">Status</div>
            <div className="col-span-2 text-xs text-neutral-500">Date</div>
            <div className="col-span-1 text-xs text-neutral-500 text-end"></div>
          </div>
          {orders.map((order) => (
            <div key={order._id} className="grid grid-cols-12 gap-4 px-5 py-4 border-b border-neutral-100 items-center hover:bg-neutral-50 transition-colors">
              <Link href={`/admin/orders/${order._id}`} className="col-span-2 text-xs text-neutral-500">
                #{order._id.slice(-8)}
              </Link>
              <Link href={`/admin/orders/${order._id}`} className="col-span-3 text-sm truncate">
                {order.medicines.map((m) => m.name).join(', ')}
              </Link>
              <Link href={`/admin/orders/${order._id}`} className="col-span-2 text-xs capitalize">{order.deliveryType}</Link>
              <Link href={`/admin/orders/${order._id}`} className="col-span-2">
                <Badge variant={statusVariant(order.status)}>{statusLabel(order.status)}</Badge>
              </Link>
              <Link href={`/admin/orders/${order._id}`} className="col-span-2 text-xs text-neutral-500">{formatDate(order.createdAt)}</Link>
              <div className="col-span-1 text-end">
                <button
                  onClick={(e) => handleDelete(order._id, e)}
                  className="text-neutral-500 hover:text-neutral-900 transition-colors"
                  title="Delete order"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {pagination.pages > 1 && (
        <div className="flex justify-center gap-2 mt-8">
          {Array.from({ length: pagination.pages }, (_, i) => (
            <button
              key={i}
              onClick={() => fetchOrders(i + 1)}
              className={`w-8 h-8 text-xs border transition-colors ${
                pagination.page === i + 1
                  ? 'bg-neutral-900 text-white border-neutral-900'
                  : 'border-neutral-200 hover:border-neutral-900'
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
