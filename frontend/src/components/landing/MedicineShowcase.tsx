'use client';

import Link from 'next/link';
import {
  ArrowRight,
  Pill,
  Microscope,
  Leaf,
  HeartPulse,
  Bandage,
  Eye,
  Droplet,
  Baby,
} from 'lucide-react';

const categories = [
  { name: 'Pain relief',         desc: 'Paracetamol, Ibuprofen, Aspirin & more', icon: Pill },
  { name: 'Antibiotics',         desc: 'Amoxicillin, Azithromycin & capsules', icon: Microscope },
  { name: 'Vitamins & wellness', desc: 'Vitamin C, D, B-Complex & supplements', icon: Leaf },
  { name: 'Chronic disease',     desc: 'Diabetes, blood pressure & cholesterol', icon: HeartPulse },
  { name: 'First aid',           desc: 'Bandages, antiseptics & wound care', icon: Bandage },
  { name: 'Eye & ear care',      desc: 'Eye drops, ear drops & solutions', icon: Eye },
  { name: 'Skincare',            desc: 'Creams, ointments & topical gels', icon: Droplet },
  { name: 'Baby & mother care',  desc: 'Infant formulas, supplements & care', icon: Baby },
];

export default function MedicineShowcase() {
  return (
    <section id="categories" className="py-20 lg:py-24 bg-white">
      <div className="max-w-7xl mx-auto px-6 lg:px-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-12">
          <div>
            <p className="text-sm text-neutral-500 mb-3">
              Categories
            </p>
            <h2 className="text-3xl sm:text-4xl font-medium text-neutral-900 leading-[1.12] tracking-tight">
              Browse by category
            </h2>
            <p className="text-base text-neutral-600 leading-relaxed mt-3 max-w-md">
              What pharmacies near you can supply, from everyday pain relief to
              chronic care. Prescription medicines need a photo of the prescription.
            </p>
          </div>
          <Link
            href="/register"
            className="group shrink-0 inline-flex items-center gap-2 text-sm font-medium text-brand-600 hover:text-brand-700 transition-colors"
          >
            Create an account
            <ArrowRight className="w-4 h-4 icon-directional" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {categories.map((cat) => (
            <div
              key={cat.name}
              className="bg-white border border-neutral-200 rounded-xl p-5"
            >
              <cat.icon className="w-5 h-5 mb-4 text-neutral-500" strokeWidth={1.5} />
              <p className="text-neutral-900 font-medium text-base leading-tight">{cat.name}</p>
              <p className="text-neutral-500 text-sm leading-relaxed mt-1.5">{cat.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
