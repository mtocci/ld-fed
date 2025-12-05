/**
 * Button Component
 *
 * Modern, accessible button with multiple variants and sizes.
 * Supports loading states, icons, and theme-aware styling.
 */

import { ButtonHTMLAttributes, forwardRef, ReactNode } from 'react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      loading = false,
      leftIcon,
      rightIcon,
      fullWidth = false,
      className = '',
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const baseClasses = `
      inline-flex items-center justify-center gap-2
      font-medium rounded-lg
      transition-all duration-200
      focus:outline-none focus:ring-2 focus:ring-offset-2
      focus:ring-offset-background
      disabled:cursor-not-allowed disabled:opacity-50
    `;

    const variantClasses = {
      primary: `
        bg-blue-600 hover:bg-blue-700 active:bg-blue-800
        text-white
        focus:ring-blue-500
        shadow-sm hover:shadow-md
      `,
      secondary: `
        bg-surface-elevated hover:bg-surface-hover
        text-text-primary
        border border-border
        focus:ring-primary-500
        shadow-sm hover:shadow
      `,
      outline: `
        bg-transparent hover:bg-surface-hover
        text-text-primary
        border border-border hover:border-primary-500
        focus:ring-primary-500
      `,
      ghost: `
        bg-transparent hover:bg-surface-hover
        text-text-secondary hover:text-text-primary
        focus:ring-primary-500
      `,
      danger: `
        bg-red-600 hover:bg-red-700 active:bg-red-800
        text-white
        focus:ring-red-500
        shadow-sm hover:shadow-md
      `,
    };

    const sizeClasses = {
      sm: 'px-3 py-1.5 text-sm',
      md: 'px-4 py-2 text-base',
      lg: 'px-6 py-3 text-lg',
    };

    const widthClasses = fullWidth ? 'w-full' : '';

    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        className={`
          ${baseClasses}
          ${variantClasses[variant]}
          ${sizeClasses[size]}
          ${widthClasses}
          ${className}
        `.replace(/\s+/g, ' ').trim()}
        disabled={isDisabled}
        {...props}
      >
        {loading ? (
          <>
            <svg
              className="animate-spin h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            <span>Loading...</span>
          </>
        ) : (
          <>
            {leftIcon && <span className="flex-shrink-0">{leftIcon}</span>}
            {children}
            {rightIcon && <span className="flex-shrink-0">{rightIcon}</span>}
          </>
        )}
      </button>
    );
  }
);

Button.displayName = 'Button';

export default Button;
