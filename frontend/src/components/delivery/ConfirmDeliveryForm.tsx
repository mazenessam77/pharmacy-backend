'use client';

import { FormEvent, useState } from 'react';
import { KeyRound } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '@/components/ui/Button';
import { orderService } from '@/lib/services/orderService';

/**
 * Pharmacy side of proof of delivery: the courier asks the patient for the
 * 6-digit code at the door, and the order is marked delivered only if the
 * server accepts it.
 */
export default function ConfirmDeliveryForm({ orderId, onConfirmed }: { orderId: string; onConfirmed: () => void }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setError('Enter the 6-digit code from the patient');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await orderService.confirmDelivery(orderId, code);
      toast.success('Delivery confirmed');
      setCode('');
      onConfirmed();
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Could not confirm the delivery');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="card p-5 w-full">
      <div className="flex items-center gap-2 mb-1">
        <KeyRound className="w-4 h-4 text-neutral-500" strokeWidth={1.5} />
        <h3 className="section-title">Confirm delivery</h3>
      </div>
      <p className="text-sm text-neutral-600 mb-4">
        Ask the patient for their delivery code when you hand over the order.
      </p>
      <div className="flex flex-col sm:flex-row gap-3">
        <label htmlFor={`pod-${orderId}`} className="sr-only">Delivery code</label>
        <input
          id={`pod-${orderId}`}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
          placeholder="000000"
          dir="ltr"
          aria-invalid={!!error}
          aria-describedby={error ? `pod-${orderId}-error` : undefined}
          className="figure h-10 w-full sm:w-40 rounded-lg border border-neutral-300 px-3 text-lg tracking-[0.3em] text-center text-neutral-900 focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-600"
        />
        <Button type="submit" isLoading={submitting}>Confirm delivery</Button>
      </div>
      {error && (
        <p id={`pod-${orderId}-error`} className="mt-2 text-sm text-red-700" role="alert">{error}</p>
      )}
    </form>
  );
}
