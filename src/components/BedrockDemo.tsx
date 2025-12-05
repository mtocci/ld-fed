'use client';

/**
 * Bedrock Demo Component
 *
 * Interactive chat demo for testing AWS Bedrock integration with SSO authentication.
 * Features modern UI with theme support, chat bubbles, and real-time AI config updates.
 */

import { useState, useEffect, useRef } from 'react';
import { useBedrock, BedrockHealthStatus } from '@/hooks/useBedrock';
import { AIConfig } from '@/lib/launchdarkly/server';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  modelId?: string;
  usage?: {
    inputTokens: number;
    outputTokens: number;
  };
  durationMs?: number;
}

export default function BedrockDemo() {
  const { invokeModel, checkHealth, loading, error } = useBedrock();
  const [prompt, setPrompt] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [healthStatus, setHealthStatus] = useState<BedrockHealthStatus | null>(null);
  const [healthChecking, setHealthChecking] = useState(false);
  const [aiConfig, setAiConfig] = useState<AIConfig | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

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

  // Listen for real-time AI config changes from the server
  useEffect(() => {
    const eventSource = new EventSource('/api/config-stream');

    eventSource.onmessage = event => {
      try {
        const newConfig = JSON.parse(event.data);
        console.log('Received new AI config from server:', newConfig);
        setAiConfig(newConfig);
      } catch (err) {
        console.error('Failed to parse AI config from SSE:', err);
      }
    };

    eventSource.onerror = error => {
      console.error('EventSource failed:', error);
    };

    return () => {
      console.log('Closing EventSource connection.');
      eventSource.close();
    };
  }, []);

  const handleSend = async () => {
    if (!prompt.trim() || !aiConfig?.enabled || loading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: prompt.trim(),
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setPrompt('');

    try {
      const response = await invokeModel({
        prompt: userMessage.content,
        modelId:
          aiConfig.model?.name ??
          'anthropic.claude-3-5-sonnet-20241022-v2:0',
        maxTokens: 1024,
        temperature: 0.7,
      });

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response.content,
        timestamp: new Date(),
        modelId: response.modelId,
        usage: response.usage,
        durationMs: response.durationMs,
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (err) {
      console.error('Invocation failed:', err);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSend();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Ctrl+Enter or Cmd+Enter to send
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSend();
    }
  };

  const handleClear = () => {
    setMessages([]);
    setPrompt('');
  };

  const isTextareaDisabled =
    loading || !healthStatus?.configured || !aiConfig?.enabled;
  const isSendDisabled = isTextareaDisabled || !prompt.trim();

  // Get model display name
  const getModelDisplayName = (modelId?: string) => {
    if (!modelId) return 'Unknown';
    const parts = modelId.split('.');
    const modelName = parts[parts.length - 1];
    return modelName.split(':')[0];
  };

  return (
    <div className="w-full max-w-5xl mx-auto">
      <Card variant="elevated" padding="none" className="overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-border bg-gradient-to-r from-surface to-surface-elevated">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-2xl font-bold text-text-primary mb-2">
                AWS Bedrock Chat
              </h2>
              <p className="text-sm text-text-secondary">
                Interact with AI models dynamically controlled by LaunchDarkly
              </p>
            </div>
            {aiConfig && aiConfig.enabled && (
              <Badge variant="info" size="md">
                {getModelDisplayName(aiConfig.model?.name)}
              </Badge>
            )}
          </div>

          {/* Health Status */}
          <div className="mt-4">
            {healthChecking ? (
              <div className="flex items-center gap-2 text-sm text-text-secondary">
                <div className="animate-spin h-4 w-4 border-2 border-primary-500 border-t-transparent rounded-full" />
                <span>Checking configuration...</span>
              </div>
            ) : healthStatus ? (
              <div
                className={`
                  p-4 rounded-lg text-sm border
                  ${
                    healthStatus.configured
                      ? 'bg-success-50 dark:bg-success-900/40 border-success-200 dark:border-success-700/50'
                      : 'bg-warning-50 dark:bg-warning-900/40 border-warning-200 dark:border-warning-700/50'
                  }
                `}
              >
                <div className="flex items-center gap-3">
                  <div className={`flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center ${
                    healthStatus.configured
                      ? 'bg-success-100 dark:bg-success-800/60 text-success-600 dark:text-success-200'
                      : 'bg-warning-100 dark:bg-warning-800/60 text-warning-600 dark:text-warning-200'
                  }`}>
                    {healthStatus.configured ? (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                    )}
                  </div>
                  <div className="flex-1">
                    <p className={`font-medium ${
                      healthStatus.configured
                        ? 'text-success-800 dark:text-success-100'
                        : 'text-warning-800 dark:text-warning-100'
                    }`}>
                      {healthStatus.message}
                    </p>
                    {aiConfig && aiConfig.enabled && (
                      <p className={`text-xs mt-1 ${
                        healthStatus.configured
                          ? 'text-success-700 dark:text-success-200'
                          : 'text-warning-700 dark:text-warning-200'
                      }`}>
                        Using model: {aiConfig.model?.name?.split('.').pop()?.split(':')[0]}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {/* Chat Messages */}
        <div className="h-[500px] overflow-y-auto p-6 space-y-4 bg-background-secondary">
          {messages.length === 0 ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center space-y-4">
                <div className="w-16 h-16 mx-auto bg-surface-elevated rounded-2xl flex items-center justify-center">
                  <svg className="w-8 h-8 text-text-tertiary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                  </svg>
                </div>
                <div>
                  <p className="text-lg font-medium text-text-primary mb-2">
                    Start a conversation
                  </p>
                  <p className="text-sm text-text-secondary">
                    Type your message below and press{' '}
                    <kbd>Ctrl+Enter</kbd> to send
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <>
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}
                >
                  <div
                    className={`
                      max-w-[80%] rounded-2xl px-4 py-3 shadow-sm
                      ${
                        message.role === 'user'
                          ? 'bg-blue-600 text-white rounded-br-sm'
                          : 'bg-surface border border-border text-text-primary rounded-bl-sm'
                      }
                    `}
                  >
                    <div className="whitespace-pre-wrap break-words">
                      {message.content}
                    </div>
                    {message.role === 'assistant' && message.usage && (
                      <div className="mt-3 pt-3 border-t border-border/50 flex items-center gap-4 text-xs text-text-tertiary">
                        <div className="flex items-center gap-1">
                          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16l-4-4m0 0l4-4m-4 4h18" />
                          </svg>
                          <span>{message.usage.inputTokens}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                          </svg>
                          <span>{message.usage.outputTokens}</span>
                        </div>
                        {message.durationMs && (
                          <div className="flex items-center gap-1">
                            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <span>{(message.durationMs / 1000).toFixed(2)}s</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Error Display */}
        {error && (
          <div className="mx-6 mb-4 p-4 bg-error-50 dark:bg-error-900/20 border border-error-200 dark:border-error-800 rounded-lg">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-error-100 dark:bg-error-900/20 text-error-600 dark:text-error-400 flex items-center justify-center">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <div className="flex-1">
                <p className="font-medium text-error-800 dark:text-error-300 text-sm">Error</p>
                <p className="text-xs text-error-700 dark:text-error-400 mt-1">{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="p-6 border-t border-border bg-surface">
          <div className="flex gap-3">
            <textarea
              ref={textareaRef}
              value={prompt}
              onChange={e => setPrompt(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                aiConfig?.enabled
                  ? 'Type your message... (Ctrl+Enter to send)'
                  : 'Chat is currently disabled by LaunchDarkly configuration.'
              }
              rows={3}
              className="
                flex-1 px-4 py-3 rounded-lg
                bg-background border border-border
                text-text-primary placeholder-text-tertiary
                focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent
                disabled:cursor-not-allowed disabled:opacity-50
                resize-none transition-all duration-200
              "
              disabled={isTextareaDisabled}
            />
            <div className="flex flex-col gap-2">
              <Button
                type="submit"
                variant="primary"
                disabled={isSendDisabled}
                loading={loading}
                className="h-full"
              >
                Send
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={handleClear}
                disabled={loading || messages.length === 0}
                size="sm"
              >
                Clear
              </Button>
            </div>
          </div>
          <p className="text-xs text-text-tertiary mt-3 flex items-center gap-2">
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Press <kbd>Ctrl+Enter</kbd> or <kbd>⌘+Enter</kbd> to send
          </p>
        </form>
      </Card>

      {/* Setup Instructions */}
      {!healthStatus?.configured && (
        <Card variant="bordered" padding="lg" className="mt-6">
          <div className="flex items-start gap-4">
            <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-text-primary mb-3">
                Setup Instructions
              </h3>
              <ol className="list-decimal list-inside space-y-2 text-sm text-text-secondary">
                <li>Copy <code className="px-2 py-1 bg-background-secondary rounded text-xs font-mono">.env.local.example</code> to <code className="px-2 py-1 bg-background-secondary rounded text-xs font-mono">.env.local</code></li>
                <li>Set <code className="px-2 py-1 bg-background-secondary rounded text-xs font-mono">AUTH_METHOD=sso</code></li>
                <li>Configure <code className="px-2 py-1 bg-background-secondary rounded text-xs font-mono">AWS_REGION</code> and optional <code className="px-2 py-1 bg-background-secondary rounded text-xs font-mono">AWS_PROFILE</code></li>
                <li>Run <code className="px-2 py-1 bg-background-secondary rounded text-xs font-mono">aws sso login</code></li>
                <li>Restart the development server</li>
              </ol>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
