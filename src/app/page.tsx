'use client';

import { useFlags, useLDClient } from 'launchdarkly-react-client-sdk';
import BedrockDemo from '@/components/BedrockDemo';

export default function Home() {
  const { welcomeMessage } = useFlags();
  const ldClient = useLDClient();

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto p-8 space-y-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-4">
            LaunchDarkly FED + AWS Bedrock
          </h1>
          <p className="text-xl text-gray-600">
            Feature Flags with AI-Powered Capabilities
          </p>
        </div>

        {/* Bedrock Demo Section */}
        <section>
          <BedrockDemo />
        </section>

        {/* LaunchDarkly Feature Flag Test */}
        <section className="max-w-md mx-auto">
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-lg font-semibold mb-4">LaunchDarkly Feature Flag Test</h2>
            <p className="text-gray-700 mb-2">
              <strong>Welcome Message Flag:</strong>
            </p>
            <p className="text-blue-600 bg-blue-50 p-3 rounded">
              {welcomeMessage ? 'Feature flag is ON! 🎉' : 'Feature flag is OFF'}
            </p>
            <p className="text-sm text-gray-500 mt-4">
              Client initialized: {ldClient ? '✓ Connected to FED' : '✗ Not connected'}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
