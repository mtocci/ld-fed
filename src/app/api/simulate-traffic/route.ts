/**
 * Simulate Traffic API Route
 *
 * Generates simulated AI Agent outcomes based on LaunchDarkly feature flag.
 * Uses the 'api-version' flag to simulate API upgrade rollout scenarios.
 *
 * **What This Does:**
 * 1. Evaluates 'api-version' flag for the user context (gets assigned version)
 * 2. Generates SUCCESS/FAIL outcome based on version's success rate
 * 3. Sends 'api-request-completed' custom event to LaunchDarkly with outcome
 *
 * **Why Send Events:**
 * - Enables LaunchDarkly Experimentation to track success rate metrics
 * - Allows setting up guardrails (e.g., rollback if success rate < 50%)
 * - Provides real-time metrics in LaunchDarkly dashboard
 * - Creates closed-loop feedback for automated decision making
 *
 * Demonstrates feature rollout, A/B testing, and rollback capabilities.
 * Similar to skux-life's traffic simulator but for government-facing AI agents.
 */

import { NextRequest, NextResponse } from 'next/server';
import { ldClientsPromise } from '@/lib/launchdarkly/server';
import {
  generateAPIOutcome,
  getAPISuccessRate,
  getAPIVersionDescription,
  isAPIVersionEnabled,
  type APIVersionConfig
} from '@/lib/api-simulation-utils';
import {
  generateAIAccuracy,
  getAIVariantDescription,
  type AIConfigSimulation
} from '@/lib/ai-config-simulation-utils';

export type SimulationType = 'api-version' | 'ai-config';

export interface SimulateTrafficRequest {
  userKey: string;
  email?: string;
  name?: string;
  customAttributes?: Record<string, any>;
  simulationType?: SimulationType; // Defaults to 'api-version'
}

export interface SimulateTrafficResponse {
  outcome: 'SUCCESS' | 'FAIL';
  userKey: string;
  config: {
    version: number;
    enabled: boolean;
    description: string;
    successRate: number;
  };
  timestamp: string;
}

/**
 * POST /api/simulate-traffic
 *
 * Simulate AI Agent traffic with user context for LaunchDarkly targeting.
 * Evaluates 'api-version' flag, generates outcome, and sends event to LaunchDarkly.
 *
 * Request body:
 * {
 *   "userKey": "user-123",
 *   "email": "user@example.gov",
 *   "name": "Jane Doe",
 *   "customAttributes": { "department": "engineering" }
 * }
 *
 * Response:
 * {
 *   "outcome": "SUCCESS",
 *   "userKey": "user-123",
 *   "config": {
 *     "version": 2,
 *     "enabled": true,
 *     "description": "API v2 - Problematic Release",
 *     "successRate": 0.40
 *   },
 *   "timestamp": "2025-01-13T10:30:00.000Z"
 * }
 *
 * Side Effect: Sends 'api-request-completed' event to LaunchDarkly with:
 * - Event key: 'api-request-completed'
 * - Data: { success: true/false, version: 1/2/3, versionDescription: "..." }
 * - Metric: 1 for success, 0 for failure
 */
export async function POST(request: NextRequest) {
  try {
    // Parse request body
    const body: SimulateTrafficRequest = await request.json();
    const { userKey, email, name, customAttributes, simulationType = 'api-version' } = body;

    if (!userKey) {
      return NextResponse.json(
        { error: 'Missing required field: userKey' },
        { status: 400 }
      );
    }

    // Build user context for LaunchDarkly targeting
    const ldContext = {
      kind: 'user',
      key: userKey,
      ...(email && { email }),
      ...(name && { name }),
      ...(customAttributes || {})
    };

    // Get LaunchDarkly clients
    const { ldClient, aiClient } = await ldClientsPromise;

    // Route to appropriate simulation based on type
    if (simulationType === 'ai-config') {
      return await handleAIConfigSimulation(ldClient, aiClient, ldContext, userKey);
    } else {
      return await handleAPIVersionSimulation(ldClient, ldContext, userKey);
    }

  } catch (error) {
    console.error('Traffic simulation error:', error);

    const errorMessage = error instanceof Error ? error.message : String(error);

    return NextResponse.json(
      {
        error: 'Traffic simulation failed',
        details: errorMessage
      },
      { status: 500 }
    );
  }
}

/**
 * Handle API Version simulation
 */
async function handleAPIVersionSimulation(
  ldClient: any,
  ldContext: any,
  userKey: string
) {

  // Evaluate API version flag for this user
  const apiVersionFlag = process.env.LAUNCHDARKLY_API_VERSION_FLAG || 'api-version';
  const flagValue = await ldClient.jsonVariation(
    apiVersionFlag,
    ldContext,
    { v: 0, enabled: false, description: 'Baseline - API Disabled' } // default
  );

  // Extract configuration from flag value
  const apiConfig: APIVersionConfig = {
    v: flagValue.v || 0,
    enabled: flagValue.enabled !== undefined ? flagValue.enabled : false
  };

  // Generate outcome based on configuration
  const outcome = generateAPIOutcome(apiConfig);
  const successRate = getAPISuccessRate(apiConfig);
  const enabled = isAPIVersionEnabled(apiConfig);
  const description = flagValue.description || getAPIVersionDescription(apiConfig.v);

  console.log(`[API Version] Traffic simulated for ${userKey}: ${outcome} (v${apiConfig.v}, ${(successRate * 100).toFixed(0)}% success rate)`);

  // Send custom event to LaunchDarkly for metrics tracking
  try {
    ldClient.track(
      'api-request-completed',
      ldContext,
      {
        success: outcome === 'SUCCESS',
        version: apiConfig.v,
        versionDescription: description
      },
      outcome === 'SUCCESS' ? 1 : 0 // Numeric metric: 1 for success, 0 for failure
    );

    await ldClient.flush();
    console.log(`[API Version] Event tracked: api-request-completed (${outcome}) for ${userKey}`);
  } catch (trackError) {
    console.error('Failed to track event to LaunchDarkly:', trackError);
  }

  // Return simulation result
  return NextResponse.json({
    outcome,
    userKey,
    config: {
      version: apiConfig.v,
      enabled,
      description,
      successRate
    },
    timestamp: new Date().toISOString()
  } as SimulateTrafficResponse);
}

/**
 * Handle AI Config simulation
 */
async function handleAIConfigSimulation(
  ldClient: any,
  aiClient: any,
  ldContext: any,
  userKey: string
) {
  // Get AI Config for this user
  const aiConfigKey = process.env.LAUNCHDARKLY_AI_CONFIG_KEY || 'bedrock-chat';
  const aiConfig = await aiClient.config(aiConfigKey, ldContext, {
    enabled: true,
    model: {
      name: 'anthropic.claude-3-5-sonnet-20241022-v2:0'
    }
  });

  // Extract variant information
  const variant = aiConfig._ldMeta?.variationKey || 'control';
  const modelName = aiConfig.config?.modelId || aiConfig.model?.name || 'unknown';

  // Build simulation config
  const simConfig: AIConfigSimulation = {
    variant,
    modelName
  };

  // Generate accuracy score
  const accuracy = generateAIAccuracy(simConfig);
  const description = getAIVariantDescription(variant, modelName);

  console.log(`[AI Config] Traffic simulated for ${userKey}: accuracy ${accuracy} (variant: ${variant}, model: ${modelName})`);

  // Send custom event to LaunchDarkly for metrics tracking
  try {
    ldClient.track(
      'ai-response-completed',
      ldContext,
      {
        variant,
        modelName,
        variantDescription: description
      },
      accuracy // Numeric metric: accuracy score (0-100)
    );

    await ldClient.flush();
    console.log(`[AI Config] Event tracked: ai-response-completed (accuracy: ${accuracy}) for ${userKey}`);
  } catch (trackError) {
    console.error('Failed to track event to LaunchDarkly:', trackError);
  }

  // Return simulation result
  return NextResponse.json({
    outcome: accuracy >= 60 ? 'SUCCESS' : 'FAIL', // Consider 60+ as success
    userKey,
    config: {
      variant,
      modelName,
      description,
      accuracy
    },
    timestamp: new Date().toISOString()
  });
}

/**
 * GET /api/simulate-traffic
 *
 * Health check endpoint for traffic simulator.
 */
export async function GET() {
  return NextResponse.json({
    service: 'Traffic Simulator',
    status: 'ready',
    config: {
      apiVersionFlag: process.env.LAUNCHDARKLY_API_VERSION_FLAG || 'api-version',
      aiConfigKey: process.env.LAUNCHDARKLY_AI_CONFIG_KEY || 'bedrock-chat'
    },
    message: 'Send POST requests with user context and simulationType (api-version or ai-config)'
  });
}
