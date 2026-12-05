'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { FileText, Upload, Loader2, ArrowRight, Pill } from 'lucide-react';
import Badge from '@/components/ui/Badge';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { usePrescriptionStore } from '@/store/prescriptionStore';
import { prescriptionService } from '@/lib/services/prescriptionService';
import { metaFor } from '@/lib/prescriptionStatus';
import { formatDateTime } from '@/lib/helpers';
import { Prescription } from '@/types';
import PageHeader from '@/components/shared/PageHeader';

export default function PrescriptionsPage() {
  const { items, loading, loaded, fetchList } = usePrescriptionStore();
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const onPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Use a JPG, PNG, or WebP image');
      return;
    }
    setUploading(true);
    try {
      await prescriptionService.upload(file);
      toast.success('Prescription uploaded');
      await fetchList();
    } catch (err: any) {
      toast.error(err?.response?.data?.error?.message || 'Upload failed');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Prescriptions"
        description="Upload a prescription and attach it to an order. Pharmacies read the image and reply with availability and prices."
      />

      {/* Uploader */}
      <label className="flex items-center justify-between gap-4 rounded-xl border border-neutral-200 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)] p-5 mb-6 cursor-pointer hover:border-brand-300 transition-colors">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-neutral-100 text-neutral-600 flex items-center justify-center shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          </div>
          <div>
            <p className="text-sm font-medium">{uploading ? 'Uploading…' : 'Upload a prescription'}</p>
            <p className="text-xs text-neutral-500">JPG, PNG or WebP — shared only with pharmacies you order from</p>
          </div>
        </div>
        <span className="text-xs font-medium text-brand-600">Choose file</span>
        <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={onPick} disabled={uploading} />
      </label>

      {loading && !loaded ? (
        <div className="space-y-4">{[1, 2, 3].map((i) => <CardSkeleton key={i} />)}</div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-neutral-100 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)] py-16 text-center">
          <div className="w-16 h-16 rounded-xl flex items-center justify-center mx-auto mb-4 bg-neutral-100">
            <FileText className="w-7 h-7 text-neutral-600" />
          </div>
          <p className="text-sm text-neutral-500">No prescriptions yet — upload one above to get started.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((p) => <PrescriptionRow key={p._id} p={p} />)}
        </div>
      )}
    </div>
  );
}

function PrescriptionRow({ p }: { p: Prescription }) {
  const meta = metaFor(p.status);
  const medCount = p.extractedMeds?.length ?? 0;

  return (
    <Link
      href={`/patient/prescriptions/${p._id}`}
      className="block rounded-xl border border-neutral-100 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-colors p-5"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-neutral-100 flex items-center justify-center shrink-0">
            <FileText className="w-4 h-4 text-neutral-600" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-neutral-900">Prescription <span className="figure">#{p._id.slice(-6)}</span></p>
            <p className="text-xs text-neutral-500">{formatDateTime(p.createdAt)}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <Badge variant={meta.variant}>{meta.label}</Badge>
          <ArrowRight className="w-4 h-4 text-neutral-300" />
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between text-xs text-neutral-500">
        <span>{meta.hint}</span>
        {p.status === 'PROCESSED' && <span className="inline-flex items-center gap-1 font-medium text-neutral-700"><Pill className="w-3 h-3" />{medCount} medicine{medCount === 1 ? '' : 's'}</span>}
      </div>
    </Link>
  );
}
