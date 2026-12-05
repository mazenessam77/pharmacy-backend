'use client';

import { useEffect, useState } from 'react';
import { adminService } from '@/lib/services/adminService';
import { User } from '@/types';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Badge from '@/components/ui/Badge';
import { ListSkeleton } from '@/components/ui/Skeleton';
import toast from 'react-hot-toast';
import { Ban, CheckCircle, Trash2, Users, Search } from 'lucide-react';
import PageHeader from '@/components/shared/PageHeader';
import FilterTabs from '@/components/ui/FilterTabs';
import Pagination from '@/components/ui/Pagination';
import EmptyState from '@/components/ui/EmptyState';

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [pagination, setPagination] = useState({ page: 1, pages: 1 });

  const fetchUsers = async (page = 1) => {
    setLoading(true);
    try {
      const res = await adminService.getUsers({
        page,
        search: search || undefined,
        role: roleFilter || undefined,
      });
      setUsers(res.data.data?.users || res.data.data || []);
      setPagination(res.data.pagination || { page: 1, pages: 1 });
    } catch {
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [search, roleFilter]);

  const handleBan = async (userId: string) => {
    try {
      await adminService.banUser(userId);
      setUsers(users.map((u) => (u._id === userId ? { ...u, isBanned: !u.isBanned } : u)));
      toast.success('User status updated');
    } catch {
      toast.error('Action failed');
    }
  };

  const handleDelete = async (userId: string, userName: string) => {
    if (!confirm(`Delete "${userName}" and all their data? This cannot be undone.`)) return;
    try {
      await adminService.deleteUser(userId);
      setUsers(users.filter((u) => u._id !== userId));
      toast.success('User deleted');
    } catch {
      toast.error('Delete failed');
    }
  };

  const roleLabel = (role: string) => role.charAt(0).toUpperCase() + role.slice(1);

  const status = (u: User) =>
    u.isBanned ? <Badge variant="danger">Banned</Badge> : <Badge variant="success">Active</Badge>;

  const actions = (u: User) =>
    u.role === 'admin' ? null : (
      <div className="flex justify-end gap-1">
        <button
          type="button"
          onClick={() => handleBan(u._id)}
          aria-label={`${u.isBanned ? 'Unban' : 'Ban'} ${u.name}`}
          title={u.isBanned ? 'Unban' : 'Ban'}
          className="inline-flex items-center justify-center w-10 h-10 sm:w-8 sm:h-8 rounded-lg text-neutral-500 transition-colors hover:text-neutral-900 hover:bg-neutral-100"
        >
          {u.isBanned ? <CheckCircle className="w-4 h-4" /> : <Ban className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={() => handleDelete(u._id, u.name)}
          aria-label={`Delete ${u.name}`}
          title="Delete user"
          className="inline-flex items-center justify-center w-10 h-10 sm:w-8 sm:h-8 rounded-lg text-neutral-500 transition-colors hover:text-red-600 hover:bg-red-50"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    );

  return (
    <div className="max-w-6xl">
      <PageHeader title="Users" description="Patients, pharmacies and admins on PharmaLink" />

      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400 pointer-events-none" aria-hidden />
          <Input
            type="search"
            aria-label="Search users by name or email"
            placeholder="Search by name or email"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="ps-9"
          />
        </div>
        <FilterTabs
          label="Filter users by role"
          value={roleFilter}
          onChange={setRoleFilter}
          options={[
            { value: '', label: 'All' },
            { value: 'patient', label: 'Patients' },
            { value: 'pharmacy', label: 'Pharmacies' },
            { value: 'admin', label: 'Admins' },
          ]}
        />
      </div>

      {loading ? (
        <ListSkeleton count={5} />
      ) : users.length === 0 ? (
        <EmptyState icon={Users} title="No users found" description={search ? 'Try another name or email' : undefined} />
      ) : (
        <div className="card overflow-hidden">
          <table className="hidden md:table w-full text-sm">
            <thead className="bg-neutral-50 border-b border-neutral-200">
              <tr className="text-xs text-neutral-500">
                <th scope="col" className="px-5 h-10 font-normal text-start">Name</th>
                <th scope="col" className="px-3 h-10 font-normal text-start">Email</th>
                <th scope="col" className="px-3 h-10 font-normal text-start">Role</th>
                <th scope="col" className="px-3 h-10 font-normal text-start">Status</th>
                <th scope="col" className="px-5 h-10"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {users.map((u) => (
                <tr key={u._id} className="hover:bg-neutral-50/60 transition-colors">
                  <td className="px-5 py-3 text-neutral-900">{u.name}</td>
                  <td className="px-3 py-3 text-neutral-600 max-w-[16rem] truncate">{u.email}</td>
                  <td className="px-3 py-3 text-neutral-700">{roleLabel(u.role)}</td>
                  <td className="px-3 py-3">{status(u)}</td>
                  <td className="px-5 py-2">{actions(u)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <ul className="md:hidden divide-y divide-neutral-100">
            {users.map((u) => (
              <li key={u._id} className="flex items-start gap-3 ps-4 pe-2 py-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-neutral-900 truncate">{u.name}</p>
                  <p className="text-sm text-neutral-600 truncate">{u.email}</p>
                  <p className="mt-1.5 flex items-center gap-2 text-xs text-neutral-600">
                    {roleLabel(u.role)}
                    {status(u)}
                  </p>
                </div>
                {actions(u)}
              </li>
            ))}
          </ul>
        </div>
      )}

      <Pagination page={pagination.page} pages={pagination.pages} onChange={(page) => fetchUsers(page)} />
    </div>
  );
}
