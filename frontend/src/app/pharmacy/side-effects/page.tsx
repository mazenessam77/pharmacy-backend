'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Clock,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Pill,
  Lightbulb,
  User,
} from 'lucide-react';
import Badge from '@/components/ui/Badge';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { sideEffectService } from '@/lib/services/sideEffectService';
import { formatDate } from '@/lib/helpers';

interface Report {
  _id: string;
  patientId: { _id: string; name: string; email: string } | string;
  medicineName: string;
  sideEffects: string[];
  severity: 'mild' | 'moderate' | 'severe';
  status: 'pending_ai' | 'pending_review' | 'approved' | 'rejected';
  aiRecommendation?: { alternatives: any[]; summary: string };
  createdAt: string;
}

const STATUSES: { key: string; label: string }[] = [
  { key: 'pending_review', label: 'Awaiting Review' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'all', label: 'All' },
];

const severityColor: Record<Report['severity'], string> = {
  mild: 'bg-neutral-100 text-neutral-900  ',
  moderate: 'bg-neutral-100 text-neutral-900  ',
  severe: 'bg-neutral-100 text-neutral-900  ',
};

export default function PharmacySideEffectsListPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeStatus, setActiveStatus] = useState('pending_review');

  const load = async () => {
    setLoading(true);
    try {
      const res = await sideEffectService.getPending({ status: activeStatus, page: 1, limit: 50 });
      setReports(res.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [activeStatus]);

  return (
    <div className="max-w-5xl">
      <div className="mb-7">
        <h1 className="page-title mb-1.5">
          Side Effect Reports
        </h1>
        <p className="text-sm text-neutral-500">
          Review patient side effect reports and AI-suggested alternatives.
        </p>
      </div>

      <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
        {STATUSES.map((s) => (
          <button
            key={s.key}
            onClick={() => setActiveStatus(s.key)}
            className={`px-4 py-2  text-xs font-medium whitespace-nowrap transition-colors duration-200 ${
              activeStatus === s.key
                ? 'bg-neutral-900 text-white   '
                : 'bg-white  text-neutral-600  border border-neutral-200  hover:border-neutral-200'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {loading ? (
          [1, 2, 3].map((i) => <CardSkeleton key={i} />)
        ) : reports.length === 0 ? (
          <div className="glass card-shadow p-12 text-center">
            <div className="w-16 h-16 flex items-center justify-center mx-auto mb-4 bg-neutral-100">
              <AlertTriangle className="w-7 h-7 text-neutral-900" />
            </div>
            <p className="text-sm font-medium text-neutral-500">
              No reports in this category.
            </p>
          </div>
        ) : (
          reports.map((r) => {
            const StatusIcon =
              r.status === 'approved'
                ? CheckCircle2
                : r.status === 'rejected'
                ? XCircle
                : Clock;
            const patient = typeof r.patientId === 'object' ? r.patientId : null;
            return (
              <Link
                key={r._id}
                href={`/pharmacy/side-effects/${r._id}`}
                className="glass card-shadow p-5 flex items-start gap-4 hover: active:scale-[0.99] transition-colors duration-200 group"
              >
                <div className="w-12 h-12 bg-neutral-100 flex items-center justify-center shrink-0">
                  <Pill className="w-6 h-6 text-neutral-900" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-sm font-medium text-neutral-800 truncate group-hover:text-neutral-900 transition-colors">
                      {r.medicineName}
                    </h3>
                    <span
                      className={`px-2 py-0.5  text-xs font-medium   ${severityColor[r.severity]}`}
                    >
                      {r.severity}
                    </span>
                  </div>
                  {patient && (
                    <p className="text-xs text-neutral-500 inline-flex items-center gap-1.5 mb-1.5">
                      <User className="w-3 h-3" />
                      {patient.name}
                    </p>
                  )}
                  <p className="text-xs text-neutral-500 line-clamp-1">
                    Side effects: {r.sideEffects.join(', ')}
                  </p>
                  <div className="flex items-center gap-3 mt-2">
                    <span className="text-xs text-neutral-500 font-medium">
                      {formatDate(r.createdAt)}
                    </span>
                    {r.aiRecommendation && r.aiRecommendation.alternatives.length > 0 && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-neutral-900">
                        <Lightbulb className="w-3 h-3" />
                        {r.aiRecommendation.alternatives.length} AI suggestion(s)
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2 shrink-0">
                  <Badge
                    variant={
                      r.status === 'approved'
                        ? 'success'
                        : r.status === 'rejected'
                        ? 'danger'
                        : r.status === 'pending_review'
                        ? 'warning'
                        : 'info'
                    }
                  >
                    <StatusIcon className="w-3 h-3 me-1 inline" />
                    {r.status.replace('_', ' ')}
                  </Badge>
                  <ArrowRight className="w-3.5 h-3.5 text-neutral-300 group-hover:text-neutral-500 transition-colors" />
                </div>
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
}
