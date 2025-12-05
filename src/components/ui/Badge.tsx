/**
 * Badge Component
 *
 * Compact label component for status indicators, tags, and counts.
 * Supports various colors and sizes with theme awareness.
 */

import { HTMLAttributes, ReactNode } from 'react';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warning' | 'error' | 'info';
  size?: 'sm' | 'md' | 'lg';
  rounded?: boolean;
  children: ReactNode;
}

export default function Badge({
  variant = 'default',
  size = 'md',
  rounded = false,
  className = '',
  children,
  ...props
}: BadgeProps) {
  const baseClasses = `
    inline-flex items-center justify-center
    font-medium
    transition-colors duration-200
  `;

  const variantClasses = {
    default: `
      bg-surface-elevated text-text-primary
      border border-border
    `,
    success: `
      bg-green-100 text-green-800
      border border-green-200
      dark:bg-green-900/20 dark:text-green-400
      dark:border-green-800
    `,
    warning: `
      bg-yellow-100 text-yellow-800
      border border-yellow-200
      dark:bg-yellow-900/20 dark:text-yellow-400
      dark:border-yellow-800
    `,
    error: `
      bg-red-100 text-red-800
      border border-red-200
      dark:bg-red-900/20 dark:text-red-400
      dark:border-red-800
    `,
    info: `
      bg-blue-100 text-blue-800
      border border-blue-200
      dark:bg-blue-900/20 dark:text-blue-400
      dark:border-blue-800
    `,
  };

  const sizeClasses = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-2.5 py-1 text-sm',
    lg: 'px-3 py-1.5 text-base',
  };

  const roundedClasses = rounded ? 'rounded-full' : 'rounded-md';

  return (
    <span
      className={`
        ${baseClasses}
        ${variantClasses[variant]}
        ${sizeClasses[size]}
        ${roundedClasses}
        ${className}
      `.replace(/\s+/g, ' ').trim()}
      {...props}
    >
      {children}
    </span>
  );
}
