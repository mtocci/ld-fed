/**
 * Bedrock Chat API Route
 *
 * Provides a Next.js API endpoint for invoking AWS Bedrock models.
 * Uses SSO authentication via the bedrock/auth module.
 *
 * Similar to the Python agents in devrel-agents-tutorial, but exposed
 * as a REST API for client-side consumption.
 */

import { NextRequest, NextResponse } from 'next/server';
import { InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';
import { v4 as uuidv4 } from 'uuid';
import {
  initializeBedrockSession,
  ensureBedrockInferenceProfile,
} from '@/lib/bedrock/auth';
import { getAIConfig, AIConfig, ldClientsPromise } from '@/lib/launchdarkly/server';
import {
  getProviderFromModelId,
  buildBedrockPayload,
  parseBedrockResponse
} from '@/lib/bedrock/models';

// NOTE: The specific interfaces for Anthropic are no longer needed here,
// as the logic is now generalized in the 'models' utility.

export interface BedrockChatRequest {
  prompt: string;
  modelId?: string;
  maxTokens?: number;
  temperature?: number;
  systemPrompt?: string;
}

export interface BedrockChatResponse {
  content: string;
  modelId: string;
  usage: {
    inputTokens: number;
    outputTokens: number;
  };
}

/**
 * POST /api/bedrock/chat
 *
 * Invoke a Bedrock model with a user prompt.
 *
 * Request body:
 * {
 *   "prompt": "What is reinforcement learning?",
 *   "modelId": "us.anthropic.claude-3-5-sonnet-20241022-v2:0",
 *   "maxTokens": 1024,
 *   "temperature": 0.7,
 *   "systemPrompt": "You are a helpful assistant."
 * }
 *
 * Response:
 * {
 *   "content": "Reinforcement learning is...",
 *   "modelId": "us.anthropic.claude-3-5-sonnet-20241022-v2:0",
 *   "usage": { "inputTokens": 10, "outputTokens": 50 }
 * }
 */
export async function POST(request: NextRequest) {
  console.log('\n--- New Bedrock Chat Request ---');
  try {
    // 1. Log and Parse Request Body
    const body: BedrockChatRequest = await request.json();
    console.log('1. Received request body:', JSON.stringify(body, null, 2));
    const { prompt, systemPrompt: requestSystemPrompt } = body;

    if (!prompt) {
      return NextResponse.json(
        { error: 'Missing required field: prompt' },
        { status: 400 }
      );
    }

    // 2. Get AI Config from LaunchDarkly
    // Use a unique user ID for each request to track metrics individually
    const userId = uuidv4();
    const context = {
      kind: 'user' as const,
      key: userId,
      anonymous: false, // Explicitly set to false so LaunchDarkly doesn't treat as anonymous
    };
    console.log(`2a. Using context key: ${userId}`);
    const aiConfig = (await getAIConfig('bedrock-chat', context)) as AIConfig;
    console.log(
      '2. Fetched AI Config from LaunchDarkly:',
      // We stringify only the relevant parts to avoid circular structure errors
      JSON.stringify(
        {
          enabled: aiConfig?.enabled,
          model: aiConfig?.model,
          prompt: (
            aiConfig as AIConfig & {
              prompt?: { role: string; content: string }[];
            }
          )?.prompt,
        },
        null,
        2,
      ),
    );

    // --- Start of Dynamic Model Configuration ---

    // Set default values
    let modelId = 'amazon.titan-text-express-v1';
    let maxTokens = 1024;
    let temperature = 0.7;
    let systemPrompt = requestSystemPrompt; // Use system prompt from request by default

    // Override with values from LaunchDarkly AI Config if available and enabled
    if (aiConfig?.enabled) {
      if (aiConfig.model?.name) {
        modelId = aiConfig.model.name;
      }
      if (aiConfig.model?.parameters) {
        const params = aiConfig.model.parameters as {
          maxTokens?: number;
          temperature?: number;
        };
        if (params.maxTokens) maxTokens = params.maxTokens;
        if (params.temperature !== undefined) temperature = params.temperature;
      }
      // The 'prompt' property in AIConfig is for defining system prompts
      const ldSystemPrompt = (
        aiConfig as AIConfig & {
          prompt?: { role: string; content: string }[];
        }
      ).prompt?.find(p => p.role === 'system')?.content;

      if (ldSystemPrompt) {
        systemPrompt = ldSystemPrompt;
        console.log('Using system prompt from AI Config');
      }
    }
    console.log(`3. Determined modelId to use: ${modelId}`);

    // --- End of Dynamic Model Configuration ---

    // Initialize Bedrock session
    const session = await initializeBedrockSession();
    if (!session) {
      return NextResponse.json(
        {
          error: 'Bedrock not configured',
          details: 'Set AUTH_METHOD=sso in .env.local and run: aws sso login'
        },
        { status: 400 }
      );
    }

    // Ensure model ID has the correct inference profile format
    const correctedModelId = ensureBedrockInferenceProfile(modelId);

    // Get the provider from the model ID
    const provider = getProviderFromModelId(correctedModelId);
    console.log(
      `4. Detected provider: '${provider}' for modelId: '${correctedModelId}'`,
    );

    if (provider === 'unknown') {
      return NextResponse.json(
        {
          error: 'Unsupported model provider',
          details: `The model ID "${correctedModelId}" does not belong to a supported provider.`
        },
        { status: 400 }
      );
    }

    // 5. Build the provider-specific payload
    const bedrockPayload = buildBedrockPayload(provider, correctedModelId, {
      prompt,
      maxTokens,
      temperature,
      systemPrompt
    });
    console.log('5. Built Bedrock payload:', bedrockPayload);

    // Invoke Bedrock model
    const command = new InvokeModelCommand({
      modelId: correctedModelId,
      body: bedrockPayload,
      contentType: 'application/json',
      accept: 'application/json'
    });

    const startTime = Date.now();
    const response = await session.bedrockClient.send(command);
    const duration = Date.now() - startTime;

    // 6. Decode and parse the response body
    const responseBodyString = new TextDecoder().decode(response.body);
    console.log('6. Received raw response from Bedrock:', responseBodyString);
    const responseBody = JSON.parse(responseBodyString);

    // 7. Parse the provider-specific response
    const parsedResponse = parseBedrockResponse(provider, responseBody, correctedModelId);
    console.log('7. Parsed response successfully.');

    // 8. Track AI metrics using AI Config's tracker (populates Monitoring tab)
    try {
      if (aiConfig?.tracker) {
        // Debug: Inspect the tracker object
        console.log('📊 Tracker object inspection:');
        console.log('  - Tracker type:', typeof aiConfig.tracker);
        console.log('  - Tracker methods:', Object.keys(aiConfig.tracker));
        console.log('  - Has trackDuration?', typeof aiConfig.tracker.trackDuration);
        console.log('  - Has trackTokens?', typeof aiConfig.tracker.trackTokens);

        // Use the tracker from the AI Config - this automatically associates
        // metrics with the specific variation (model) that was used
        console.log('📊 Tracking metrics...');

        aiConfig.tracker.trackDuration(duration);
        console.log(`  ✓ Duration tracked: ${duration}ms`);

        aiConfig.tracker.trackTokens({
          total: parsedResponse.usage.inputTokens + parsedResponse.usage.outputTokens,
          input: parsedResponse.usage.inputTokens,
          output: parsedResponse.usage.outputTokens,
        });
        console.log(`  ✓ Tokens tracked: ${parsedResponse.usage.inputTokens + parsedResponse.usage.outputTokens} total (${parsedResponse.usage.inputTokens} in, ${parsedResponse.usage.outputTokens} out)`);

        aiConfig.tracker.trackSuccess();
        console.log('  ✓ Success tracked');

        // Debug: Check tracker's internal state
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const trackerInternal = aiConfig.tracker as any;
        console.log('📋 Tracker internals:');
        console.log('  - Config Key:', trackerInternal._configKey);
        console.log('  - Variation Key:', trackerInternal._variationKey);
        console.log('  - Version:', trackerInternal._version);
        console.log('  - Model Name:', trackerInternal._modelName);
        console.log('  - Context:', JSON.stringify(trackerInternal._context));

        // Explicitly flush events to LaunchDarkly to ensure immediate delivery
        const { ldClient } = await ldClientsPromise;
        console.log('🚀 Flushing events to LaunchDarkly...');

        await ldClient.flush();
        console.log('✅ Events flushed successfully - metrics should appear in LaunchDarkly');
      } else {
        console.warn('⚠️ AI Config tracker not available - metrics will not be tracked');
        console.warn('AI Config object:', JSON.stringify(aiConfig, null, 2));
      }
    } catch (trackError) {
      // Don't fail the request if tracking fails
      console.error('❌ Failed to track AI metrics to LaunchDarkly:', trackError);
      if (trackError instanceof Error) {
        console.error('Error stack:', trackError.stack);
      }
    }

    // Return the standardized response
    return NextResponse.json({
      content: parsedResponse.content,
      modelId: correctedModelId,
      usage: parsedResponse.usage,
      durationMs: duration
    });
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    console.error('\n--- ERROR in Bedrock Chat API ---');
    console.error('Error Message:', errorMessage);
    if (err instanceof Error && err.stack) {
      console.error('Stack Trace:', err.stack);
    }
    console.error('---------------------------------');

    // Track AI invocation failure using AI Config tracker
    try {
      // Try to get the AI Config to track the error
      const errorUserId = uuidv4();
      const context = {
        kind: 'user' as const,
        key: errorUserId,
        anonymous: false,
      };
      const aiConfig = await getAIConfig('bedrock-chat', context);

      if (aiConfig?.tracker) {
        console.log('📊 Tracking error...');
        aiConfig.tracker.trackError();
        console.log('  ✓ Error tracked');

        // Flush immediately
        const { ldClient } = await ldClientsPromise;
        console.log('🚀 Flushing error event to LaunchDarkly...');
        await ldClient.flush();
        console.log('✅ Error event flushed successfully');
      }
    } catch (trackError) {
      // Silently fail - don't let tracking errors mask the original error
      console.error('❌ Failed to track error:', trackError);
    }

    return NextResponse.json(
      {
        error: 'Bedrock invocation failed',
        details: errorMessage
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/bedrock/chat
 *
 * Health check endpoint to verify Bedrock configuration.
 */
export async function GET() {
  try {
    const session = await initializeBedrockSession();

    if (!session) {
      return NextResponse.json({
        configured: false,
        message: 'Bedrock not configured. Set AUTH_METHOD=sso in .env.local'
      });
    }

    return NextResponse.json({
      configured: true,
      region: session.region,
      account: session.identity.account,
      user: session.identity.userId,
      provider: 'AWS Bedrock',
      defaultModel: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
      message: 'Bedrock is configured and ready'
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);

    return NextResponse.json({
      configured: false,
      error: errorMessage,
      message: 'Run: aws sso login'
    }, { status: 500 });
  }
}
