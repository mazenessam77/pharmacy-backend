'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Plus,
  Lightbulb,
  Clock,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Pill,
} from 'lucide-react';
import Badge from '@/components/ui/Badge';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { sideEffectService } from '@/lib/services/sideEffectService';
import { formatDate } from '@/lib/helpers';
import PageHeader, { primaryLinkClass } from '@/components/shared/PageHeader';

interface Report {
  _id: string;
  medicineName: string;
  sideEffects: string[];
  severity: 'mild' | 'moderate' | 'severe';
  status: 'pending_ai' | 'pending_review' | 'approved' | 'rejected';
  aiRecommendation?: {
    alternatives: { name: string }[];
    summary: string;
  };
  createdAt: string;
}

const statusBadge: Record<Report['status'], { label: string; variant: 'warning' | 'info' | 'success' | 'danger' }> = {
  pending_ai: { label: 'Generating AI', variant: 'info' },
  pending_review: { label: 'Awaiting Review', variant: 'warning' },
  approved: { label: 'Approved', variant: 'success' },
  rejected: { label: 'Rejected', variant: 'danger' },
};

export default function PatientSideEffectsPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await sideEffectService.getMine({ page: 1, limit: 20 });
      setReports(res.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="max-w-4xl">
      <PageHeader
        title="Side effect reports"
        description="Report a medicine that disagreed with you. A pharmacist reviews the suggested alternatives before you see them."
        actions={
          <Link href="/patient/side-effects/new" className={primaryLinkClass}>
            <Plus className="w-4 h-4" />
            Report a side effect
          </Link>
        }
      />

      <div className="bg-white rounded-xl border border-neutral-100 shadow-[0_1px_2px_rgba(0,0,0,0.04)] p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-medium text-neutral-900">My Reports</h2>
        </div>

        {loading ? (
          <div className="space-y-3">{[1, 2, 3].map((i) => <CardSkeleton key={i} />)}</div>
        ) : reports.length === 0 ? (
          <div className="py-14 text-center">
            <div className="w-16 h-16 rounded-xl flex items-center justify-center mx-auto mb-4 bg-neutral-100">
              <AlertTriangle className="w-7 h-7 text-neutral-600" />
            </div>
            <p className="text-sm font-medium text-neutral-500 mb-4">
              No side effect reports yet.
            </p>
            <Link
              href="/patient/side-effects/new"
              className="inline-flex items-center gap-2 bg-neutral-800 text-white text-xs font-medium px-5 py-2.5 rounded-full active:scale-[0.98] transition-colors duration-200"
            >
              <Plus className="w-3.5 h-3.5" />
              Submit Your First Report
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {reports.map((r) => {
              const sb = statusBadge[r.status];
              const StatusIcon =
                r.status === 'approved'
                  ? CheckCircle2
                  : r.status === 'rejected'
                  ? XCircle
                  : Clock;
              return (
                <Link
                  key={r._id}
                  href={`/patient/side-effects/${r._id}`}
                  className="flex items-start gap-4 p-4 rounded-xl hover:bg-neutral-50 active:scale-[0.99] transition-colors duration-200 group border border-transparent hover:border-neutral-100 hover:shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
                >
                  <div className="w-11 h-11 rounded-xl bg-neutral-100 flex items-center justify-center shrink-0">
                    <Pill className="w-5 h-5 text-neutral-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-neutral-800 truncate group-hover:text-red-600 transition-colors">
                      {r.medicineName}
                    </p>
                    <p className="text-xs text-neutral-500 mt-1 line-clamp-1">
                      Side effects: {r.sideEffects.join(', ')}
                    </p>
                    <p className="text-xs text-neutral-500 mt-1.5 font-medium">
                      {formatDate(r.createdAt)}
                    </p>
                    {r.aiRecommendation && r.aiRecommendation.alternatives.length > 0 && (
                      <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-neutral-900">
                        <Lightbulb className="w-3 h-3" />
                        {r.aiRecommendation.alternatives.length} alternative{r.aiRecommendation.alternatives.length > 1 ? 's' : ''} suggested
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <Badge variant={sb.variant}>
                      <StatusIcon className="w-3 h-3 me-1 inline" />
                      {sb.label}
                    </Badge>
                    <ArrowRight className="w-3.5 h-3.5 text-neutral-300 group-hover:text-neutral-500 transition-colors" />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
