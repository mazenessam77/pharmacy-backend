'use client';

import { useState } from 'react';
import { useAuthStore } from '@/store/authStore';
import { userService } from '@/lib/services/userService';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import toast from 'react-hot-toast';

export default function PatientProfilePage() {
  const { user, setUser } = useAuthStore();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(user?.address || '');
  const [saving, setSaving] = useState(false);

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

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()
    : 'P';

  return (
    <div className="max-w-lg">
      <div className="mb-8">
        <h1 className="page-title">My profile</h1>
      </div>
      <div className="card p-6 mb-6 flex items-center gap-4">
        <div className="w-14 h-14 rounded-full bg-brand-50 text-brand-700 flex items-center justify-center text-lg font-medium shrink-0">
          {initials}
        </div>
        <div className="min-w-0">
          <p className="text-base font-medium text-neutral-900 truncate">{user?.name || 'Patient'}</p>
          <p className="text-sm text-neutral-600 truncate force-ltr">{user?.email}</p>
        </div>
      </div>

      {/* Form card */}
      <div className="bg-white rounded-xl border border-neutral-100 shadow-[0_1px_2px_rgba(0,0,0,0.04)] p-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          <Input label="Full Name" value={name} onChange={(e) => setName(e.target.value)} />
          <Input label="Email" value={user?.email || ''} disabled className="text-neutral-500" />
          <Input label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+20xxxxxxxxxx" />
          <Input label="Address" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street, City" />

          <div className="pt-2">
            <Button type="submit" variant="indigo" isLoading={saving} size="lg" className="w-full">
              Save changes
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
