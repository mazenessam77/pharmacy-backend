import { ReactNode } from 'react';
import { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}

/** The one empty state for lists: quiet icon, a title, one line, one action. */
export default function EmptyState({ icon: Icon, title, description, action, className = '' }: EmptyStateProps) {
  return (
    <div className={`card py-12 sm:py-16 px-5 text-center ${className}`}>
      {Icon && <Icon className="w-6 h-6 text-neutral-400 mx-auto mb-3" strokeWidth={1.5} aria-hidden />}
      <p className="text-sm font-medium text-neutral-900">{title}</p>
      {description && <p className="text-sm text-neutral-600 mt-1 max-w-sm mx-auto">{description}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
