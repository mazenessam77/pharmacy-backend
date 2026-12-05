'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useOrderStore } from '@/store/orderStore';
import { orderService } from '@/lib/services/orderService';
import { prescriptionService } from '@/lib/services/prescriptionService';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Textarea from '@/components/ui/Textarea';
import PageHeader, { secondaryLinkClass } from '@/components/shared/PageHeader';
import { CardSkeleton } from '@/components/ui/Skeleton';
import ConfirmDeliveryForm from '@/components/delivery/ConfirmDeliveryForm';
import { statusLabel, statusVariant, formatDateTime } from '@/lib/helpers';
import { User, Prescription, OfferAvailability } from '@/types';
import toast from 'react-hot-toast';
import {
  MessageCircle,
  Send,
  ArrowRight,
  FileText,
  Plus,
  Trash2,
  ZoomIn,
  ZoomOut,
  Maximize,
} from 'lucide-react';

interface OfferMedRow {
  name: string;
  quantity: string;
  price: string;
  inStock: boolean;
}
interface AlternativeRow {
  originalName: string;
  alternativeName: string;
  alternativePrice: string;
}

const AVAILABILITY_META: Record<OfferAvailability, { label: string; cls: string }> = {
  full: { label: 'Fully available', cls: 'border-brand-600 text-brand-700 bg-brand-50' },
  partial: { label: 'Partially available', cls: 'border-amber-500 text-amber-700 bg-amber-50' },
  none: { label: 'Not available', cls: 'border-red-500 text-red-700 bg-red-50' },
};

/** Sticky prescription viewer with zoom — stays visible beside the offer form. */
function PrescriptionViewer({ prescription, error }: { prescription: Prescription | null; error: boolean }) {
  const [zoom, setZoom] = useState(1);
  const ok = prescription?.imageUrl?.startsWith('http');

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-neutral-200 ps-4 pe-2 h-12">
        <p className="text-sm font-medium text-neutral-900 flex items-center gap-2">
          <FileText className="w-4 h-4 text-neutral-500" aria-hidden /> Prescription
        </p>
        {ok && (
          <div className="flex items-center">
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() => setZoom((z) => Math.max(1, +(z - 0.5).toFixed(1)))}
              className="inline-flex items-center justify-center w-10 h-10 sm:w-8 sm:h-8 rounded-lg text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 transition-colors"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-xs text-neutral-500 w-11 text-center tabular-nums" aria-live="polite">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() => setZoom((z) => Math.min(4, +(z + 0.5).toFixed(1)))}
              className="inline-flex items-center justify-center w-10 h-10 sm:w-8 sm:h-8 rounded-lg text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 transition-colors"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Reset zoom"
              onClick={() => setZoom(1)}
              className="inline-flex items-center justify-center w-10 h-10 sm:w-8 sm:h-8 rounded-lg text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 transition-colors"
            >
              <Maximize className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
      {/* Shorter on phones so the offer form below stays within reach. */}
      <div className="bg-neutral-100 overflow-auto max-h-[50vh] lg:max-h-[70vh] overscroll-contain">
        {ok ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={prescription!.imageUrl}
            alt="Prescription"
            style={{ width: `${zoom * 100}%`, maxWidth: 'none' }}
            className="object-contain"
          />
        ) : (
          <p className="text-sm text-neutral-500 p-6">
            {error ? 'The prescription image could not be loaded' : 'Loading prescription…'}
          </p>
        )}
      </div>
    </div>
  );
}

export default function PharmacyOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { currentOrder, fetchOrder, updateStatus, isLoading } = useOrderStore();
  const [prescription, setPrescription] = useState<Prescription | null>(null);
  const [prescriptionError, setPrescriptionError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [meds, setMeds] = useState<OfferMedRow[]>([]);
  const [alternatives, setAlternatives] = useState<AlternativeRow[]>([]);
  const [deliveryFee, setDeliveryFee] = useState('0');
  const [estimatedTime, setEstimatedTime] = useState('30 mins');
  const [notes, setNotes] = useState('');
  // null = follow the stock toggles; a value = pharmacist's explicit choice.
  const [availabilityOverride, setAvailabilityOverride] = useState<OfferAvailability | null>(null);

  // Rows coming from the patient's typed list are fixed; rows the pharmacist
  // adds after reading the prescription are editable.
  const requestedCount = currentOrder?.medicines.length ?? 0;

  useEffect(() => {
    if (id) fetchOrder(id);
  }, [id, fetchOrder]);

  useEffect(() => {
    if (currentOrder) {
      setMeds(
        currentOrder.medicines.map((m) => ({
          name: m.name,
          quantity: String(m.quantity || 1),
          price: '',
          inStock: true,
        }))
      );
    }
  }, [currentOrder]);

  // The prescription image is served through the API with per-pharmacy
  // authorization; the returned imageUrl is a short-lived signed URL.
  useEffect(() => {
    const rxId =
      typeof currentOrder?.prescriptionId === 'string'
        ? currentOrder.prescriptionId
        : currentOrder?.prescriptionId?._id;
    if (!rxId) {
      setPrescription(null);
      return;
    }
    let cancelled = false;
    setPrescriptionError(false);
    prescriptionService
      .getById(rxId)
      .then((res) => {
        if (!cancelled) setPrescription(res.data.data);
      })
      .catch(() => {
        if (!cancelled) setPrescriptionError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [currentOrder]);

  const setMed = (i: number, patch: Partial<OfferMedRow>) =>
    setMeds((prev) => prev.map((m, k) => (k === i ? { ...m, ...patch } : m)));

  const derivedAvailability: OfferAvailability = useMemo(() => {
    const filled = meds.filter((m) => m.name.trim());
    if (filled.length === 0) return 'none';
    const inStock = filled.filter((m) => m.inStock).length;
    return inStock === filled.length ? 'full' : inStock === 0 ? 'none' : 'partial';
  }, [meds]);
  const availability = availabilityOverride ?? derivedAvailability;

  const medsSubtotal = useMemo(
    () =>
      meds
        .filter((m) => m.name.trim() && m.inStock)
        .reduce((sum, m) => sum + (parseFloat(m.price) || 0) * (parseInt(m.quantity) || 1), 0),
    [meds]
  );
  const grandTotal = medsSubtotal + (parseFloat(deliveryFee) || 0);

  const handleSubmitOffer = async () => {
    const availableMeds = meds
      .filter((m) => m.name.trim())
      .map((m) => ({
        name: m.name.trim(),
        quantity: parseInt(m.quantity) || 1,
        price: parseFloat(m.price) || 0,
        inStock: m.inStock,
      }));

    if (availableMeds.length === 0) {
      toast.error('Add at least one medicine from the prescription');
      return;
    }

    setSubmitting(true);
    try {
      await orderService.submitOffer(id, {
        availableMeds,
        alternatives: alternatives
          .filter((a) => a.originalName.trim() && a.alternativeName.trim())
          .map((a) => ({
            originalName: a.originalName.trim(),
            alternativeName: a.alternativeName.trim(),
            alternativePrice: parseFloat(a.alternativePrice) || 0,
          })),
        totalPrice: medsSubtotal,
        deliveryFee: parseFloat(deliveryFee) || 0,
        estimatedTime,
        notes: notes.trim() || undefined,
        availability,
      });
      toast.success('Offer submitted');
      fetchOrder(id);
    } catch (err: any) {
      toast.error(err.response?.data?.error?.message || 'Failed to submit offer');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusUpdate = async (status: string) => {
    try {
      await updateStatus(id, status);
      toast.success(`Status updated to ${statusLabel(status as any)}`);
    } catch (err: any) {
      toast.error(err.response?.data?.error?.message || 'Update failed');
    }
  };

  if (isLoading || !currentOrder) {
    return <div className="max-w-5xl space-y-4"><CardSkeleton /><CardSkeleton /></div>;
  }

  const patient = currentOrder.patientId as User | undefined;
  const canOffer = ['pending', 'offered'].includes(currentOrder.status);
  const hasRx = currentOrder.prescriptionId != null;
  const nextStatus: Record<string, string> = {
    confirmed: 'preparing',
    preparing: 'out_for_delivery',
    // out_for_delivery -> delivered needs the patient's code (ConfirmDeliveryForm)
  };

  return (
    <div className="max-w-6xl">
      <PageHeader
        title="Order details"
        description={<>Order <span className="figure">#{currentOrder._id.slice(-8)}</span></>}
        actions={<Badge variant={statusVariant(currentOrder.status)}>{statusLabel(currentOrder.status)}</Badge>}
      />

      {/* Split screen on large screens: prescription (sticky) beside order + offer */}
      <div className={`grid gap-5 lg:gap-6 items-start ${hasRx ? 'lg:grid-cols-2' : ''}`}>
        {hasRx && (
          <div className="lg:sticky lg:top-20 min-w-0">
            <PrescriptionViewer prescription={prescription} error={prescriptionError} />
          </div>
        )}

        <div className="space-y-5 min-w-0">
          {/* Patient + order summary */}
          <section className="card p-4 sm:p-5">
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
              <div>
                <dt className="text-xs text-neutral-500 mb-1.5">Patient</dt>
                <dd className="text-sm text-neutral-900">{typeof patient === 'object' ? patient.name : '—'}</dd>
                {typeof patient === 'object' && patient.phone && (
                  <dd>
                    <a href={`tel:${patient.phone}`} className="text-sm text-neutral-600 hover:text-neutral-900 underline-offset-2 hover:underline tabular-nums" dir="ltr">
                      {patient.phone}
                    </a>
                  </dd>
                )}
              </div>
              <div>
                <dt className="text-xs text-neutral-500 mb-1.5">Delivery</dt>
                <dd className="text-sm text-neutral-900 capitalize">{currentOrder.deliveryType}</dd>
                <dd className="text-sm text-neutral-600 tabular-nums">{formatDateTime(currentOrder.createdAt)}</dd>
              </div>
            </dl>
            <div className="mt-4 pt-4 border-t border-neutral-100">
              <p className="text-xs text-neutral-500 mb-1.5">Requested</p>
              {currentOrder.medicines.length > 0 ? (
                <ul className="space-y-1">
                  {currentOrder.medicines.map((m, i) => (
                    <li key={i} className="flex justify-between gap-3 text-sm text-neutral-900">
                      <span className="min-w-0">{m.name}</span>
                      <span className="figure text-neutral-500 shrink-0">×{m.quantity}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-neutral-600">Prescription only. Read the image and compose the offer</p>
              )}
              {currentOrder.notes && (
                <p className="text-sm text-neutral-600 mt-3 ps-3 border-s-2 border-neutral-200">{currentOrder.notes}</p>
              )}
            </div>
          </section>

          {/* Inline offer form; on large screens the prescription stays visible beside it */}
          {canOffer && (
            <section className="card p-4 sm:p-5" aria-labelledby="offer-title">
              <h2 id="offer-title" className="section-title mb-4">Your offer</h2>

              {/* Column labels once on wide screens; each row labels itself on phones */}
              <div className="hidden sm:flex items-end gap-2 mb-1.5 text-xs text-neutral-500" aria-hidden>
                <span className="flex-1">Medicine</span>
                <span className="w-20">Qty</span>
                <span className="w-28">Unit price</span>
                <span className="w-20">In stock</span>
                <span className="w-10" />
              </div>

              <ul className="space-y-3 sm:space-y-2">
                {meds.map((med, i) => (
                  <li key={i} className="flex flex-wrap sm:flex-nowrap items-center gap-2 pb-3 sm:pb-0 border-b sm:border-0 border-neutral-100 last:border-0">
                    <div className="basis-full sm:basis-auto sm:flex-1 min-w-0">
                      {i < requestedCount ? (
                        <p className="text-sm text-neutral-900 sm:truncate py-1 sm:py-0">{med.name}</p>
                      ) : (
                        <Input
                          aria-label="Medicine name"
                          placeholder="Medicine from prescription"
                          value={med.name}
                          onChange={(e) => setMed(i, { name: e.target.value })}
                        />
                      )}
                    </div>
                    <label className="w-20 shrink-0">
                      <span className="sm:hidden block text-xs text-neutral-500 mb-1.5">Qty</span>
                      <Input
                        aria-label="Quantity"
                        type="number"
                        inputMode="numeric"
                        min="1"
                        value={med.quantity}
                        onChange={(e) => setMed(i, { quantity: e.target.value })}
                      />
                    </label>
                    <label className="flex-1 sm:flex-none sm:w-28 min-w-0">
                      <span className="sm:hidden block text-xs text-neutral-500 mb-1.5">Unit price</span>
                      <Input
                        aria-label="Unit price"
                        type="number"
                        inputMode="decimal"
                        step="0.01"
                        value={med.price}
                        onChange={(e) => setMed(i, { price: e.target.value })}
                      />
                    </label>
                    <label className="w-20 shrink-0 self-end sm:self-auto flex items-center gap-2 h-10 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={med.inStock}
                        onChange={(e) => setMed(i, { inStock: e.target.checked })}
                        className="w-4 h-4 accent-brand-600"
                      />
                      <span className="text-sm text-neutral-700 sm:sr-only">In stock</span>
                    </label>
                    {/* Reserve the delete column on wide screens only; on phones it would squeeze the price field */}
                    <div className={`w-10 shrink-0 self-end sm:self-auto ${i >= requestedCount ? '' : 'hidden sm:block'}`}>
                      {i >= requestedCount && (
                        <button
                          type="button"
                          onClick={() => setMeds((prev) => prev.filter((_, k) => k !== i))}
                          className="inline-flex items-center justify-center w-10 h-10 shrink-0 rounded-lg text-neutral-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                          aria-label="Remove medicine"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
              <Button
                variant="ghost"
                size="sm"
                className="mt-2 -ms-3"
                onClick={() => setMeds((p) => [...p, { name: '', quantity: '1', price: '', inStock: true }])}
              >
                <Plus className="w-4 h-4" /> Add medicine
              </Button>

              {/* Alternatives for unavailable items */}
              <div className="mt-5 pt-4 border-t border-neutral-100">
                <h3 className="text-sm font-medium text-neutral-900">Alternatives</h3>
                <p className="text-sm text-neutral-600 mt-0.5 mb-3">For items you do not have in stock</p>
                <ul className="space-y-3 sm:space-y-2">
                  {alternatives.map((alt, i) => (
                    <li key={i} className="flex flex-wrap sm:flex-nowrap items-center gap-2 pb-3 sm:pb-0 border-b sm:border-0 border-neutral-100 last:border-0">
                      <div className="basis-full sm:basis-auto sm:flex-1 min-w-0">
                        <Input
                          aria-label="Unavailable medicine"
                          placeholder="Unavailable medicine"
                          value={alt.originalName}
                          onChange={(e) =>
                            setAlternatives((p) => p.map((a, k) => (k === i ? { ...a, originalName: e.target.value } : a)))
                          }
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <Input
                          aria-label="Suggested alternative"
                          placeholder="Suggested alternative"
                          value={alt.alternativeName}
                          onChange={(e) =>
                            setAlternatives((p) => p.map((a, k) => (k === i ? { ...a, alternativeName: e.target.value } : a)))
                          }
                        />
                      </div>
                      <div className="w-24 sm:w-28 shrink-0">
                        <Input
                          aria-label="Alternative price"
                          placeholder="Price"
                          type="number"
                          inputMode="decimal"
                          step="0.01"
                          value={alt.alternativePrice}
                          onChange={(e) =>
                            setAlternatives((p) => p.map((a, k) => (k === i ? { ...a, alternativePrice: e.target.value } : a)))
                          }
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setAlternatives((p) => p.filter((_, k) => k !== i))}
                        className="inline-flex items-center justify-center w-10 h-10 shrink-0 rounded-lg text-neutral-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                        aria-label="Remove alternative"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-2 -ms-3"
                  onClick={() =>
                    setAlternatives((p) => [...p, { originalName: '', alternativeName: '', alternativePrice: '' }])
                  }
                >
                  <Plus className="w-4 h-4" /> Add alternative
                </Button>
              </div>

              {/* Availability */}
              <div className="mt-5 pt-4 border-t border-neutral-100">
                <p className="text-sm font-medium text-neutral-900 mb-2" id="availability-label">Availability</p>
                <div className="flex gap-2 flex-wrap" role="group" aria-labelledby="availability-label">
                  {(Object.keys(AVAILABILITY_META) as OfferAvailability[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={availability === key}
                      onClick={() => setAvailabilityOverride(key === derivedAvailability ? null : key)}
                      className={`h-9 px-3 rounded-lg border text-sm transition-colors ${
                        availability === key
                          ? AVAILABILITY_META[key].cls
                          : 'border-neutral-200 bg-white text-neutral-600 hover:border-neutral-300 hover:text-neutral-900'
                      }`}
                    >
                      {AVAILABILITY_META[key].label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Fee / ETA / notes */}
              <div className="grid grid-cols-2 gap-3 mt-5">
                <Input
                  label="Delivery fee (EGP)"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  value={deliveryFee}
                  onChange={(e) => setDeliveryFee(e.target.value)}
                />
                <Input
                  label="Estimated time"
                  value={estimatedTime}
                  onChange={(e) => setEstimatedTime(e.target.value)}
                  placeholder="e.g. 30 mins"
                />
              </div>
              <div className="mt-3">
                <Textarea
                  id="pharmacist-notes"
                  label="Pharmacist notes (optional)"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value.slice(0, 500))}
                  rows={2}
                  placeholder="e.g. Alternative has the same active ingredient"
                />
              </div>

              {/* Totals + submit */}
              <div className="mt-5 pt-4 border-t border-neutral-100 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                <dl className="text-sm space-y-1">
                  <div className="flex justify-between sm:justify-start gap-3">
                    <dt className="text-neutral-600">Medicines</dt>
                    <dd className="figure text-neutral-900">{medsSubtotal.toFixed(2)} EGP</dd>
                  </div>
                  <div className="flex justify-between sm:justify-start gap-3">
                    <dt className="text-neutral-600">Total with delivery</dt>
                    <dd className="figure text-neutral-900 font-medium">{grandTotal.toFixed(2)} EGP</dd>
                  </div>
                </dl>
                <Button onClick={handleSubmitOffer} isLoading={submitting} className="w-full sm:w-auto">
                  <Send className="w-4 h-4" />
                  Send offer
                </Button>
              </div>
            </section>
          )}

          {currentOrder.status === 'out_for_delivery' && (
            <ConfirmDeliveryForm orderId={currentOrder._id} onConfirmed={() => fetchOrder(id)} />
          )}

          {/* Post-offer lifecycle actions */}
          {(nextStatus[currentOrder.status] || currentOrder.acceptedPharmacy) && (
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
              {nextStatus[currentOrder.status] && (
                <Button className="w-full sm:w-auto" onClick={() => handleStatusUpdate(nextStatus[currentOrder.status])}>
                  <ArrowRight className="w-4 h-4 icon-directional" />
                  Mark as {statusLabel(nextStatus[currentOrder.status] as any).toLowerCase()}
                </Button>
              )}
              {currentOrder.acceptedPharmacy && (
                <Link href={`/pharmacy/chat/${currentOrder._id}`} className={`${secondaryLinkClass} w-full sm:w-auto`}>
                  <MessageCircle className="w-4 h-4" />
                  Chat with patient
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
