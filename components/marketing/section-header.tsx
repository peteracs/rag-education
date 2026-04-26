import { cn } from '@/lib/utils';

type SectionHeaderProps = {
  eyebrow?: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  align?: 'left' | 'center';
  className?: string;
};

export function SectionHeader({
  eyebrow,
  title,
  subtitle,
  align = 'left',
  className,
}: SectionHeaderProps) {
  return (
    <div
      className={cn(
        'mx-auto flex w-full max-w-3xl flex-col gap-3',
        align === 'center' ? 'text-center items-center' : 'text-left items-start',
        className,
      )}
    >
      {eyebrow ? (
        <span
          className={cn(
            'inline-flex items-center gap-2 rounded-full border border-brand/25 bg-brand/10 px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-brand',
          )}
        >
          {eyebrow}
        </span>
      ) : null}
      <h2 className="text-balance text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl">
        {title}
      </h2>
      {subtitle ? (
        <p className="text-pretty text-base leading-relaxed text-muted-foreground sm:text-[1.05rem]">
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}
