/**
 * Card Component
 *
 * Versatile container component with theme-aware styling.
 * Supports different variants including glassmorphism.
 */

import { HTMLAttributes, forwardRef, ReactNode } from 'react';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'elevated' | 'bordered' | 'glass';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  hover?: boolean;
  children: ReactNode;
}

const Card = forwardRef<HTMLDivElement, CardProps>(
  (
    {
      variant = 'default',
      padding = 'md',
      hover = false,
      className = '',
      children,
      ...props
    },
    ref
  ) => {
    const baseClasses = `
      rounded-xl
      transition-all duration-200
    `;

    const variantClasses = {
      default: `
        bg-surface
        border border-border
        shadow-sm
      `,
      elevated: `
        bg-surface-elevated
        border border-border
        shadow-md
      `,
      bordered: `
        bg-surface
        border-2 border-border
      `,
      glass: `
        glass
      `,
    };

    const paddingClasses = {
      none: '',
      sm: 'p-4',
      md: 'p-6',
      lg: 'p-8',
    };

    const hoverClasses = hover ? 'hover:shadow-lg hover:scale-[1.01] cursor-pointer' : '';

    return (
      <div
        ref={ref}
        className={`
          ${baseClasses}
          ${variantClasses[variant]}
          ${paddingClasses[padding]}
          ${hoverClasses}
          ${className}
        `.replace(/\s+/g, ' ').trim()}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = 'Card';

export default Card;
