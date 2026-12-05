'use client';

import { useState } from 'react';
import { useAuthStore } from '@/store/authStore';
import { userService } from '@/lib/services/userService';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import PageHeader from '@/components/shared/PageHeader';
import toast from 'react-hot-toast';

export default function AdminProfilePage() {
  const { user, setUser } = useAuthStore();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await userService.updateProfile({ name, phone });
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
      <PageHeader title="Profile" description="Your administrator account" />

      <form onSubmit={handleSubmit} className="card p-4 sm:p-5 space-y-4">
        <Input id="admin-name" label="Name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
        <Input id="admin-email" label="Email" value={user?.email || ''} disabled />
        <Input id="admin-phone" label="Phone" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <div className="pt-2">
          <Button type="submit" isLoading={saving} className="w-full sm:w-auto">Save changes</Button>
        </div>
      </form>
    </div>
  );
}
