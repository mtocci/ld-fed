/**
 * useBedrock React Hook
 *
 * Client-side hook for interacting with AWS Bedrock via the API route.
 * Provides a simple interface for invoking models and managing state.
 */

import { useState, useCallback } from 'react';

export interface BedrockInvokeOptions {
  prompt: string;
  modelId?: string;
  maxTokens?: number;
  temperature?: number;
  systemPrompt?: string;
}

export interface BedrockResponse {
  content: string;
  modelId: string;
  usage: {
    inputTokens: number;
    outputTokens: number;
  };
  durationMs?: number;
}

export interface BedrockHealthStatus {
  configured: boolean;
  region?: string;
  account?: string;
  user?: string;
  provider?: string;
  defaultModel?: string;
  message: string;
  error?: string;
}

export function useBedrock() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<BedrockResponse | null>(null);

  /**
   * Invoke a Bedrock model with the given prompt.
   *
   * @param options - Invocation options (prompt, modelId, etc.)
   * @returns Bedrock response with content and usage metrics
   */
  const invokeModel = useCallback(async (options: BedrockInvokeOptions): Promise<BedrockResponse> => {
    setLoading(true);
    setError(null);
    setResponse(null);

    try {
      const res = await fetch('/api/bedrock/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(options),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.details || errorData.error || `API error: ${res.statusText}`);
      }

      const data: BedrockResponse = await res.json();
      setResponse(data);
      return data;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      setError(errorMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Check Bedrock health/configuration status.
   *
   * @returns Health status with configuration details
   */
  const checkHealth = useCallback(async (): Promise<BedrockHealthStatus> => {
    try {
      const res = await fetch('/api/bedrock/chat', {
        method: 'GET',
      });

      const data: BedrockHealthStatus = await res.json();
      return data;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      return {
        configured: false,
        message: 'Failed to check Bedrock status',
        error: errorMessage,
      };
    }
  }, []);

  /**
   * Reset the hook state.
   */
  const reset = useCallback(() => {
    setLoading(false);
    setError(null);
    setResponse(null);
  }, []);

  return {
    invokeModel,
    checkHealth,
    reset,
    loading,
    error,
    response,
  };
}
