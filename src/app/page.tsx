'use client';

import { useFlags, useLDClient } from 'launchdarkly-react-client-sdk';
import BedrockDemo from '@/components/BedrockDemo';
import ThemeToggle from '@/components/ThemeToggle';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';

export default function Home() {
  const { welcomeMessage } = useFlags();
  const ldClient = useLDClient();

  return (
    <div className="min-h-screen bg-background">
      {/* Header with Theme Toggle */}
      <header className="sticky top-0 z-50 border-b border-border bg-surface/80 backdrop-blur-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-gradient-to-br from-blue-600 to-blue-700 text-white font-bold text-lg shadow-md">
                LD
              </div>
              <div>
                <h1 className="text-lg font-semibold text-text-primary">
                  LaunchDarkly FED
                </h1>
                <p className="text-xs text-text-tertiary">
                  Feature Flags + AWS Bedrock
                </p>
              </div>
            </div>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Hero Section */}
        <section className="text-center py-8 space-y-4">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary-50 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-800 rounded-full mb-4">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary-500 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary-600"></span>
            </span>
            <span className="text-sm font-medium text-primary-700 dark:text-primary-300">
              Federal Environment Ready
            </span>
          </div>

          <h2 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-text-primary">
            AI-Powered Feature Flags
          </h2>

          <p className="text-xl text-text-secondary max-w-2xl mx-auto">
            Experience dynamic AI model experimentation with LaunchDarkly feature flags
            and AWS Bedrock integration
          </p>
        </section>

        {/* Bedrock Demo Section */}
        <section>
          <BedrockDemo />
        </section>

        {/* LaunchDarkly Feature Flag Status */}
        <section className="max-w-2xl mx-auto">
          <Card variant="elevated" padding="lg">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-text-primary mb-1">
                  LaunchDarkly Connection Status
                </h3>
                <p className="text-sm text-text-secondary">
                  Real-time feature flag evaluation
                </p>
              </div>
              <Badge variant={ldClient ? 'success' : 'error'} rounded>
                {ldClient ? 'Connected' : 'Disconnected'}
              </Badge>
            </div>

            <div className="space-y-4">
              {/* Connection Status */}
              <div className="flex items-center gap-3 p-4 bg-background-secondary rounded-lg">
                <div className={`flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center ${
                  ldClient
                    ? 'bg-green-100 dark:bg-green-900/20 text-green-600 dark:text-green-400'
                    : 'bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400'
                }`}>
                  {ldClient ? (
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  )}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-text-primary">
                    {ldClient ? 'Connected to FED Environment' : 'Not Connected'}
                  </p>
                  <p className="text-xs text-text-tertiary">
                    {ldClient
                      ? 'Using .launchdarkly.us endpoints'
                      : 'Check your SDK configuration'}
                  </p>
                </div>
              </div>

              {/* Sample Flag Status */}
              <div className="flex items-center gap-3 p-4 bg-background-secondary rounded-lg">
                <div className={`flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center ${
                  welcomeMessage
                    ? 'bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
                    : 'bg-surface-elevated text-text-tertiary'
                }`}>
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9" />
                  </svg>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-text-primary">
                    Welcome Message Flag
                  </p>
                  <p className="text-xs text-text-tertiary">
                    {welcomeMessage ? 'Feature is enabled' : 'Feature is disabled'}
                  </p>
                </div>
                <Badge variant={welcomeMessage ? 'success' : 'default'} size="sm">
                  {welcomeMessage ? 'ON' : 'OFF'}
                </Badge>
              </div>
            </div>

            {/* Additional Info */}
            <div className="mt-6 pt-6 border-t border-border">
              <div className="flex items-center gap-2 text-xs text-text-tertiary">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>
                  Flags update in real-time via streaming connection
                </span>
              </div>
            </div>
          </Card>
        </section>

        {/* Footer */}
        <footer className="text-center py-8 text-sm text-text-tertiary">
          <p>
            Built with Next.js 16, LaunchDarkly, and AWS Bedrock
          </p>
          <p className="mt-1">
            Designed for Federal (FED) environments
          </p>
        </footer>
      </main>
    </div>
  );
}
