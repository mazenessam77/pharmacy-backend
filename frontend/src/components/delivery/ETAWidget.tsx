'use client';

import { memo } from 'react';
import { Bike, Navigation } from 'lucide-react';
import type { DeliveryEta, DeliveryStatus } from '@/types/delivery';
import { formatEta, formatDistance } from './steps';

function ETAWidgetBase({ eta, status }: { eta: DeliveryEta | null; status: DeliveryStatus }) {
  const arrived = status === 'delivered';
  const calculating = !eta && !arrived;

  return (
    <div className="card p-5 flex items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="text-sm text-neutral-600">{arrived ? 'Delivered' : 'Estimated arrival'}</p>
        <p className={`mt-1 text-3xl font-medium figure leading-none ${arrived ? 'text-brand-700' : 'text-neutral-900'}`}>
          {arrived ? 'Arrived' : calculating ? 'Calculating…' : formatEta(eta?.seconds)}
        </p>
        {!arrived && (
          <p className="text-xs text-neutral-500 mt-2 flex items-center gap-1.5">
            <Navigation className="w-3.5 h-3.5" />
            <span className="tabular-nums">{eta ? `${formatDistance(eta.distanceM)} remaining` : 'Updating route…'}</span>
          </p>
        )}
      </div>
      <div className="w-12 h-12 rounded-full bg-brand-50 text-brand-700 flex items-center justify-center shrink-0">
        <Bike className="w-5 h-5" strokeWidth={1.75} />
      </div>
    </div>
  );
}

export const ETAWidget = memo(ETAWidgetBase);
