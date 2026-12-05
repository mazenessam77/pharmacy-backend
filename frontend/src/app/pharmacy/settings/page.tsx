'use client';

import { useState, useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';
import { userService } from '@/lib/services/userService';
import { pharmacyService } from '@/lib/services/pharmacyService';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import toast from 'react-hot-toast';
import PageHeader from '@/components/shared/PageHeader';
import { Pharmacy } from '@/types';

export default function PharmacySettingsPage() {
  const { user, setUser } = useAuthStore();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(user?.address || '');
  const [saving, setSaving] = useState(false);
  const [pharmacy, setPharmacy] = useState<Pharmacy | null>(null);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const res = await userService.getProfile();
        const data = res.data.data;
        if (data.pharmacy) setPharmacy(data.pharmacy);
      } catch {
        // silent
      }
    };
    loadProfile();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await userService.updateProfile({ name, phone, address });
      setUser(res.data.data?.user || res.data.data);
      toast.success('Profile updated');
    } catch {
      toast.error('Update failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <PageHeader title="Pharmacy profile" description="Your pharmacy details and the contact patients see" />

      {pharmacy && (
        <section className="card p-4 sm:p-5 mb-6" aria-labelledby="pharmacy-details">
          <h2 id="pharmacy-details" className="section-title mb-4">Pharmacy details</h2>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <dt className="text-xs text-neutral-500 mb-0.5">Name</dt>
              <dd className="text-sm text-neutral-900">{pharmacy.pharmacyName}</dd>
            </div>
            <div>
              <dt className="text-xs text-neutral-500 mb-0.5">License</dt>
              <dd className="text-sm text-neutral-900 figure">{pharmacy.license}</dd>
            </div>
            <div>
              <dt className="text-xs text-neutral-500 mb-0.5">Rating</dt>
              <dd className="text-sm text-neutral-900">
                <span className="tabular-nums">{pharmacy.rating?.toFixed(1)}</span>
                <span className="text-neutral-500"> · {pharmacy.totalReviews} reviews</span>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-neutral-500 mb-0.5">Verification</dt>
              <dd className="text-sm text-neutral-900 inline-flex items-center gap-1.5">
                <span className={`w-1.5 h-1.5 rounded-full ${pharmacy.isVerified ? 'bg-brand-600' : 'bg-amber-500'}`} aria-hidden />
                {pharmacy.isVerified ? 'Verified' : 'Pending verification'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-neutral-500 mb-0.5">Hours</dt>
              <dd className="text-sm text-neutral-900 tabular-nums" dir="ltr">
                {pharmacy.workingHours.open} – {pharmacy.workingHours.close}
              </dd>
            </div>
          </dl>
        </section>
      )}

      <form onSubmit={handleSubmit} className="card p-4 sm:p-5 space-y-4">
        <h2 className="section-title">Contact</h2>
        <Input label="Contact name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
        <Input label="Email" value={user?.email || ''} disabled />
        <Input label="Phone" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <Input label="Address" autoComplete="street-address" value={address} onChange={(e) => setAddress(e.target.value)} />
        <div className="pt-2">
          <Button type="submit" isLoading={saving} className="w-full sm:w-auto">
            Save changes
          </Button>
        </div>
      </form>
    </div>
  );
}
