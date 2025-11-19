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
import {
  initializeBedrockSession,
  ensureBedrockInferenceProfile
} from '@/lib/bedrock/auth';
import { getAIConfig } from '@/lib/launchdarkly/server';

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
  try {
    // Parse request body
    const body: BedrockChatRequest = await request.json();
    const { prompt } = body;

    if (!prompt) {
      return NextResponse.json(
        { error: 'Missing required field: prompt' },
        { status: 400 }
      );
    }

    // Get AI Config from LaunchDarkly for dynamic model control
    const aiConfig = await getAIConfig('bedrock-chat', {
      key: 'anonymous-user'
    });

    // Extract configuration from AI Config or use defaults
    let modelId = body.modelId || 'anthropic.claude-3-5-sonnet-20241022-v2:0';
    let maxTokens = body.maxTokens || 1024;
    let temperature = body.temperature || 0.7;
    let systemPrompt = body.systemPrompt;

    if (aiConfig && aiConfig.enabled) {
      // Use AI Config values if available
      if (aiConfig.model?.name) {
        modelId = aiConfig.model.name;
        console.log(`Using model from AI Config: ${modelId}`);
      }
      if (aiConfig.model?.parameters) {
        const params = aiConfig.model.parameters as any;
        if (params.maxTokens) maxTokens = params.maxTokens;
        if (params.temperature !== undefined) temperature = params.temperature;
      }
      // Extract system prompt from AI Config messages
      if (aiConfig.prompt && aiConfig.prompt.length > 0) {
        const systemMessage = aiConfig.prompt.find((msg: any) => msg.role === 'system');
        if (systemMessage) {
          systemPrompt = systemMessage.content;
          console.log('Using system prompt from AI Config');
        }
      }
    } else {
      console.log('AI Config not available, using defaults');
    }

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

    // Ensure model ID is in inference profile format
    const correctedModelId = ensureBedrockInferenceProfile(modelId);

    console.log(`Invoking Bedrock model: ${correctedModelId}`);
    console.log(`Prompt length: ${prompt.length} chars`);

    // Build request body for Anthropic Claude models
    const requestBody: any = {
      anthropic_version: 'bedrock-2023-05-31',
      max_tokens: maxTokens,
      temperature,
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ]
    };

    // Add system prompt if provided
    if (systemPrompt) {
      requestBody.system = systemPrompt;
    }

    // Invoke Bedrock model
    const command = new InvokeModelCommand({
      modelId: correctedModelId,
      body: JSON.stringify(requestBody),
      contentType: 'application/json',
      accept: 'application/json'
    });

    const startTime = Date.now();
    const response = await session.bedrockClient.send(command);
    const duration = Date.now() - startTime;

    // Parse response body
    const responseBody = JSON.parse(new TextDecoder().decode(response.body));

    console.log(`Bedrock response received in ${duration}ms`);
    console.log(`Input tokens: ${responseBody.usage?.input_tokens || 0}`);
    console.log(`Output tokens: ${responseBody.usage?.output_tokens || 0}`);

    // Extract content from response
    const content = responseBody.content?.[0]?.text || '';

    // Return formatted response
    return NextResponse.json({
      content,
      modelId: correctedModelId,
      usage: {
        inputTokens: responseBody.usage?.input_tokens || 0,
        outputTokens: responseBody.usage?.output_tokens || 0
      },
      durationMs: duration
    } as BedrockChatResponse & { durationMs: number });

  } catch (error) {
    console.error('Bedrock API error:', error);

    const errorMessage = error instanceof Error ? error.message : String(error);

    // Provide helpful error messages
    if (errorMessage.includes('ExpiredToken') || errorMessage.includes('security token')) {
      return NextResponse.json(
        {
          error: 'AWS SSO session expired',
          details: `Run: aws sso login ${process.env.AWS_PROFILE ? `--profile ${process.env.AWS_PROFILE}` : ''}`
        },
        { status: 401 }
      );
    }

    if (errorMessage.includes('AccessDenied')) {
      return NextResponse.json(
        {
          error: 'Bedrock access denied',
          details: 'Request model access in AWS Console: https://console.aws.amazon.com/bedrock'
        },
        { status: 403 }
      );
    }

    if (errorMessage.includes('ValidationException')) {
      return NextResponse.json(
        {
          error: 'Invalid model ID',
          details: 'Use inference profile IDs (e.g., us.anthropic.claude-3-5-sonnet-20241022-v2:0)'
        },
        { status: 400 }
      );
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
