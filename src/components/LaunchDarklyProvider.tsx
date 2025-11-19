'use client';

import { LDProvider } from 'launchdarkly-react-client-sdk';
import { ReactNode } from 'react';

interface LaunchDarklyProviderProps {
  children: ReactNode;
}

export default function LaunchDarklyProvider({ children }: LaunchDarklyProviderProps) {
  return (
    <LDProvider
      clientSideID={process.env.NEXT_PUBLIC_LAUNCHDARKLY_CLIENT_ID || 'your-client-id-here'}
      options={{
        baseUrl: 'https://clientsdk.launchdarkly.us',
        streamUrl: 'https://clientstream.launchdarkly.us',
        eventsUrl: 'https://events.launchdarkly.us',
        streaming: true  // Enable real-time flag updates via streaming
      }}
      user={{
        key: 'anonymous-user',
        name: 'Anonymous User',
        email: 'anonymous@example.com'
      }}
    >
      {children}
    </LDProvider>
  );
}