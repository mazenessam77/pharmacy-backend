'use client';

export interface FilterOption<T extends string = string> {
  value: T;
  label: string;
}

interface FilterTabsProps<T extends string> {
  options: FilterOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Accessible name for the group, e.g. "Filter orders by status". */
  label: string;
  className?: string;
}

/**
 * One row of filters. On phones it scrolls sideways instead of wrapping into
 * a tall block, and bleeds to the screen edge so the scroll is discoverable.
 */
export default function FilterTabs<T extends string>({ options, value, onChange, label, className = '' }: FilterTabsProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className={`-mx-4 px-4 sm:mx-0 sm:px-0 flex gap-1.5 overflow-x-auto no-scrollbar ${className}`}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            aria-pressed={active}
            className={`shrink-0 h-9 px-3 rounded-lg border text-sm whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/40 ${
              active
                ? 'bg-neutral-900 border-neutral-900 text-white'
                : 'bg-white border-neutral-200 text-neutral-600 hover:border-neutral-300 hover:text-neutral-900'
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
