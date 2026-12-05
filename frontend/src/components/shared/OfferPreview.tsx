import MedicineIcon from './MedicineIcon';

/**
 * A static picture of what PharmaLink does: one patient request and the offers
 * nearby pharmacies sent back, set like printed price labels. Used on the
 * landing hero and the sign-in panel. Illustrative data, not live.
 */
const REQUEST = [
  { name: 'Augmentin 1g', qty: 2 },
  { name: 'Panadol Extra', qty: 1 },
];

const OFFERS = [
  { pharmacy: 'Al Shifa Pharmacy', distance: '1.2 km', eta: '35 min', total: '352.00', note: 'All items in stock', chosen: true },
  { pharmacy: 'Nile Pharmacy', distance: '2.4 km', eta: '50 min', total: '360.00', note: 'All items in stock' },
  { pharmacy: 'Rahma Pharmacy', distance: '0.8 km', eta: '25 min', total: '304.00', note: 'Panadol Extra out of stock', partial: true },
];

export default function OfferPreview({ className = '' }: { className?: string }) {
  return (
    <div
      dir="ltr"
      className={`w-full max-w-md rounded-2xl bg-white border border-neutral-200 shadow-[0_8px_24px_rgba(0,0,0,0.06)] overflow-hidden ${className}`}
      aria-label="Example: a medicine request and three pharmacy offers"
      role="img"
    >
      {/* The request */}
      <div className="px-5 pt-5 pb-4 border-b border-neutral-200">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-neutral-900">Your request</p>
          <p className="text-xs text-neutral-500 font-mono">#RX-2417 · Nasr City</p>
        </div>
        <ul className="mt-3 space-y-2">
          {REQUEST.map((m) => (
            <li key={m.name} className="flex items-center gap-3">
              <MedicineIcon name={m.name} size="sm" />
              <span className="flex-1 text-sm text-neutral-800">{m.name}</span>
              <span className="text-xs text-neutral-500 font-mono tabular-nums">×{m.qty}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* The offers, like dispensing labels */}
      <div className="p-3 bg-neutral-50 space-y-2">
        <p className="px-2 pt-1 text-xs text-neutral-500">3 pharmacies replied</p>
        {OFFERS.map((o) => (
          <div
            key={o.pharmacy}
            className={`rounded-xl bg-white px-4 py-3 border ${
              o.chosen ? 'border-brand-600 ring-1 ring-brand-600' : 'border-neutral-200'
            }`}
          >
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-sm font-medium text-neutral-900 truncate">{o.pharmacy}</p>
              <p className={`font-mono tabular-nums text-sm ${o.chosen ? 'text-brand-700 font-medium' : 'text-neutral-900'}`}>
                {o.total} <span className="text-neutral-500 font-normal">EGP</span>
              </p>
            </div>
            <div className="mt-1 flex items-center justify-between gap-3 text-xs">
              <p className={o.partial ? 'text-amber-700' : 'text-neutral-500'}>{o.note}</p>
              <p className="font-mono tabular-nums text-neutral-500 shrink-0">
                {o.distance} · {o.eta}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
