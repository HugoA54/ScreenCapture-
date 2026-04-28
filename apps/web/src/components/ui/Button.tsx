import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
type Size = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  iconLeft?: ReactNode;
  iconRight?: ReactNode;
  fullWidth?: boolean;
}

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-lime-500 text-ink-950 hover:bg-lime-400 active:bg-lime-600 shadow-glow disabled:bg-lime-500/40 disabled:text-ink-950/60 disabled:shadow-none',
  secondary:
    'bg-ink-800 text-ink-100 border border-ink-700 hover:border-ink-500 hover:bg-ink-700',
  ghost: 'bg-transparent text-ink-200 hover:bg-ink-800/80 hover:text-ink-100',
  outline:
    'bg-transparent text-ink-100 border border-ink-700 hover:border-accent hover:text-lime-400',
  danger: 'bg-red-500/90 text-white hover:bg-red-500 active:bg-red-600',
};

const SIZES: Record<Size, string> = {
  sm: 'h-8 px-3 text-xs rounded-md',
  md: 'h-10 px-4 text-sm rounded-lg',
  lg: 'h-12 px-6 text-sm rounded-lg',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading, iconLeft, iconRight, fullWidth, className, children, disabled, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-semibold tracking-tight',
        'transition-all duration-150 will-change-transform',
        'disabled:cursor-not-allowed disabled:opacity-70',
        'active:translate-y-px',
        VARIANTS[variant],
        SIZES[size],
        fullWidth && 'w-full',
        className,
      )}
      {...rest}
    >
      {loading ? (
        <span
          className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden="true"
        />
      ) : (
        iconLeft
      )}
      <span>{children}</span>
      {!loading && iconRight}
    </button>
  );
});
