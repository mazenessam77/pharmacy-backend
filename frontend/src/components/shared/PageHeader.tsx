import { ReactNode } from 'react';

interface PageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  /** One primary action, optionally one secondary, placed at the end. */
  actions?: ReactNode;
  className?: string;
}

/** The one page header for app screens: title, a short description, actions. */
export default function PageHeader({ title, description, actions, className = '' }: PageHeaderProps) {
  return (
    <header className={`flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-8 ${className}`}>
      <div className="min-w-0">
        <h1 className="page-title">{title}</h1>
        {description && <p className="mt-2 text-sm text-neutral-600 max-w-xl">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </header>
  );
}

/** Link styled as the primary button, for header actions that navigate. */
export const primaryLinkClass =
  'inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-brand-600 text-white text-sm font-medium hover:bg-brand-700 active:scale-[0.98] transition-[background-color,transform]';
/** Link styled as the secondary (outline) button. */
export const secondaryLinkClass =
  'inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg border border-neutral-300 bg-white text-neutral-900 text-sm font-medium hover:bg-neutral-50 hover:border-neutral-400 transition-colors';
