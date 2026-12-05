'use client';

import { useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useOrderStore } from '@/store/orderStore';
import ChatWindow from '@/components/shared/ChatWindow';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { ArrowLeft } from 'lucide-react';
import { Pharmacy, User } from '@/types';

export default function PatientChatPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const { currentOrder, fetchOrder, isLoading } = useOrderStore();

  useEffect(() => {
    if (orderId) fetchOrder(orderId);
  }, [orderId, fetchOrder]);

  if (isLoading || !currentOrder) {
    return <div className="max-w-3xl"><CardSkeleton /></div>;
  }

  const pharmacy = currentOrder.acceptedPharmacy as Pharmacy | undefined;
  const pharmacyUserId = typeof pharmacy?.userId === 'object'
    ? (pharmacy.userId as User)._id
    : pharmacy?.userId;

  if (!pharmacyUserId) {
    return (
      <div className="max-w-3xl text-center py-16">
        <p className="text-xs text-neutral-500">No pharmacy assigned to this order yet</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      <Link
        href="/patient/chat"
        className="inline-flex items-center gap-1 text-xs text-neutral-500 hover:text-neutral-900 transition-colors mb-4"
      >
        <ArrowLeft className="w-3 h-3" /> Back
      </Link>
      <div className="mb-6">
        <p className="text-xs text-neutral-500 mb-1">
          Order <span className="figure">#{currentOrder._id.slice(-8)}</span>
        </p>
        <h1 className="page-title">
          {pharmacy?.pharmacyName || 'Pharmacy'}
        </h1>
      </div>
      <ChatWindow orderId={orderId} recipientId={pharmacyUserId} />
    </div>
  );
}
