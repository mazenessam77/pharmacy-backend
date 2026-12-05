'use client';

import { useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useOrderStore } from '@/store/orderStore';
import ChatHeader from '@/components/shared/ChatHeader';
import ChatWindow from '@/components/shared/ChatWindow';
import { CardSkeleton } from '@/components/ui/Skeleton';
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
      <ChatHeader backHref="/patient/chat" title={pharmacy?.pharmacyName || 'Pharmacy'} orderId={currentOrder._id} />
      <ChatWindow orderId={orderId} recipientId={pharmacyUserId} />
    </div>
  );
}
