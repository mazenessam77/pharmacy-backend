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
import { Power, ArrowRight } from 'lucide-react';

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
    <div className="max-w-4xl">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-8">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="mt-2 text-sm text-neutral-600">
            {isOnline ? 'Open. Patients nearby can send you requests' : 'Closed. You will not receive new requests'}
          </p>
        </div>
        <Button
          variant="outline"
          onClick={toggleOnline}
          isLoading={toggling}
          aria-pressed={isOnline}
        >
          {!toggling && (
            <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-brand-600' : 'bg-neutral-400'}`} aria-hidden />
          )}
          {isOnline ? 'Open' : 'Closed'}
          <Power className="w-4 h-4 text-neutral-500" />
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-px bg-neutral-200 border border-neutral-200 mb-10 rounded-xl overflow-hidden">
        {[
          { label: 'Pending Requests', value: pendingOrders.length },
          { label: 'Active Orders', value: activeOrders.length },
          { label: 'Delivered', value: deliveredCount },
        ].map((stat) => (
          <div key={stat.label} className="bg-white p-6 text-center">
            <p className="text-4xl font-normal">{stat.value}</p>
            <p className="text-xs text-neutral-500 mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Pending Orders */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="section-title">Incoming Requests</h2>
          <Link
            href="/pharmacy/orders"
            className="text-xs text-neutral-500 hover:text-neutral-900 transition-colors inline-flex items-center gap-1"
          >
            View All <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => <CardSkeleton key={i} />)}
          </div>
        ) : pendingOrders.length === 0 ? (
          <div className="border border-neutral-200 p-10 text-center rounded-xl bg-white">
            <p className="text-xs text-neutral-500">No pending requests</p>
          </div>
        ) : (
          <div className="space-y-3">
            {pendingOrders.slice(0, 5).map((order) => (
              <Link
                key={order._id}
                href={`/pharmacy/orders/${order._id}`}
                className="block border border-neutral-200 p-5 hover:border-neutral-900 transition-colors duration-300 rounded-xl bg-white"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm mb-1">
                      {order.medicines.map((m) => `${m.name} x${m.quantity}`).join(', ')}
                    </p>
                    <p className="text-xs text-neutral-500">
                      {order.deliveryType} · {formatDate(order.createdAt)}
                    </p>
                  </div>
                  <Badge variant={statusVariant(order.status)}>
                    {statusLabel(order.status)}
                  </Badge>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
