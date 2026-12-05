'use client';

import { Search, Store, MessageCircle, Package } from 'lucide-react';

const steps = [
  { number: '01', icon: Search,        title: 'Send a request', description: 'Search medicines by name or upload a photo of your prescription.' },
  { number: '02', icon: Store,         title: 'Get offers',       description: 'Pharmacies near you reply with a price and what they have in stock.' },
  { number: '03', icon: MessageCircle, title: 'Choose one',    description: 'Compare the offers, ask the pharmacist a question, and confirm.' },
  { number: '04', icon: Package,       title: 'Receive it',  description: 'Follow the order to your door, or pick it up from the pharmacy.' },
];

export default function HowItWorksSection() {
  return (
    <section id="how-it-works" className="py-20 lg:py-24 bg-white">
      <div className="max-w-7xl mx-auto px-6 lg:px-12">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-sm text-neutral-500 mb-3">How it works</p>
          <h2 className="text-3xl sm:text-4xl font-medium text-neutral-900 tracking-tight leading-[1.12]">
            Four steps
          </h2>
          <p className="text-base text-neutral-600 leading-relaxed mt-3">From request to your door</p>
        </div>

        <div className="relative">
          {/* Connector line behind the step cards (desktop only) */}
          <div className="hidden lg:block absolute top-[52px] start-[12%] end-[12%] h-px bg-neutral-200" aria-hidden="true" />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {steps.map((step, i) => (
              <div
                key={step.number}
                className="relative bg-white border border-neutral-200 rounded-xl p-5"
              >
                <div className="flex items-start justify-between mb-5">
                  <step.icon className="w-5 h-5 text-neutral-500" strokeWidth={1.5} />
                  <span className="w-7 h-7 rounded-full border border-neutral-300 text-neutral-600 text-xs font-mono flex items-center justify-center">
                    {step.number}
                  </span>
                </div>
                <h3 className="text-base font-medium text-neutral-900 mb-2">{step.title}</h3>
                <p className="text-sm text-neutral-500 leading-relaxed">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
