'use client';

import { useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useOrderStore } from '@/store/orderStore';
import { useAuthStore } from '@/store/authStore';
import ChatHeader from '@/components/shared/ChatHeader';
import ChatWindow from '@/components/shared/ChatWindow';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { User } from '@/types';

export default function PharmacyChatPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const { currentOrder, fetchOrder, isLoading } = useOrderStore();

  useEffect(() => {
    if (orderId) fetchOrder(orderId);
  }, [orderId, fetchOrder]);

  if (isLoading || !currentOrder) {
    return <div className="max-w-3xl"><CardSkeleton /></div>;
  }

  const patient = currentOrder.patientId as User | undefined;
  const patientId = typeof patient === 'object' ? patient._id : currentOrder.patientId as string;

  return (
    <div className="max-w-3xl">
      <ChatHeader backHref="/pharmacy/chat" title={typeof patient === 'object' ? patient.name : 'Patient'} orderId={currentOrder._id} />
      <ChatWindow orderId={orderId} recipientId={patientId} />
    </div>
  );
}
