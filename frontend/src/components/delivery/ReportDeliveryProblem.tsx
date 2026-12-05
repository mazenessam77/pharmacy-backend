'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '@/components/ui/Button';
import Select from '@/components/ui/Select';
import Textarea from '@/components/ui/Textarea';
import Badge from '@/components/ui/Badge';
import { orderService } from '@/lib/services/orderService';
import { formatDateTime } from '@/lib/helpers';
import { DeliveryDispute, DisputeReason } from '@/types';

const REASONS: { value: DisputeReason; label: string }[] = [
  { value: 'not_received', label: 'I did not receive my order' },
  { value: 'incomplete', label: 'Some items are missing' },
  { value: 'wrong_items', label: 'I received the wrong items' },
  { value: 'other', label: 'Something else' },
];
const reasonLabel = (r: DisputeReason) => REASONS.find((x) => x.value === r)?.label ?? r;
const STATUS: Record<DeliveryDispute['status'], { label: string; variant: 'warning' | 'success' | 'default' }> = {
  open: { label: 'Under review', variant: 'warning' },
  resolved: { label: 'Resolved', variant: 'success' },
  rejected: { label: 'Closed', variant: 'default' },
};

/** Patient reports a delivery problem; past reports and their outcome stay visible. */
export default function ReportDeliveryProblem({ orderId }: { orderId: string }) {
  const [disputes, setDisputes] = useState<DeliveryDispute[]>([]);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<DisputeReason>('not_received');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await orderService.getDisputes(orderId);
      setDisputes(res.data.data);
    } catch {
      /* the section still works without history */
    }
  }, [orderId]);

  useEffect(() => { load(); }, [load]);

  const hasOpen = disputes.some((d) => d.status === 'open');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await orderService.createDispute(orderId, { reason, description: description.trim() || undefined });
      toast.success('Thanks. We will look into it and get back to you');
      setOpen(false);
      setDescription('');
      load();
    } catch (err: any) {
      toast.error(err.response?.data?.error?.message || 'Could not send your report');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="card p-5 mb-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <AlertTriangle className="w-4 h-4 text-neutral-500" strokeWidth={1.5} />
            <h2 className="section-title">Problem with the delivery?</h2>
          </div>
          <p className="text-sm text-neutral-600">Tell us if the order did not arrive or something is wrong with it.</p>
        </div>
        {!open && !hasOpen && (
          <Button variant="outline" size="sm" onClick={() => setOpen(true)}>Report a problem</Button>
        )}
      </div>

      {open && (
        <form onSubmit={submit} className="mt-4 space-y-3">
          <Select label="What happened" value={reason} onChange={(e) => setReason(e.target.value as DisputeReason)} options={REASONS} />
          <Textarea
            label="Details (optional)"
            rows={3}
            maxLength={1000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div className="flex gap-2">
            <Button type="submit" isLoading={submitting}>Send report</Button>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
          </div>
        </form>
      )}

      {disputes.length > 0 && (
        <ul className="mt-4 divide-y divide-neutral-100 border-t border-neutral-100">
          {disputes.map((d) => (
            <li key={d._id} className="py-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-neutral-900">{reasonLabel(d.reason)}</p>
                <Badge variant={STATUS[d.status].variant}>{STATUS[d.status].label}</Badge>
              </div>
              <p className="text-xs text-neutral-500 mt-0.5">Reported {formatDateTime(d.createdAt)}</p>
              {d.resolutionNote && <p className="text-sm text-neutral-600 mt-1">{d.resolutionNote}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
