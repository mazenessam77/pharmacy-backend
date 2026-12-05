'use client';

import { MapPin, Zap, MessageSquare, Camera, Star, Truck, Shield, Bell } from 'lucide-react';

const features = [
  { icon: MapPin,        title: 'Search near you',    description: 'Find pharmacies within a radius you choose, from 1 to 10 km.' },
  { icon: Zap,           title: 'Live status',     description: 'Each step of your order shows up as it happens, from offer to delivery.' },
  { icon: MessageSquare, title: 'Chat with the pharmacist',           description: 'Ask about a substitute or a dose before you confirm the order.' },
  { icon: Camera,        title: 'Prescription photos', description: 'Upload a photo of your prescription. The pharmacist reads it and prices the order.' },
  { icon: Star,          title: 'Reviews',     description: 'Rate pharmacies and read reviews to make informed decisions.' },
  { icon: Truck,         title: 'Delivery tracking',     description: 'See the courier on the map and the time left until arrival.' },
  { icon: Shield,        title: 'Private by default',       description: 'Prescription images are only shown to the pharmacies you send an order to.' },
  { icon: Bell,          title: 'Notifications',   description: 'Push notifications for order updates, new offers, and messages.' },
];


export default function FeaturesSection() {
  return (
    <section id="features" className="py-20 lg:py-24 bg-neutral-50">
      <div className="max-w-7xl mx-auto px-6 lg:px-12">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-sm text-neutral-500 mb-3">
            Features
          </p>
          <h2 className="text-3xl sm:text-4xl font-medium text-neutral-900 leading-[1.12] tracking-tight mb-4">
            What you can do on PharmaLink
          </h2>
          <p className="text-base text-neutral-600 leading-relaxed">
            Find medicines, compare what pharmacies offer, and follow the order to your door.
          </p>
        </div>

        <div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
        >
          {features.map((feature) => (
            <div
              key={feature.title}
              className="bg-white border border-neutral-200 rounded-xl p-5"
            >
              <feature.icon className="w-5 h-5 mb-4 text-neutral-500" strokeWidth={1.5} />
              <h3 className="text-base font-medium text-neutral-900 mb-2">{feature.title}</h3>
              <p className="text-sm text-neutral-500 leading-relaxed">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
