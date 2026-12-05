'use client';

import { useEffect, useState } from 'react';
import { adminService } from '@/lib/services/adminService';
import { Pharmacy, User } from '@/types';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import Modal from '@/components/ui/Modal';
import Textarea from '@/components/ui/Textarea';
import { ListSkeleton } from '@/components/ui/Skeleton';
import toast from 'react-hot-toast';
import { Building2, Check, X, Trash2 } from 'lucide-react';
import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/ui/EmptyState';

export default function AdminPharmaciesPage() {
  const [pending, setPending] = useState<(Pharmacy & { userId: User })[]>([]);
  const [all, setAll] = useState<(Pharmacy & { userId: User })[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingAll, setLoadingAll] = useState(true);
  const [rejectModal, setRejectModal] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  useEffect(() => {
    loadPending();
    loadAll();
  }, []);

  const loadPending = async () => {
    setLoading(true);
    try {
      const res = await adminService.getPendingPharmacies();
      setPending(res.data.data?.pharmacies || res.data.data || []);
    } catch {
      toast.error('Failed to load');
    } finally {
      setLoading(false);
    }
  };

  const loadAll = async () => {
    setLoadingAll(true);
    try {
      const res = await adminService.getAllPharmacies();
      setAll(res.data.data?.pharmacies || res.data.data || []);
    } catch {
      // silent
    } finally {
      setLoadingAll(false);
    }
  };

  const handleApprove = async (id: string) => {
    try {
      await adminService.verifyPharmacy(id, 'approve');
      setPending(pending.filter((p) => p._id !== id));
      loadAll();
      toast.success('Pharmacy approved');
    } catch {
      toast.error('Approval failed');
    }
  };

  const handleReject = async () => {
    if (!rejectModal) return;
    try {
      await adminService.verifyPharmacy(rejectModal, 'reject', rejectReason);
      setPending(pending.filter((p) => p._id !== rejectModal));
      setRejectModal(null);
      setRejectReason('');
      toast.success('Pharmacy rejected');
    } catch {
      toast.error('Rejection failed');
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete pharmacy "${name}"? This cannot be undone.`)) return;
    try {
      await adminService.deletePharmacy(id);
      setPending(pending.filter((p) => p._id !== id));
      setAll(all.filter((p) => p._id !== id));
      toast.success('Pharmacy deleted');
    } catch {
      toast.error('Delete failed');
    }
  };

  const ownerEmail = (p: Pharmacy & { userId: User }) => (typeof p.userId === 'object' ? p.userId.email : '');
  const verification = (p: Pharmacy) =>
    p.isVerified ? <Badge variant="success">Verified</Badge> : <Badge variant="warning">Pending</Badge>;

  return (
    <div className="max-w-6xl">
      <PageHeader title="Pharmacies" description="Verify new pharmacies before they can receive requests" />

      <section aria-labelledby="pending-title" className="mb-10">
        <h2 id="pending-title" className="section-title mb-3">
          Awaiting verification
          {!loading && pending.length > 0 && <span className="ms-2 text-neutral-500 font-normal tabular-nums">{pending.length}</span>}
        </h2>

        {loading ? (
          <ListSkeleton count={3} />
        ) : pending.length === 0 ? (
          <EmptyState icon={Building2} title="Nothing to verify" description="New pharmacy sign-ups appear here" />
        ) : (
          <ul className="space-y-3">
            {pending.map((pharmacy) => (
              <li key={pharmacy._id} className="card p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="min-w-0">
                    <p className="text-base font-medium text-neutral-900">{pharmacy.pharmacyName}</p>
                    <p className="text-sm text-neutral-600 truncate">{ownerEmail(pharmacy)}</p>
                  </div>
                  <Badge variant="warning">Pending</Badge>
                </div>
                <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-5">
                  <div>
                    <dt className="text-xs text-neutral-500 mb-0.5">License</dt>
                    <dd className="text-sm text-neutral-900 figure break-all">{pharmacy.license}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-neutral-500 mb-0.5">Governorate</dt>
                    <dd className="text-sm text-neutral-900">{pharmacy.governorate}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-neutral-500 mb-0.5">Hours</dt>
                    <dd className="text-sm text-neutral-900 tabular-nums" dir="ltr">
                      {pharmacy.workingHours?.open} – {pharmacy.workingHours?.close}
                    </dd>
                  </div>
                </dl>
                <div className="flex flex-wrap items-center gap-2">
                  <Button onClick={() => handleApprove(pharmacy._id)} className="flex-1 sm:flex-none">
                    <Check className="w-4 h-4" />
                    Approve
                  </Button>
                  <Button variant="outline" onClick={() => setRejectModal(pharmacy._id)} className="flex-1 sm:flex-none">
                    <X className="w-4 h-4" />
                    Reject
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => handleDelete(pharmacy._id, pharmacy.pharmacyName)}
                    className="text-red-700 hover:bg-red-50 hover:text-red-700 sm:ms-auto"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="all-title">
        <h2 id="all-title" className="section-title mb-3">All pharmacies</h2>

        {loadingAll ? (
          <ListSkeleton count={4} />
        ) : all.length === 0 ? (
          <EmptyState icon={Building2} title="No pharmacies yet" />
        ) : (
          <div className="card overflow-hidden">
            <table className="hidden md:table w-full text-sm">
              <thead className="bg-neutral-50 border-b border-neutral-200">
                <tr className="text-xs text-neutral-500">
                  <th scope="col" className="px-5 h-10 font-normal text-start">Name</th>
                  <th scope="col" className="px-3 h-10 font-normal text-start">Owner</th>
                  <th scope="col" className="px-3 h-10 font-normal text-start">Governorate</th>
                  <th scope="col" className="px-3 h-10 font-normal text-start">Status</th>
                  <th scope="col" className="px-5 h-10"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {all.map((pharmacy) => (
                  <tr key={pharmacy._id} className="hover:bg-neutral-50/60 transition-colors">
                    <td className="px-5 py-3 text-neutral-900">{pharmacy.pharmacyName}</td>
                    <td className="px-3 py-3 text-neutral-600 max-w-[16rem] truncate">{ownerEmail(pharmacy)}</td>
                    <td className="px-3 py-3 text-neutral-700">{pharmacy.governorate}</td>
                    <td className="px-3 py-3">{verification(pharmacy)}</td>
                    <td className="px-5 py-2 text-end">
                      <button
                        type="button"
                        onClick={() => handleDelete(pharmacy._id, pharmacy.pharmacyName)}
                        aria-label={`Delete ${pharmacy.pharmacyName}`}
                        title="Delete pharmacy"
                        className="inline-flex items-center justify-center w-10 h-10 sm:w-8 sm:h-8 rounded-lg text-neutral-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <ul className="md:hidden divide-y divide-neutral-100">
              {all.map((pharmacy) => (
                <li key={pharmacy._id} className="flex items-start gap-3 ps-4 pe-2 py-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-neutral-900 truncate">{pharmacy.pharmacyName}</p>
                    <p className="text-sm text-neutral-600 truncate">{ownerEmail(pharmacy)}</p>
                    <p className="mt-1.5 flex items-center gap-2 text-xs text-neutral-600">
                      {pharmacy.governorate}
                      {verification(pharmacy)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(pharmacy._id, pharmacy.pharmacyName)}
                    aria-label={`Delete ${pharmacy.pharmacyName}`}
                    className="inline-flex items-center justify-center w-10 h-10 sm:w-8 sm:h-8 rounded-lg text-neutral-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <Modal isOpen={!!rejectModal} onClose={() => setRejectModal(null)} title="Reject pharmacy">
        <div className="space-y-4">
          <Textarea
            id="reject-reason"
            label="Reason"
            placeholder="Tell the pharmacy what to fix"
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
          />
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
            <Button variant="outline" onClick={() => setRejectModal(null)}>Cancel</Button>
            <Button variant="danger" onClick={handleReject}>Reject pharmacy</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
