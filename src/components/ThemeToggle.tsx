'use client';

/**
 * ThemeToggle Component
 *
 * Elegant button for toggling between light and dark themes.
 * Features smooth icon transitions and accessibility support.
 */

import { useTheme } from './ThemeProvider';

interface ThemeToggleProps {
  className?: string;
  variant?: 'icon' | 'button';
  showLabel?: boolean;
}

export default function ThemeToggle({
  className = '',
  variant = 'icon',
  showLabel = false,
}: ThemeToggleProps) {
  const { resolvedTheme, toggleTheme } = useTheme();

  const isDark = resolvedTheme === 'dark';

  const baseClasses = `
    relative inline-flex items-center justify-center
    transition-all duration-200
    focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2
    focus:ring-offset-background
  `;

  const variantClasses = {
    icon: `
      h-10 w-10 rounded-lg
      bg-secondary-100 hover:bg-secondary-200
      dark:bg-secondary-800 dark:hover:bg-secondary-700
      text-secondary-700 dark:text-secondary-200
    `,
    button: `
      px-4 py-2 rounded-lg
      bg-secondary-100 hover:bg-secondary-200
      dark:bg-secondary-800 dark:hover:bg-secondary-700
      text-secondary-700 dark:text-secondary-200
      font-medium text-sm
    `,
  };

  return (
    <button
      onClick={toggleTheme}
      className={`${baseClasses} ${variantClasses[variant]} ${className}`}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      type="button"
    >
      {/* Sun Icon (Light Mode) */}
      <svg
        className={`
          absolute h-5 w-5 transition-all duration-300
          ${isDark ? 'rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100'}
        `}
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2" />
        <path d="M12 20v2" />
        <path d="m4.93 4.93 1.41 1.41" />
        <path d="m17.66 17.66 1.41 1.41" />
        <path d="M2 12h2" />
        <path d="M20 12h2" />
        <path d="m6.34 17.66-1.41 1.41" />
        <path d="m19.07 4.93-1.41 1.41" />
      </svg>

      {/* Moon Icon (Dark Mode) */}
      <svg
        className={`
          absolute h-5 w-5 transition-all duration-300
          ${isDark ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0'}
        `}
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z"
        />
      </svg>

      {/* Optional Label */}
      {showLabel && (
        <span className="ml-2">
          {isDark ? 'Light' : 'Dark'}
        </span>
      )}
    </button>
  );
}
