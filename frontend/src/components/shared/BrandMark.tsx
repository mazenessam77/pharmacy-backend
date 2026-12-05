/**
 * PharmaLink wordmark with a flat pharmacy cross, the sign that hangs outside
 * every pharmacy in Egypt. One solid colour, no gradient or glow.
 */
export default function BrandMark({
  className = '',
  tone = 'dark',
}: {
  className?: string;
  /** `light` for use on dark surfaces like the footer. */
  tone?: 'dark' | 'light';
}) {
  return (
    <span
      className={`inline-flex items-center gap-2 text-base font-semibold ${
        tone === 'light' ? 'text-white' : 'text-neutral-900'
      } ${className}`}
    >
      <svg viewBox="0 0 20 20" className={`w-5 h-5 shrink-0 ${tone === 'light' ? 'text-brand-400' : 'text-brand-600'}`} aria-hidden>
        <path
          fill="currentColor"
          d="M7.5 2.5A1.5 1.5 0 0 1 9 1h2a1.5 1.5 0 0 1 1.5 1.5v5h5A1.5 1.5 0 0 1 19 9v2a1.5 1.5 0 0 1-1.5 1.5h-5v5A1.5 1.5 0 0 1 11 19H9a1.5 1.5 0 0 1-1.5-1.5v-5h-5A1.5 1.5 0 0 1 1 11V9a1.5 1.5 0 0 1 1.5-1.5h5v-5Z"
        />
      </svg>
      PharmaLink
    </span>
  );
}
