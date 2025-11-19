'use client';

/**
 * Bedrock Demo Component
 *
 * Interactive demo for testing AWS Bedrock integration with SSO authentication.
 * Demonstrates the full flow from client-side UI to server-side Bedrock invocation.
 */

import { useState, useEffect } from 'react';
import { useBedrock } from '@/hooks/useBedrock';

export default function BedrockDemo() {
  const { invokeModel, checkHealth, loading, error, response } = useBedrock();
  const [prompt, setPrompt] = useState('');
  const [healthStatus, setHealthStatus] = useState<any>(null);
  const [healthChecking, setHealthChecking] = useState(false);

  // Check health on mount
  useEffect(() => {
    async function checkBedrockHealth() {
      setHealthChecking(true);
      try {
        const status = await checkHealth();
        setHealthStatus(status);
      } catch (err) {
        console.error('Health check failed:', err);
      } finally {
        setHealthChecking(false);
      }
    }
    checkBedrockHealth();
  }, [checkHealth]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;

    try {
      await invokeModel({
        prompt: prompt.trim(),
        modelId: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
        maxTokens: 1024,
        temperature: 0.7,
      });
    } catch (err) {
      console.error('Invocation failed:', err);
    }
  };

  const handleClear = () => {
    setPrompt('');
  };

  return (
    <div className="w-full max-w-4xl mx-auto p-6 space-y-6">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
        <h2 className="text-2xl font-bold mb-4 text-gray-900 dark:text-white">
          AWS Bedrock Demo
        </h2>

        {/* Health Status */}
        <div className="mb-6">
          <h3 className="text-lg font-semibold mb-2 text-gray-800 dark:text-gray-200">
            Connection Status
          </h3>
          {healthChecking ? (
            <div className="text-sm text-gray-600 dark:text-gray-400">
              Checking configuration...
            </div>
          ) : healthStatus ? (
            <div className={`p-4 rounded-lg ${
              healthStatus.configured
                ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'
                : 'bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800'
            }`}>
              <div className="flex items-start gap-2">
                <span className="text-2xl">
                  {healthStatus.configured ? '✅' : '⚠️'}
                </span>
                <div className="flex-1">
                  <p className={`font-medium ${
                    healthStatus.configured
                      ? 'text-green-800 dark:text-green-300'
                      : 'text-yellow-800 dark:text-yellow-300'
                  }`}>
                    {healthStatus.message}
                  </p>
                  {healthStatus.configured && (
                    <div className="mt-2 text-sm text-gray-700 dark:text-gray-300">
                      <p><strong>Provider:</strong> {healthStatus.provider}</p>
                      <p><strong>Model:</strong> {healthStatus.defaultModel}</p>
                      <p><strong>Region:</strong> {healthStatus.region}</p>
                      <p><strong>Account:</strong> {healthStatus.account}</p>
                      <p><strong>User:</strong> {healthStatus.user}</p>
                    </div>
                  )}
                  {healthStatus.error && (
                    <p className="mt-2 text-sm text-red-600 dark:text-red-400">
                      {healthStatus.error}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {/* Chat Interface */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="prompt" className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
              Enter your prompt
            </label>
            <textarea
              id="prompt"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ask me anything... (e.g., What is reinforcement learning?)"
              rows={4}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg
                       focus:ring-2 focus:ring-blue-500 focus:border-transparent
                       bg-white dark:bg-gray-700 text-gray-900 dark:text-white
                       placeholder-gray-500 dark:placeholder-gray-400"
              disabled={loading || !healthStatus?.configured}
            />
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={loading || !prompt.trim() || !healthStatus?.configured}
              className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400
                       text-white font-medium py-2 px-4 rounded-lg
                       transition-colors duration-200
                       disabled:cursor-not-allowed"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Invoking Bedrock...
                </span>
              ) : (
                'Send to Bedrock'
              )}
            </button>
            <button
              type="button"
              onClick={handleClear}
              disabled={loading}
              className="bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600
                       text-gray-800 dark:text-gray-200 font-medium py-2 px-4 rounded-lg
                       transition-colors duration-200
                       disabled:cursor-not-allowed"
            >
              Clear
            </button>
          </div>
        </form>

        {/* Error Display */}
        {error && (
          <div className="mt-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <div className="flex items-start gap-2">
              <span className="text-red-600 dark:text-red-400 text-xl">⚠️</span>
              <div className="flex-1">
                <p className="font-medium text-red-800 dark:text-red-300">Error</p>
                <p className="text-sm text-red-700 dark:text-red-400 mt-1">{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* Response Display */}
        {response && (
          <div className="mt-6 space-y-4">
            <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
              <h3 className="text-lg font-semibold mb-3 text-gray-800 dark:text-gray-200">
                Response
              </h3>
              <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4">
                <p className="text-gray-800 dark:text-gray-200 whitespace-pre-wrap">
                  {response.content}
                </p>
              </div>
            </div>

            {/* Metadata */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-3">
                <p className="text-blue-600 dark:text-blue-400 font-medium">Model</p>
                <p className="text-blue-800 dark:text-blue-300 mt-1 break-all">
                  {response.modelId.split('.').pop()?.split('-').slice(0, 3).join('-')}
                </p>
              </div>
              <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-3">
                <p className="text-green-600 dark:text-green-400 font-medium">Input Tokens</p>
                <p className="text-green-800 dark:text-green-300 mt-1 text-lg font-semibold">
                  {response.usage.inputTokens.toLocaleString()}
                </p>
              </div>
              <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg p-3">
                <p className="text-purple-600 dark:text-purple-400 font-medium">Output Tokens</p>
                <p className="text-purple-800 dark:text-purple-300 mt-1 text-lg font-semibold">
                  {response.usage.outputTokens.toLocaleString()}
                </p>
              </div>
              <div className="bg-orange-50 dark:bg-orange-900/20 rounded-lg p-3">
                <p className="text-orange-600 dark:text-orange-400 font-medium">Duration</p>
                <p className="text-orange-800 dark:text-orange-300 mt-1 text-lg font-semibold">
                  {response.durationMs ? `${(response.durationMs / 1000).toFixed(2)}s` : 'N/A'}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Setup Instructions */}
      {!healthStatus?.configured && (
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-6">
          <h3 className="text-lg font-semibold mb-3 text-blue-900 dark:text-blue-300">
            Setup Instructions
          </h3>
          <ol className="list-decimal list-inside space-y-2 text-sm text-blue-800 dark:text-blue-400">
            <li>Copy <code className="bg-blue-100 dark:bg-blue-900 px-2 py-1 rounded">.env.local.example</code> to <code className="bg-blue-100 dark:bg-blue-900 px-2 py-1 rounded">.env.local</code></li>
            <li>Set <code className="bg-blue-100 dark:bg-blue-900 px-2 py-1 rounded">AUTH_METHOD=sso</code></li>
            <li>Configure <code className="bg-blue-100 dark:bg-blue-900 px-2 py-1 rounded">AWS_REGION</code> and optional <code className="bg-blue-100 dark:bg-blue-900 px-2 py-1 rounded">AWS_PROFILE</code></li>
            <li>Run <code className="bg-blue-100 dark:bg-blue-900 px-2 py-1 rounded">aws sso login</code> (or <code className="bg-blue-100 dark:bg-blue-900 px-2 py-1 rounded">aws sso login --profile your-profile</code>)</li>
            <li>Restart the development server</li>
          </ol>
        </div>
      )}
    </div>
  );
}
