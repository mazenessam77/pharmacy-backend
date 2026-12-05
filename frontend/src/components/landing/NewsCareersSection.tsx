import Link from 'next/link';
import { ArrowRight, Inbox, FileImage, MessageCircle, Truck } from 'lucide-react';

// What a pharmacy does on PharmaLink, as it works in the pharmacy dashboard.
const steps = [
  { icon: Inbox, title: 'Requests from your area', text: 'Patient requests in your governorate arrive while your pharmacy is marked open.' },
  { icon: FileImage, title: 'Prescription images', text: 'Read the prescription photo attached to an order before you price it.' },
  { icon: MessageCircle, title: 'Price and reply', text: 'Send a price for what you have in stock, and chat with the patient if something is missing.' },
  { icon: Truck, title: 'Prepare and deliver', text: 'Move the order through preparing and out for delivery. The patient sees each step.' },
];

export default function NewsCareersSection() {
  return (
    <section id="news" className="py-20 lg:py-24 bg-white">
      <div className="max-w-7xl mx-auto px-6 lg:px-12 grid lg:grid-cols-[2fr_3fr] gap-10 lg:gap-16 items-start">
        <div>
          <p className="text-sm text-neutral-500 mb-3">For pharmacies</p>
          <h2 className="text-3xl sm:text-4xl font-medium text-neutral-900 leading-[1.12] tracking-tight">
            Receive requests from patients near your pharmacy
          </h2>
          <p className="mt-4 text-base text-neutral-600 max-w-md">
            Register your pharmacy, and once it is verified you start receiving requests from your governorate.
          </p>
          <Link
            href="/register"
            className="mt-8 inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg border border-neutral-300 bg-white text-neutral-900 text-sm font-medium hover:bg-neutral-50 hover:border-neutral-400 transition-colors"
          >
            Register your pharmacy
            <ArrowRight className="w-4 h-4 icon-directional" />
          </Link>
        </div>

        <ol className="grid sm:grid-cols-2 gap-px bg-neutral-200 border border-neutral-200 rounded-xl overflow-hidden">
          {steps.map((s, i) => (
            <li key={s.title} className="bg-white p-5">
              <div className="flex items-center justify-between mb-4">
                <s.icon className="w-5 h-5 text-neutral-500" strokeWidth={1.5} />
                <span className="text-xs text-neutral-500 font-mono tabular-nums">0{i + 1}</span>
              </div>
              <p className="text-base font-medium text-neutral-900">{s.title}</p>
              <p className="mt-1 text-sm text-neutral-600">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
