import { cn } from '@/lib/utils';

/**
 * Inline SVG mark — a stylised "library + signal" glyph in the brand
 * electric blue. Drawn as React (not loaded from disk) so it inherits the
 * font colour and works with the dark-mode toggle without flicker.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn('size-8 text-brand', className)}
    >
      <title>RAG Education brand mark</title>
      <rect x="2" y="2" width="28" height="28" rx="8" fill="currentColor" fillOpacity="0.1" />
      <rect x="2" y="2" width="28" height="28" rx="8" stroke="currentColor" strokeOpacity="0.45" />
      <rect x="8" y="8" width="3" height="16" rx="1" fill="currentColor" />
      <rect x="13" y="11" width="3" height="13" rx="1" fill="currentColor" fillOpacity="0.7" />
      <rect x="18" y="14" width="3" height="10" rx="1" fill="currentColor" fillOpacity="0.5" />
      <circle cx="24" cy="9" r="2.25" fill="currentColor" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'select-none text-[1.05rem] font-semibold tracking-tight text-foreground',
        className,
      )}
    >
      RAG <span className="text-gradient-brand">Education</span>
    </span>
  );
}
