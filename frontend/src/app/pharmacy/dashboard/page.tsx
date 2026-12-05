'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useOrderStore } from '@/store/orderStore';
import { pharmacyService } from '@/lib/services/pharmacyService';
import { userService } from '@/lib/services/userService';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { statusLabel, statusVariant, formatDate } from '@/lib/helpers';
import { getSocket } from '@/lib/socket';
import toast from 'react-hot-toast';
import { Power, ArrowRight, Inbox } from 'lucide-react';
import PageHeader from '@/components/shared/PageHeader';

export default function PharmacyDashboard() {
  const { orders, fetchOrders, isLoading } = useOrderStore();
  const [isOnline, setIsOnline] = useState(false);
  const [toggling, setToggling] = useState(false);

  useEffect(() => {
    fetchOrders({ page: 1 });
    // Load actual isOpen state from pharmacy profile
    userService.getProfile().then((res) => {
      const pharmacy = res.data.data?.pharmacyProfile || res.data.data?.pharmacy;
      if (pharmacy) setIsOnline(pharmacy.isOpen ?? true);
    }).catch(() => {});

    let cleanup = false;
    const setup = async () => {
      const socket = await getSocket();
      if (cleanup) return;
      socket.on('pharmacy:new-order', () => {
        toast.success('New order received');
        fetchOrders({ page: 1 });
      });
    };
    setup();

    return () => {
      cleanup = true;
      getSocket().then((s) => s.off('pharmacy:new-order'));
    };
  }, [fetchOrders]);

  const toggleOnline = async () => {
    setToggling(true);
    try {
      const socket = await getSocket();
      socket.emit(isOnline ? 'pharmacy:go-offline' : 'pharmacy:go-online');
      await pharmacyService.toggleStatus();
      setIsOnline(!isOnline);
    } catch {
      toast.error('Failed to toggle status');
    } finally {
      setToggling(false);
    }
  };

  const pendingOrders = orders.filter((o) => ['pending', 'offered'].includes(o.status));
  const activeOrders = orders.filter((o) => ['confirmed', 'preparing', 'out_for_delivery'].includes(o.status));
  const deliveredCount = orders.filter((o) => o.status === 'delivered').length;

  return (
    <div className="max-w-5xl">
      <PageHeader
        title="Dashboard"
        description={isOnline ? 'Open. Patients in your area can send you requests' : 'Closed. You will not receive new requests'}
        actions={
          <Button variant="outline" onClick={toggleOnline} isLoading={toggling} aria-pressed={isOnline}>
            {!toggling && (
              <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-brand-600' : 'bg-neutral-400'}`} aria-hidden />
            )}
            {isOnline ? 'Open' : 'Closed'}
            <Power className="w-4 h-4 text-neutral-500" aria-hidden />
          </Button>
        }
      />

      <div className="grid grid-cols-3 gap-3 sm:gap-4 mb-8">
        {[
          { label: 'Pending requests', value: pendingOrders.length, highlight: pendingOrders.length > 0 },
          { label: 'Active orders', value: activeOrders.length },
          { label: 'Delivered', value: deliveredCount },
        ].map((s) => (
          <div key={s.label} className="card px-3 py-3 sm:px-5 sm:py-4">
            <p className="text-xs sm:text-sm text-neutral-600 leading-4 sm:leading-5">{s.label}</p>
            <p className={`mt-1.5 sm:mt-2 text-2xl sm:text-3xl font-medium tabular-nums ${s.highlight ? 'text-brand-700' : 'text-neutral-900'}`}>
              {s.value}
            </p>
          </div>
        ))}
      </div>

      <section className="card">
        <div className="flex items-center justify-between h-14 px-4 sm:px-5 border-b border-neutral-200">
          <h2 className="section-title">Incoming requests</h2>
          <Link
            href="/pharmacy/orders"
            className="inline-flex items-center gap-1 h-10 -me-2 px-2 rounded-lg text-sm text-neutral-600 hover:text-neutral-900 transition-colors"
          >
            All orders <ArrowRight className="w-4 h-4 icon-directional" aria-hidden />
          </Link>
        </div>

        {isLoading ? (
          <div className="p-4 sm:p-5 space-y-3">{[1, 2, 3].map((i) => <CardSkeleton key={i} />)}</div>
        ) : pendingOrders.length === 0 ? (
          <div className="py-12 sm:py-16 px-5 text-center">
            <Inbox className="w-6 h-6 text-neutral-400 mx-auto mb-3" strokeWidth={1.5} aria-hidden />
            <p className="text-sm font-medium text-neutral-900">No pending requests</p>
            <p className="text-sm text-neutral-600 mt-1">
              {isOnline ? 'New requests from your area appear here' : 'Open the pharmacy to start receiving requests'}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-neutral-100">
            {pendingOrders.slice(0, 5).map((order) => (
              <li key={order._id}>
                <Link
                  href={`/pharmacy/orders/${order._id}`}
                  className="flex items-center gap-3 sm:gap-4 px-4 sm:px-5 py-3.5 hover:bg-neutral-50 transition-colors group focus-visible:outline-none focus-visible:bg-neutral-50"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-neutral-900 truncate">
                      {order.medicines.length > 0
                        ? order.medicines.map((m) => `${m.name} ×${m.quantity}`).join(', ')
                        : 'Prescription request'}
                    </p>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      <span className="capitalize">{order.deliveryType}</span>
                      <span aria-hidden> · </span>
                      <span className="tabular-nums">{formatDate(order.createdAt)}</span>
                    </p>
                  </div>
                  <Badge variant={statusVariant(order.status)}>{statusLabel(order.status)}</Badge>
                  <ArrowRight className="hidden sm:block w-4 h-4 text-neutral-400 group-hover:text-neutral-700 transition-colors icon-directional" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
