'use client';

import { useEffect, useState } from 'react';
import { medicineService } from '@/lib/services/medicineService';
import { adminService } from '@/lib/services/adminService';
import { Medicine } from '@/types';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import Textarea from '@/components/ui/Textarea';
import { ListSkeleton } from '@/components/ui/Skeleton';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, Pill, Search } from 'lucide-react';
import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/ui/EmptyState';

export default function AdminMedicinesPage() {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(false);
  const [editItem, setEditItem] = useState<Medicine | null>(null);
  const [form, setForm] = useState({ name: '', genericName: '', category: '', description: '', requiresPrescription: false });

  const fetchMedicines = async () => {
    setLoading(true);
    try {
      const res = await medicineService.getAll({ search: search || undefined, limit: 100 });
      setMedicines(res.data.data?.medicines || res.data.data || []);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMedicines();
  }, [search]);

  const openAdd = () => {
    setForm({ name: '', genericName: '', category: '', description: '', requiresPrescription: false });
    setEditItem(null);
    setModal(true);
  };

  const openEdit = (med: Medicine) => {
    setForm({
      name: med.name,
      genericName: med.genericName || '',
      category: med.category || '',
      description: med.description || '',
      requiresPrescription: med.requiresPrescription,
    });
    setEditItem(med);
    setModal(true);
  };

  const handleSave = async () => {
    try {
      if (editItem) {
        await adminService.updateMedicine(editItem._id, form);
        toast.success('Medicine updated');
      } else {
        await adminService.createMedicine(form);
        toast.success('Medicine created');
      }
      setModal(false);
      fetchMedicines();
    } catch {
      toast.error('Save failed');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await adminService.deleteMedicine(id);
      setMedicines(medicines.filter((m) => m._id !== id));
      toast.success('Medicine removed');
    } catch {
      toast.error('Delete failed');
    }
  };

  const actions = (med: Medicine) => (
    <div className="flex justify-end gap-1">
      <button
        type="button"
        onClick={() => openEdit(med)}
        aria-label={`Edit ${med.name}`}
        className="inline-flex items-center justify-center w-10 h-10 sm:w-8 sm:h-8 rounded-lg text-neutral-500 transition-colors hover:text-neutral-900 hover:bg-neutral-100"
      >
        <Pencil className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => handleDelete(med._id)}
        aria-label={`Delete ${med.name}`}
        className="inline-flex items-center justify-center w-10 h-10 sm:w-8 sm:h-8 rounded-lg text-neutral-500 transition-colors hover:text-red-600 hover:bg-red-50"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );

  return (
    <div className="max-w-6xl">
      <PageHeader
        title="Medicines"
        description="The catalog patients pick from when they make a request"
        actions={
          <Button onClick={openAdd}>
            <Plus className="w-4 h-4" />
            Add medicine
          </Button>
        }
      />

      <div className="relative mb-5">
        <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400 pointer-events-none" aria-hidden />
        <Input
          type="search"
          aria-label="Search medicines"
          placeholder="Search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="ps-9"
        />
      </div>

      {loading ? (
        <ListSkeleton count={5} />
      ) : medicines.length === 0 ? (
        <EmptyState icon={Pill} title="No medicines found" description={search ? 'Try another name' : undefined} />
      ) : (
        <div className="card overflow-hidden">
          <table className="hidden md:table w-full text-sm">
            <thead className="bg-neutral-50 border-b border-neutral-200">
              <tr className="text-xs text-neutral-500">
                <th scope="col" className="px-5 h-10 font-normal text-start">Name</th>
                <th scope="col" className="px-3 h-10 font-normal text-start">Generic</th>
                <th scope="col" className="px-3 h-10 font-normal text-start">Category</th>
                <th scope="col" className="px-3 h-10 font-normal text-start">Prescription</th>
                <th scope="col" className="px-5 h-10"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {medicines.map((med) => (
                <tr key={med._id} className="hover:bg-neutral-50/60 transition-colors">
                  <td className="px-5 py-3 text-neutral-900">{med.name}</td>
                  <td className="px-3 py-3 text-neutral-600">{med.genericName || '—'}</td>
                  <td className="px-3 py-3 text-neutral-600">{med.category || '—'}</td>
                  <td className="px-3 py-3 text-neutral-700">{med.requiresPrescription ? 'Required' : 'Not required'}</td>
                  <td className="px-5 py-2">{actions(med)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <ul className="md:hidden divide-y divide-neutral-100">
            {medicines.map((med) => (
              <li key={med._id} className="flex items-start gap-3 ps-4 pe-2 py-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-neutral-900">{med.name}</p>
                  <p className="text-sm text-neutral-600">{[med.genericName, med.category].filter(Boolean).join(' · ') || '—'}</p>
                  {med.requiresPrescription && <p className="mt-1 text-xs text-neutral-600">Prescription required</p>}
                </div>
                {actions(med)}
              </li>
            ))}
          </ul>
        </div>
      )}

      <Modal isOpen={modal} onClose={() => setModal(false)} title={editItem ? 'Edit medicine' : 'Add medicine'}>
        <div className="space-y-4">
          <Input id="med-name" label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input id="med-generic" label="Generic name" value={form.genericName} onChange={(e) => setForm({ ...form, genericName: e.target.value })} />
          <Input id="med-category" label="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
          <Textarea id="med-description" label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} />
          <label className="flex items-center gap-2.5 h-10 cursor-pointer">
            <input
              type="checkbox"
              checked={form.requiresPrescription}
              onChange={(e) => setForm({ ...form, requiresPrescription: e.target.checked })}
              className="w-4 h-4 accent-brand-600"
            />
            <span className="text-sm text-neutral-800">Requires a prescription</span>
          </label>
          <div className="pt-2">
            <Button onClick={handleSave} className="w-full">{editItem ? 'Save changes' : 'Add medicine'}</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
