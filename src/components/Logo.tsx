import { cn } from '@/lib/utils';

interface LogoProps {
  variant?: 'light' | 'dark';
  className?: string;
}

export function Logo({ variant = 'light', className }: LogoProps) {
  const isDark = variant === 'dark';
  const crownColor = isDark ? '#C5AE74' : '#B59653';
  const textColor = isDark ? 'text-white' : 'text-[#0B1B34]';

  return (
    <div className={cn('inline-flex flex-col items-center', className)}>
      <div className="flex w-full items-center gap-2.5">
        <span
          className="h-[1.5px] flex-1 min-w-[20px]"
          style={{ backgroundColor: crownColor }}
        />
        <svg
          viewBox="0 0 52 28"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-5 w-9 shrink-0"
          aria-hidden="true"
        >
          <path
            d="M8 25L4 5L16.5 15L26 3L35.5 15L48 5L44 25H8Z"
            stroke={crownColor}
            strokeWidth="2.4"
            strokeLinejoin="miter"
          />
        </svg>
        <span
          className="h-[1.5px] flex-1 min-w-[20px]"
          style={{ backgroundColor: crownColor }}
        />
      </div>

      <div className={cn('mt-0.5 text-center font-serif leading-tight', textColor)}>
        <div className="text-sm font-medium tracking-[0.14em] uppercase sm:text-base">
          Cabeceiras
        </div>
        <div className="text-xs font-medium tracking-[0.16em] uppercase sm:text-sm">
          Top Sul
        </div>
      </div>
    </div>
  );
}
