'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { adminService } from '@/lib/services/adminService';
import { Order, User, Pharmacy } from '@/types';
import Badge from '@/components/ui/Badge';
import { CardSkeleton } from '@/components/ui/Skeleton';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import PageHeader from '@/components/shared/PageHeader';
import { statusLabel, statusVariant, formatDateTime } from '@/lib/helpers';

export default function AdminOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await adminService.getOrderDetail(id);
        setOrder(res.data.data?.order || res.data.data);
      } catch {
        // silent
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  if (loading || !order) {
    return <div className="max-w-3xl space-y-4"><CardSkeleton /><CardSkeleton /></div>;
  }

  const patient = order.patientId as User | undefined;
  const pharmacy = order.acceptedPharmacy as Pharmacy | undefined;

  return (
    <div className="max-w-3xl">
      <Link
        href="/admin/orders"
        className="inline-flex items-center gap-1.5 h-10 -ms-2 px-2 mb-2 rounded-lg text-sm text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100 transition-colors"
      >
        <ArrowLeft className="w-4 h-4 icon-directional" />
        Orders
      </Link>
      <PageHeader
        title="Order details"
        description={<>Order <span className="figure">#{order._id.slice(-8)}</span></>}
        actions={<Badge variant={statusVariant(order.status)}>{statusLabel(order.status)}</Badge>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        {patient && typeof patient === 'object' && (
          <section className="card p-4 sm:p-5">
            <h2 className="text-xs text-neutral-500 mb-1">Patient</h2>
            <p className="text-sm text-neutral-900">{patient.name}</p>
            <a href={`mailto:${patient.email}`} className="text-sm text-neutral-600 hover:text-neutral-900 break-all">
              {patient.email}
            </a>
          </section>
        )}
        {pharmacy && typeof pharmacy === 'object' && (
          <section className="card p-4 sm:p-5">
            <h2 className="text-xs text-neutral-500 mb-1">Pharmacy</h2>
            <p className="text-sm text-neutral-900">{pharmacy.pharmacyName}</p>
          </section>
        )}
      </div>

      <section className="card p-4 sm:p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <h2 className="text-xs text-neutral-500 mb-1">Medicines</h2>
            {order.medicines.length > 0 ? (
              <ul className="space-y-1">
                {order.medicines.map((m, i) => (
                  <li key={i} className="flex justify-between gap-3 text-sm text-neutral-900">
                    <span className="min-w-0">{m.name}</span>
                    <span className="figure text-neutral-500 shrink-0">×{m.quantity}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-neutral-600">Prescription order</p>
            )}
          </div>
          <dl className="space-y-3">
            <div>
              <dt className="text-xs text-neutral-500 mb-1">Delivery</dt>
              <dd className="text-sm text-neutral-900 capitalize">{order.deliveryType}</dd>
            </div>
            <div>
              <dt className="text-xs text-neutral-500 mb-1">Created</dt>
              <dd className="text-sm text-neutral-900 tabular-nums">{formatDateTime(order.createdAt)}</dd>
            </div>
            {order.deliveredAt && (
              <div>
                <dt className="text-xs text-neutral-500 mb-1">Delivered</dt>
                <dd className="text-sm text-neutral-900 tabular-nums">{formatDateTime(order.deliveredAt)}</dd>
              </div>
            )}
          </dl>
        </div>
        {order.notes && (
          <div className="mt-4 pt-4 border-t border-neutral-100">
            <h2 className="text-xs text-neutral-500 mb-1">Patient notes</h2>
            <p className="text-sm text-neutral-800 whitespace-pre-wrap">{order.notes}</p>
          </div>
        )}
        {order.cancelReason && (
          <div className="mt-4 pt-4 border-t border-neutral-100">
            <h2 className="text-xs text-neutral-500 mb-1">Cancellation reason</h2>
            <p className="text-sm text-neutral-800">{order.cancelReason}</p>
          </div>
        )}
      </section>
    </div>
  );
}
