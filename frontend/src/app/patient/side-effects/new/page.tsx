'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Plus, Trash2, Pill, StickyNote, Activity, Lightbulb } from 'lucide-react';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Textarea from '@/components/ui/Textarea';
import toast from 'react-hot-toast';
import { sideEffectService } from '@/lib/services/sideEffectService';
import PageHeader from '@/components/shared/PageHeader';

const COMMON_SIDE_EFFECTS = [
  'Nausea',
  'Headache',
  'Dizziness',
  'Drowsiness',
  'Stomach pain',
  'Rash',
  'Itching',
  'Vomiting',
  'Diarrhea',
  'Insomnia',
  'Dry mouth',
  'Fatigue',
];

export default function NewSideEffectReportPage() {
  const router = useRouter();
  const [medicineName, setMedicineName] = useState('');
  const [condition, setCondition] = useState('');
  const [sideEffects, setSideEffects] = useState<string[]>([]);
  const [customSideEffect, setCustomSideEffect] = useState('');
  const [severity, setSeverity] = useState<'mild' | 'moderate' | 'severe'>('moderate');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const toggleSideEffect = (s: string) => {
    setSideEffects((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]
    );
  };

  const addCustomSideEffect = () => {
    const trimmed = customSideEffect.trim();
    if (!trimmed || sideEffects.includes(trimmed)) return;
    setSideEffects([...sideEffects, trimmed]);
    setCustomSideEffect('');
  };

  const removeSideEffect = (s: string) => {
    setSideEffects(sideEffects.filter((x) => x !== s));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!medicineName.trim()) {
      toast.error('Enter the medicine name');
      return;
    }
    if (sideEffects.length === 0) {
      toast.error('Select at least one side effect');
      return;
    }

    setSubmitting(true);
    try {
      const res = await sideEffectService.create({
        medicineName: medicineName.trim(),
        condition: condition.trim() || undefined,
        sideEffects,
        severity,
        notes: notes.trim() || undefined,
      });
      toast.success('Report submitted! AI is analyzing alternatives...');
      const id = res.data.data?._id;
      router.push(id ? `/patient/side-effects/${id}` : '/patient/side-effects');
    } catch (err: any) {
      toast.error(err?.response?.data?.error?.message || 'Failed to submit');
    } finally {
      setSubmitting(false);
    }
  };

  const severityChip = (val: 'mild' | 'moderate' | 'severe', label: string, color: string) => (
    <button
      type="button"
      onClick={() => setSeverity(val)}
      className={`flex-1 px-4 py-3 rounded-full text-xs font-medium transition-colors duration-200 border-2 ${
        severity === val
          ? `${color} border-transparent text-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]`
          : 'bg-white border-neutral-200 text-neutral-600 hover:border-neutral-300'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="max-w-2xl">
      <PageHeader
        title="Report a side effect"
        description="Tell us which medicine and what happened. We suggest alternatives without that side effect, reviewed by a pharmacist."
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white rounded-xl border border-neutral-100 shadow-[0_1px_2px_rgba(0,0,0,0.04)] p-6 space-y-5">
          <div>
            <label className="flex items-center gap-2 text-xs font-medium text-neutral-700 mb-2">
              <Pill className="w-4 h-4 text-red-500" />
              Medicine Name
            </label>
            <Input
              value={medicineName}
              onChange={(e) => setMedicineName(e.target.value)}
              placeholder="e.g. Panadol, Augmentin..."
              required
            />
          </div>

          <div>
            <label className="flex items-center gap-2 text-xs font-medium text-neutral-700 mb-2">
              <Activity className="w-4 h-4 text-red-500" />
              What was it for? <span className="text-neutral-500 font-normal">(optional)</span>
            </label>
            <Input
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
              placeholder="e.g. headache, infection, blood pressure..."
            />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-neutral-100 shadow-[0_1px_2px_rgba(0,0,0,0.04)] p-6">
          <label className="flex items-center gap-2 text-xs font-medium text-neutral-700 mb-3">
            <AlertTriangle className="w-4 h-4 text-red-500" />
            Side Effects You Experienced
          </label>

          <div className="flex flex-wrap gap-2 mb-4">
            {COMMON_SIDE_EFFECTS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => toggleSideEffect(s)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors duration-200 ${
                  sideEffects.includes(s)
                    ? 'bg-neutral-800 text-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
                    : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200 hover:text-neutral-900'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <Input
              value={customSideEffect}
              onChange={(e) => setCustomSideEffect(e.target.value)}
              placeholder="Add your own..."
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addCustomSideEffect();
                }
              }}
            />
            <Button type="button" variant="indigo" size="sm" onClick={addCustomSideEffect}>
              <Plus className="w-4 h-4" />
            </Button>
          </div>

          {sideEffects.length > 0 && (
            <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-100">
              <p className="text-xs font-medium text-red-600 mb-2">
                Selected ({sideEffects.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {sideEffects.map((s) => (
                  <span
                    key={s}
                    className="inline-flex items-center gap-1 bg-white text-neutral-900 text-xs font-medium px-2.5 py-1 rounded-full border border-red-200"
                  >
                    {s}
                    <button
                      type="button"
                      onClick={() => removeSideEffect(s)}
                      className="text-neutral-900 hover:text-neutral-900"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-neutral-100 shadow-[0_1px_2px_rgba(0,0,0,0.04)] p-6">
          <label className="text-xs font-medium text-neutral-700 mb-3 block">
            Severity
          </label>
          <div className="flex gap-2">
            {severityChip('mild', 'Mild', 'bg-brand-600')}
            {severityChip('moderate', 'Moderate', 'bg-neutral-800')}
            {severityChip('severe', 'Severe', 'bg-brand-600')}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-neutral-100 shadow-[0_1px_2px_rgba(0,0,0,0.04)] p-6">
          <label className="flex items-center gap-2 text-xs font-medium text-neutral-700 mb-2">
            <StickyNote className="w-4 h-4 text-red-500" />
            Additional Notes <span className="text-neutral-500 font-normal">(optional)</span>
          </label>
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Anything else? Allergies, when symptoms started, etc."
            rows={3}
          />
        </div>

        <div className="flex gap-3">
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="flex-1"
            onClick={() => router.back()}
          >
            Cancel
          </Button>
          <Button type="submit" variant="indigo" size="lg" className="flex-1" isLoading={submitting}>
            <Lightbulb className="w-4 h-4" />
            Submit & Get AI Suggestion
          </Button>
        </div>
      </form>
    </div>
  );
}
