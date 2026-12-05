export type ReportStatus = 'pending_ai' | 'pending_review' | 'approved' | 'rejected';
export type Severity = 'mild' | 'moderate' | 'severe';

export const STATUS_LABEL: Record<ReportStatus, string> = {
  pending_ai: 'Preparing suggestions',
  pending_review: 'Awaiting review',
  approved: 'Approved',
  rejected: 'Rejected',
};

export const statusBadge = (s: ReportStatus) =>
  s === 'approved' ? 'success' : s === 'rejected' ? 'danger' : s === 'pending_review' ? 'warning' : 'info';

export const severityBadge = (s: Severity) => (s === 'severe' ? 'danger' : s === 'moderate' ? 'warning' : 'default');

export const SEVERITY_LABEL: Record<Severity, string> = { mild: 'Mild', moderate: 'Moderate', severe: 'Severe' };
