'use client';

import { useEffect, useRef, useState } from 'react';
import { inventoryService } from '@/lib/services/inventoryService';
import { InventoryItem } from '@/types';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import { ListSkeleton } from '@/components/ui/Skeleton';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, Upload, Package, Search } from 'lucide-react';
import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/ui/EmptyState';

export default function InventoryPage() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [addModal, setAddModal] = useState(false);
  const [editItem, setEditItem] = useState<InventoryItem | null>(null);
  const [form, setForm] = useState({ medicineName: '', genericName: '', price: '', quantity: '' });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchInventory = async () => {
    setLoading(true);
    try {
      const res = await inventoryService.getAll({ search: search || undefined, limit: 100 });
      setItems(res.data.data?.inventory || res.data.data || []);
    } catch {
      toast.error('Failed to load inventory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventory();
  }, [search]);

  const openAdd = () => {
    setForm({ medicineName: '', genericName: '', price: '', quantity: '' });
    setEditItem(null);
    setAddModal(true);
  };

  const openEdit = (item: InventoryItem) => {
    setForm({
      medicineName: item.medicineName,
      genericName: item.genericName || '',
      price: item.price.toString(),
      quantity: item.quantity.toString(),
    });
    setEditItem(item);
    setAddModal(true);
  };

  const handleSave = async () => {
    try {
      if (editItem) {
        await inventoryService.update(editItem._id, {
          medicineName: form.medicineName,
          price: parseFloat(form.price),
          quantity: parseInt(form.quantity),
        });
        toast.success('Item updated');
      } else {
        await inventoryService.add({
          medicineName: form.medicineName,
          genericName: form.genericName || undefined,
          price: parseFloat(form.price),
          quantity: parseInt(form.quantity),
        });
        toast.success('Item added');
      }
      setAddModal(false);
      fetchInventory();
    } catch {
      toast.error('Save failed');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await inventoryService.delete(id);
      setItems(items.filter((i) => i._id !== id));
      toast.success('Item removed');
    } catch {
      toast.error('Delete failed');
    }
  };

  const handleBulkImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await inventoryService.bulkImport(file);
      toast.success('Import successful');
      fetchInventory();
    } catch {
      toast.error('Import failed');
    }
  };

  const availability = (item: InventoryItem) => (
    <span className="inline-flex items-center gap-1.5 text-sm text-neutral-700">
      <span className={`w-1.5 h-1.5 rounded-full ${item.isAvailable ? 'bg-brand-600' : 'bg-neutral-300'}`} aria-hidden />
      {item.isAvailable ? 'Available' : 'Unavailable'}
    </span>
  );

  const rowActions = (item: InventoryItem) => (
    <div className="flex justify-end gap-1">
      <button
        type="button"
        onClick={() => openEdit(item)}
        aria-label={`Edit ${item.medicineName}`}
        className="inline-flex items-center justify-center w-10 h-10 sm:w-8 sm:h-8 rounded-lg text-neutral-500 transition-colors hover:text-neutral-900 hover:bg-neutral-100"
      >
        <Pencil className="w-4 h-4" />
      </button>
      <button
        type="button"
        onClick={() => handleDelete(item._id)}
        aria-label={`Delete ${item.medicineName}`}
        className="inline-flex items-center justify-center w-10 h-10 sm:w-8 sm:h-8 rounded-lg text-neutral-500 transition-colors hover:text-red-600 hover:bg-red-50"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );

  return (
    <div className="max-w-5xl">
      <PageHeader
        title="Inventory"
        description="Medicines you stock, with price and quantity"
        actions={
          <>
            <input ref={fileInputRef} type="file" accept=".csv" onChange={handleBulkImport} className="sr-only" tabIndex={-1} aria-hidden />
            <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
              <Upload className="w-4 h-4" />
              Import CSV
            </Button>
            <Button onClick={openAdd}>
              <Plus className="w-4 h-4" />
              Add item
            </Button>
          </>
        }
      />

      <div className="relative mb-5">
        <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400 pointer-events-none" aria-hidden />
        <Input
          type="search"
          aria-label="Search inventory"
          placeholder="Search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="ps-9"
        />
      </div>

      {loading ? (
        <ListSkeleton count={5} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Package}
          title={search ? 'No matching items' : 'No inventory yet'}
          description={search ? 'Try another name' : 'Add medicines one by one or import a CSV file'}
        />
      ) : (
        <div className="card overflow-hidden">
          {/* Wide screens: a real table */}
          <table className="hidden sm:table w-full text-sm">
            <thead className="bg-neutral-50 border-b border-neutral-200">
              <tr className="text-start text-xs text-neutral-500">
                <th scope="col" className="px-5 h-10 font-normal text-start">Medicine</th>
                <th scope="col" className="px-3 h-10 font-normal text-end">Price</th>
                <th scope="col" className="px-3 h-10 font-normal text-end">Quantity</th>
                <th scope="col" className="px-3 h-10 font-normal text-start">Status</th>
                <th scope="col" className="px-5 h-10 font-normal"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {items.map((item) => (
                <tr key={item._id} className="hover:bg-neutral-50/60 transition-colors">
                  <td className="px-5 py-3">
                    <p className="text-neutral-900">{item.medicineName}</p>
                    {item.genericName && <p className="text-xs text-neutral-500 mt-0.5">{item.genericName}</p>}
                  </td>
                  <td className="px-3 py-3 text-end figure text-neutral-900 whitespace-nowrap">{item.price} EGP</td>
                  <td className="px-3 py-3 text-end figure text-neutral-900">{item.quantity}</td>
                  <td className="px-3 py-3">{availability(item)}</td>
                  <td className="px-5 py-3">{rowActions(item)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Phones: one stacked row per item */}
          <ul className="sm:hidden divide-y divide-neutral-100">
            {items.map((item) => (
              <li key={item._id} className="flex items-start gap-3 ps-4 pe-2 py-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-neutral-900">{item.medicineName}</p>
                  {item.genericName && <p className="text-xs text-neutral-500 mt-0.5">{item.genericName}</p>}
                  <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                    <span className="figure text-neutral-900">{item.price} EGP</span>
                    <span className="text-neutral-600">Qty <span className="figure text-neutral-900">{item.quantity}</span></span>
                    {availability(item)}
                  </p>
                </div>
                {rowActions(item)}
              </li>
            ))}
          </ul>
        </div>
      )}

      <Modal isOpen={addModal} onClose={() => setAddModal(false)} title={editItem ? 'Edit item' : 'Add item'}>
        <div className="space-y-4">
          <Input
            label="Medicine name"
            value={form.medicineName}
            onChange={(e) => setForm({ ...form, medicineName: e.target.value })}
          />
          {!editItem && (
            <Input
              label="Generic name (optional)"
              value={form.genericName}
              onChange={(e) => setForm({ ...form, genericName: e.target.value })}
            />
          )}
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Price (EGP)"
              type="number"
              inputMode="decimal"
              step="0.01"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
            />
            <Input
              label="Quantity"
              type="number"
              inputMode="numeric"
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
            />
          </div>
          <div className="pt-2">
            <Button onClick={handleSave} className="w-full">
              {editItem ? 'Save changes' : 'Add item'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
