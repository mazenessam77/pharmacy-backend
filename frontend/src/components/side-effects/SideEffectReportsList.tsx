'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import Badge from '@/components/ui/Badge';
import FilterTabs from '@/components/ui/FilterTabs';
import EmptyState from '@/components/ui/EmptyState';
import { ListSkeleton } from '@/components/ui/Skeleton';
import PageHeader from '@/components/shared/PageHeader';
import { sideEffectService } from '@/lib/services/sideEffectService';
import { formatDate } from '@/lib/helpers';
import { ReportStatus, Severity, STATUS_LABEL, SEVERITY_LABEL, statusBadge, severityBadge } from './reportMeta';

interface Report {
  _id: string;
  patientId: { _id: string; name: string; email: string } | string;
  medicineName: string;
  sideEffects: string[];
  severity: Severity;
  status: ReportStatus;
  aiRecommendation?: { alternatives: unknown[]; summary: string };
  createdAt: string;
}

type Filter = 'pending_review' | 'approved' | 'rejected' | 'all';
const FILTERS: { value: Filter; label: string }[] = [
  { value: 'pending_review', label: 'Awaiting review' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'all', label: 'All' },
];

/** Side-effect reports to review; shared by the pharmacy and admin areas. */
export default function SideEffectReportsList({ basePath }: { basePath: string }) {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeStatus, setActiveStatus] = useState<Filter>('pending_review');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    sideEffectService
      .getPending({ status: activeStatus, page: 1, limit: 50 })
      .then((res) => {
        if (!cancelled) setReports(res.data.data || []);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeStatus]);

  return (
    <div className="max-w-5xl">
      <PageHeader
        title="Side effect reports"
        description="Reports patients filed about their medicines, with suggested alternatives to review"
      />

      <FilterTabs label="Filter reports by status" options={FILTERS} value={activeStatus} onChange={setActiveStatus} className="mb-5" />

      {loading ? (
        <ListSkeleton count={4} />
      ) : reports.length === 0 ? (
        <EmptyState icon={AlertTriangle} title="No reports here" description="Reports with this status appear here" />
      ) : (
        <ul className="space-y-2">
          {reports.map((r) => {
            const patient = typeof r.patientId === 'object' ? r.patientId : null;
            const suggestions = r.aiRecommendation?.alternatives.length ?? 0;
            return (
              <li key={r._id}>
                <Link href={`${basePath}/${r._id}`} className="list-card">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-neutral-900 truncate">{r.medicineName}</p>
                      {patient && <p className="text-sm text-neutral-600 truncate">{patient.name}</p>}
                    </div>
                    <Badge variant={statusBadge(r.status)}>{STATUS_LABEL[r.status]}</Badge>
                  </div>
                  <p className="mt-2 text-sm text-neutral-700 line-clamp-2">{r.sideEffects.join(', ')}</p>
                  <p className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-neutral-500">
                    <Badge variant={severityBadge(r.severity)}>{SEVERITY_LABEL[r.severity]}</Badge>
                    <span className="tabular-nums ms-1">{formatDate(r.createdAt)}</span>
                    {suggestions > 0 && (
                      <>
                        <span aria-hidden>·</span>
                        <span>
                          {suggestions} suggested alternative{suggestions === 1 ? '' : 's'}
                        </span>
                      </>
                    )}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
