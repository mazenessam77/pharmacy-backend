'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AlertTriangle, ArrowLeft, Check, X, Mail, Phone, RefreshCw } from 'lucide-react';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Textarea from '@/components/ui/Textarea';
import { CardSkeleton } from '@/components/ui/Skeleton';
import { sideEffectService } from '@/lib/services/sideEffectService';
import { formatDate } from '@/lib/helpers';
import toast from 'react-hot-toast';
import { ReportStatus, Severity, STATUS_LABEL, SEVERITY_LABEL, statusBadge, severityBadge } from './reportMeta';

interface Alternative {
  name: string;
  genericName?: string;
  reason: string;
  avoidedSideEffect: string;
  requiresPrescription: boolean;
}

interface Report {
  _id: string;
  patientId: { _id: string; name: string; email: string; phone?: string };
  medicineName: string;
  condition?: string;
  sideEffects: string[];
  severity: Severity;
  notes?: string;
  status: ReportStatus;
  aiRecommendation?: {
    alternatives: Alternative[];
    summary: string;
    disclaimer: string;
    generatedAt: string;
    model: string;
  };
  doctorNotes?: string;
  reviewedBy?: { _id: string; name: string };
  reviewedAt?: string;
  createdAt: string;
}

const label = 'text-xs text-neutral-500 mb-1.5';

/** Review one side-effect report; shared by the pharmacy and admin areas. */
export default function SideEffectReview({ basePath }: { basePath: string }) {
  const params = useParams();
  const id = params.id as string;
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState<'approved' | 'rejected' | null>(null);
  const [regenerating, setRegenerating] = useState(false);
  const [doctorNotes, setDoctorNotes] = useState('');

  useEffect(() => {
    let cancelled = false;
    sideEffectService
      .getById(id)
      .then((res) => {
        if (cancelled) return;
        setReport(res.data.data);
        setDoctorNotes(res.data.data.doctorNotes || '');
      })
      .catch(() => toast.error('Could not load report'))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleReview = async (decision: 'approved' | 'rejected') => {
    if (!report) return;
    setSubmitting(decision);
    try {
      const res = await sideEffectService.review(id, decision, doctorNotes.trim() || undefined);
      setReport(res.data.data);
      toast.success(`Report ${decision}`);
    } catch (err: any) {
      toast.error(err?.response?.data?.error?.message || 'Action failed');
    } finally {
      setSubmitting(null);
    }
  };

  const handleRegenerate = async () => {
    setRegenerating(true);
    try {
      const res = await sideEffectService.regenerate(id);
      setReport(res.data.data);
      toast.success('Suggestions regenerated');
    } catch (err: any) {
      toast.error(err?.response?.data?.error?.message || 'Regenerate failed');
    } finally {
      setRegenerating(false);
    }
  };

  const back = (
    <Link
      href={basePath}
      className="inline-flex items-center gap-1.5 h-10 -ms-2 px-2 mb-2 rounded-lg text-sm text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100 transition-colors"
    >
      <ArrowLeft className="w-4 h-4 icon-directional" />
      Reports
    </Link>
  );

  if (loading) {
    return (
      <div className="max-w-5xl space-y-4">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  if (!report) {
    return (
      <div className="max-w-5xl">
        {back}
        <p className="text-sm text-neutral-600 py-16 text-center">Report not found</p>
      </div>
    );
  }

  const isReviewable = report.status === 'pending_review' || report.status === 'pending_ai';
  const rec = report.aiRecommendation;

  return (
    <div className="max-w-5xl">
      {back}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between mb-6">
        <div className="min-w-0">
          <h1 className="page-title break-words">{report.medicineName}</h1>
          {report.condition && <p className="mt-1 text-sm text-neutral-600">For {report.condition}</p>}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Badge variant={severityBadge(report.severity)}>{SEVERITY_LABEL[report.severity]}</Badge>
          <Badge variant={statusBadge(report.status)}>{STATUS_LABEL[report.status]}</Badge>
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-3 lg:gap-6 items-start">
        <div className="lg:col-span-2 space-y-5 min-w-0">
          <section className="card p-4 sm:p-5">
            <h2 className={label}>Reported side effects</h2>
            <ul className="flex flex-wrap gap-1.5">
              {report.sideEffects.map((s) => (
                <li key={s} className="h-7 inline-flex items-center px-2.5 rounded-md bg-neutral-100 text-sm text-neutral-800">
                  {s}
                </li>
              ))}
            </ul>
            {report.notes && (
              <div className="mt-4 pt-4 border-t border-neutral-100">
                <h2 className={label}>Patient notes</h2>
                <p className="text-sm text-neutral-800 whitespace-pre-wrap">{report.notes}</p>
              </div>
            )}
          </section>

          <section className="card p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="min-w-0">
                <h2 className="section-title">Suggested alternatives</h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Generated automatically{rec?.model ? ` · ${rec.model}` : ''}
                  {rec?.generatedAt ? <span className="tabular-nums"> · {formatDate(rec.generatedAt)}</span> : null}
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={handleRegenerate} disabled={regenerating} className="-me-2 shrink-0">
                <RefreshCw className={`w-4 h-4 ${regenerating ? 'animate-spin' : ''}`} />
                Regenerate
              </Button>
            </div>

            {!rec || rec.alternatives.length === 0 ? (
              <p className="py-8 text-center text-sm text-neutral-600">No alternatives suggested</p>
            ) : (
              <>
                {rec.summary && <p className="text-sm text-neutral-700 leading-relaxed mb-4">{rec.summary}</p>}
                <ul className="divide-y divide-neutral-100 border-y border-neutral-100">
                  {rec.alternatives.map((alt, i) => (
                    <li key={i} className="py-3.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-neutral-900">{alt.name}</p>
                          {alt.genericName && <p className="text-xs text-neutral-500 mt-0.5">{alt.genericName}</p>}
                        </div>
                        {alt.requiresPrescription && <Badge variant="warning">Prescription</Badge>}
                      </div>
                      <p className="text-sm text-neutral-700 leading-relaxed mt-1.5">{alt.reason}</p>
                      <p className="text-xs text-neutral-600 mt-1.5">
                        Avoids <span className="text-neutral-900">{alt.avoidedSideEffect}</span>
                      </p>
                    </li>
                  ))}
                </ul>
                {rec.disclaimer && (
                  <p className="mt-4 text-xs text-neutral-600 flex items-start gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" aria-hidden />
                    <span>{rec.disclaimer}</span>
                  </p>
                )}
              </>
            )}
          </section>
        </div>

        <div className="space-y-5 min-w-0">
          <section className="card p-4 sm:p-5">
            <h2 className="section-title mb-3">Patient</h2>
            <p className="text-sm text-neutral-900">{report.patientId.name}</p>
            <a
              href={`mailto:${report.patientId.email}`}
              className="mt-1.5 flex items-center gap-2 text-sm text-neutral-600 hover:text-neutral-900 break-all"
            >
              <Mail className="w-4 h-4 shrink-0 text-neutral-400" aria-hidden />
              {report.patientId.email}
            </a>
            {report.patientId.phone && (
              <a
                href={`tel:${report.patientId.phone}`}
                className="mt-1 flex items-center gap-2 text-sm text-neutral-600 hover:text-neutral-900 tabular-nums"
                dir="ltr"
              >
                <Phone className="w-4 h-4 shrink-0 text-neutral-400" aria-hidden />
                {report.patientId.phone}
              </a>
            )}
            <p className="text-xs text-neutral-500 mt-3 tabular-nums">Submitted {formatDate(report.createdAt)}</p>
          </section>

          <section className="card p-4 sm:p-5">
            <Textarea
              id="review-notes"
              label="Notes for the patient"
              value={doctorNotes}
              onChange={(e) => setDoctorNotes(e.target.value)}
              placeholder="What the patient should do next"
              rows={5}
              disabled={!isReviewable}
            />

            {isReviewable ? (
              <div className="grid grid-cols-2 gap-2 mt-4">
                <Button
                  variant="outline"
                  onClick={() => handleReview('rejected')}
                  isLoading={submitting === 'rejected'}
                  disabled={submitting !== null}
                  className="text-red-700 hover:bg-red-50 hover:border-red-300"
                >
                  {submitting !== 'rejected' && <X className="w-4 h-4" />}
                  Reject
                </Button>
                <Button
                  onClick={() => handleReview('approved')}
                  isLoading={submitting === 'approved'}
                  disabled={submitting !== null}
                >
                  {submitting !== 'approved' && <Check className="w-4 h-4" />}
                  Approve
                </Button>
              </div>
            ) : (
              <p className="mt-4 text-sm text-neutral-600">
                {STATUS_LABEL[report.status]}
                {report.reviewedBy?.name && <> by {report.reviewedBy.name}</>}
                {report.reviewedAt && <span className="tabular-nums"> · {formatDate(report.reviewedAt)}</span>}
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
