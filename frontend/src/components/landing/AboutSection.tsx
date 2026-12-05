'use client';

import { MapPin, Clock, ShieldCheck } from 'lucide-react';

const highlights = [
  { icon: MapPin,      title: 'Pharmacies near you', description: 'Your request goes to pharmacies in your governorate, so the medicine comes from close by.' },
  { icon: Clock,       title: 'Any time of day',     description: 'Request medicines and track your orders any time of day, right from your phone.' },
  { icon: ShieldCheck, title: 'Verified pharmacies', description: 'Every pharmacy is checked before it can receive requests, and prices are shown before you confirm.' },
];

export default function AboutSection() {
  return (
    <section id="about" className="py-20 lg:py-24 bg-white">
      <div className="max-w-7xl mx-auto px-6 lg:px-12">
        <div className="max-w-2xl mb-14">
          <p className="text-sm text-neutral-500 mb-3">About</p>
          <h2 className="text-3xl sm:text-4xl font-medium text-neutral-900 tracking-tight leading-[1.12] mb-4">
            Built for patients and the pharmacies near them
          </h2>
          <p className="text-base text-neutral-600 leading-relaxed">
            PharmaLink bridges the gap between patients and pharmacies, making it
            simple to find the medicines you need and get them delivered to your door.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-start">
          {/* Mission */}
          <div className="bg-white rounded-xl p-6 border border-neutral-200">
            <h3 className="section-title mb-3">Our mission</h3>
            <p className="text-base text-neutral-600 leading-relaxed ">
              To make medicines easier to get in Egypt by connecting patients with the
              pharmacies around them, with the price shown up front and a pharmacist
              to talk to.
            </p>
          </div>

          {/* Why PharmaLink */}
          <div>
            <h3 className="section-title mb-4">Why PharmaLink</h3>
            <div className="space-y-4">
              {highlights.map((item) => (
                <div
                  key={item.title}
                  className="flex items-start gap-4 bg-white border border-neutral-200 rounded-xl p-5"
                >
                  <item.icon className="w-5 h-5 mt-0.5 shrink-0 text-neutral-500" strokeWidth={1.5} />
                  <div>
                    <p className="text-base font-medium text-neutral-900">{item.title}</p>
                    <p className="text-sm text-neutral-500 leading-relaxed mt-1">{item.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
