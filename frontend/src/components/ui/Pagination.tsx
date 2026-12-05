'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  page: number;
  pages: number;
  onChange: (page: number) => void;
  className?: string;
}

/** Pages to show: first, last, and a window around the current one. */
function pageList(page: number, pages: number): (number | 'gap')[] {
  const keep = new Set([1, pages, page - 1, page, page + 1].filter((p) => p >= 1 && p <= pages));
  const out: (number | 'gap')[] = [];
  let prev = 0;
  for (const p of Array.from(keep).sort((a, b) => a - b)) {
    if (p - prev > 1) out.push('gap');
    out.push(p);
    prev = p;
  }
  return out;
}

const btn =
  'inline-flex items-center justify-center min-w-10 h-10 sm:min-w-9 sm:h-9 px-2 rounded-lg text-sm tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/40 disabled:opacity-40 disabled:pointer-events-none';

export default function Pagination({ page, pages, onChange, className = '' }: PaginationProps) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pagination" className={`flex items-center justify-center gap-1 mt-8 ${className}`}>
      <button
        type="button"
        className={`${btn} text-neutral-600 hover:bg-neutral-100`}
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        aria-label="Previous page"
      >
        <ChevronLeft className="w-4 h-4 icon-directional" />
      </button>
      {pageList(page, pages).map((p, i) =>
        p === 'gap' ? (
          <span key={`gap-${i}`} className="px-1 text-sm text-neutral-400" aria-hidden>
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            aria-current={p === page ? 'page' : undefined}
            className={`${btn} ${p === page ? 'bg-neutral-900 text-white' : 'text-neutral-600 hover:bg-neutral-100'}`}
          >
            {p}
          </button>
        ),
      )}
      <button
        type="button"
        className={`${btn} text-neutral-600 hover:bg-neutral-100`}
        onClick={() => onChange(page + 1)}
        disabled={page >= pages}
        aria-label="Next page"
      >
        <ChevronRight className="w-4 h-4 icon-directional" />
      </button>
    </nav>
  );
}
