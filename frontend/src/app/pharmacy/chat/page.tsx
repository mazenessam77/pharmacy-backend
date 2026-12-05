'use client';

import { useEffect } from 'react';
import Link from 'next/link';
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
      <p className="text-xs text-neutral-500 mb-1">Messages</p>
      <h1 className="page-title mb-8">Conversations</h1>

      {isLoading ? (
        <ListSkeleton count={4} />
      ) : chatOrders.length === 0 ? (
        <div className="border border-neutral-200 p-16 text-center rounded-xl bg-white">
          <MessageCircle className="w-8 h-8 text-neutral-300 mx-auto mb-3" />
          <p className="text-xs text-neutral-500">No conversations yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {chatOrders.map((order) => {
            const patient = order.patientId as User;
            return (
              <Link
                key={order._id}
                href={`/pharmacy/chat/${order._id}`}
                className="block border border-neutral-200 p-5 hover:border-neutral-900 transition-colors duration-300 rounded-xl bg-white"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">
                      {typeof patient === 'object' ? patient.name : 'Patient'}
                    </p>
                    <p className="text-xs text-neutral-500 mt-1">
                      {order.medicines.map((m) => m.name).join(', ')}
                    </p>
                  </div>
                  <div className="text-end">
                    <Badge variant={statusVariant(order.status)}>
                      {statusLabel(order.status)}
                    </Badge>
                    <p className="text-xs text-neutral-500 mt-1">{formatDate(order.createdAt)}</p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
