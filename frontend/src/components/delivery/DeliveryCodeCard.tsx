'use client';

import { useEffect, useState } from 'react';
import { KeyRound } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '@/components/ui/Button';
import { orderService } from '@/lib/services/orderService';
import { getSocket } from '@/lib/socket';

/**
 * Patient side of proof of delivery. The server stores only a hash of the
 * code, so the patient sees it either live (pushed when the order goes out)
 * or by requesting a fresh one. It is kept in memory only, never saved.
 */
export default function DeliveryCodeCard({ orderId }: { orderId: string }) {
  const [code, setCode] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const onCode = (data: { orderId: string; code: string; expiresAt: string }) => {
      if (active && data.orderId === orderId) {
        setCode(data.code);
        setExpiresAt(data.expiresAt);
      }
    };
    getSocket().then((s) => s.on('order:delivery-code', onCode)).catch(() => {});
    return () => {
      active = false;
      getSocket().then((s) => s.off('order:delivery-code', onCode)).catch(() => {});
    };
  }, [orderId]);

  const requestCode = async () => {
    setLoading(true);
    try {
      const res = await orderService.requestDeliveryCode(orderId);
      setCode(res.data.data.code);
      setExpiresAt(res.data.data.expiresAt);
    } catch (err: any) {
      toast.error(err.response?.data?.error?.message || 'Could not get a delivery code');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="card p-5 mb-6" aria-live="polite">
      <div className="flex items-center gap-2 mb-1">
        <KeyRound className="w-4 h-4 text-neutral-500" strokeWidth={1.5} />
        <h2 className="section-title">Delivery code</h2>
      </div>
      <p className="text-sm text-neutral-600">
        Give this code to the courier only when you have your medicines in hand. It confirms the delivery.
      </p>

      {code ? (
        <div className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-2">
          <p className="figure text-3xl font-medium tracking-[0.3em] text-neutral-900" dir="ltr">{code}</p>
          {expiresAt && (
            <p className="text-xs text-neutral-500">
              Valid until <span className="figure">{new Date(expiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </p>
          )}
        </div>
      ) : null}

      <div className="mt-4">
        <Button variant="outline" size="sm" onClick={requestCode} isLoading={loading}>
          {code ? 'Get a new code' : 'Show my delivery code'}
        </Button>
        {code && (
          <p className="mt-2 text-xs text-neutral-500">A new code replaces this one.</p>
        )}
      </div>
    </section>
  );
}
