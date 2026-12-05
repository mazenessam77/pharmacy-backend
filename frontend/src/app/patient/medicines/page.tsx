'use client';

import { useEffect, useState } from 'react';
import { Search, Pill, ShieldCheck, Heart } from 'lucide-react';
import Link from 'next/link';
import Badge from '@/components/ui/Badge';
import { CardSkeleton } from '@/components/ui/Skeleton';
import MedicineIcon from '@/components/shared/MedicineIcon';
import SaveMedicationButton from '@/components/shared/SaveMedicationButton';
import { medicineService } from '@/lib/services/medicineService';
import { useSavedMedicationStore } from '@/store/savedMedicationStore';
import { Medicine } from '@/types';
import PageHeader, { secondaryLinkClass } from '@/components/shared/PageHeader';

export default function PatientMedicinesPage() {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const fetchSaved = useSavedMedicationStore((s) => s.fetch);

  // Load the patient's saved list once so hearts render in the right state.
  useEffect(() => {
    fetchSaved();
  }, [fetchSaved]);

  // Debounced catalog search.
  useEffect(() => {
    let active = true;
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const res = await medicineService.getAll({ search: search.trim() || undefined, limit: 30 });
        const list: Medicine[] = res.data.data?.medicines || res.data.data || [];
        if (active) setMedicines(list.filter((m) => m.isActive !== false));
      } finally {
        if (active) setLoading(false);
      }
    }, 350);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [search]);

  return (
    <div className="max-w-5xl">
      <PageHeader
        title="Medicines"
        description="Save the medicines you take often, then reorder them from Saved"
        actions={
          <Link href="/patient/saved" className={secondaryLinkClass}>
            <Heart className="w-4 h-4" />
            Saved
          </Link>
        }
      />

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute start-4 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or generic name…"
          className="w-full ps-11 pe-4 py-3.5 rounded-xl bg-white border border-neutral-200 text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-brand-400 focus:border-brand-300 transition-colors shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
        />
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => <CardSkeleton key={i} />)}
        </div>
      ) : medicines.length === 0 ? (
        <div className="bg-white border border-neutral-100 rounded-xl shadow-[0_1px_2px_rgba(0,0,0,0.04)] py-16 text-center">
          <div className="w-16 h-16 rounded-xl flex items-center justify-center mx-auto mb-4 bg-neutral-100">
            <Pill className="w-7 h-7 text-neutral-600" />
          </div>
          <p className="text-sm font-medium text-neutral-500">
            {search ? `No medicines match "${search}".` : 'No medicines available yet.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {medicines.map((m) => (
            <div
              key={m._id}
              className="bg-white border border-neutral-100 rounded-xl shadow-[0_1px_2px_rgba(0,0,0,0.04)] p-5 flex flex-col gap-3 transition-colors duration-200"
            >
              <div className="flex items-start justify-between gap-3">
                <MedicineIcon name={m.name} size="lg" />
                <SaveMedicationButton medicine={m} />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-neutral-800 truncate">{m.name}</p>
                {m.genericName && (
                  <p className="text-xs text-neutral-500 truncate mt-0.5">{m.genericName}</p>
                )}
              </div>
              {m.description && (
                <p className="text-xs text-neutral-500 line-clamp-2 leading-relaxed">
                  {m.description}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2 mt-auto pt-1">
                {m.category && (
                  <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-brand-50 text-brand-600">
                    {m.category}
                  </span>
                )}
                {m.requiresPrescription ? (
                  <Badge variant="warning">
                    <ShieldCheck className="w-3 h-3 me-1 inline" />
                    Rx required
                  </Badge>
                ) : (
                  <Badge variant="success">OTC</Badge>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
