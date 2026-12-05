'use client';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info';
  className?: string;
}

// Quiet status labels. Colour only carries meaning: green done, amber in
// progress, red cancelled or failed, neutral for everything else.
const variants = {
  default: 'bg-neutral-100 text-neutral-700',
  info: 'bg-neutral-100 text-neutral-700',
  success: 'bg-brand-50 text-brand-700',
  warning: 'bg-amber-50 text-amber-800',
  danger: 'bg-red-50 text-red-700',
};

const dots = {
  default: 'bg-neutral-400',
  info: 'bg-neutral-400',
  success: 'bg-brand-600',
  warning: 'bg-amber-500',
  danger: 'bg-red-600',
};

export default function Badge({ children, variant = 'default', className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 h-6 px-2 rounded-md text-xs font-medium whitespace-nowrap ${variants[variant]} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dots[variant]}`} aria-hidden />
      {children}
    </span>
  );
}
