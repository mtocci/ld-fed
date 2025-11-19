/**
 * LaunchDarkly Server-Side SDK with AI Config Support
 *
 * Similar to the devrel-agents-tutorial's config_manager.py but for Next.js.
 * Provides server-side AI Config evaluation for dynamic model control.
 */

import * as ld from '@launchdarkly/node-server-sdk';
import { initAi, LDAIClient } from '@launchdarkly/server-sdk-ai';
import type { AIConfigData } from '@launchdarkly/server-sdk-ai/dist/src/api';

let ldClient: ld.LDClient | null = null;
let aiClient: LDAIClient | null = null;

/**
 * Initialize LaunchDarkly server-side client (singleton pattern)
 */
export async function initializeLDClient(): Promise<ld.LDClient> {
  if (ldClient && ldClient.initialized()) {
    return ldClient;
  }

  const sdkKey = process.env.LAUNCHDARKLY_SDK_KEY;
  if (!sdkKey) {
    throw new Error('LAUNCHDARKLY_SDK_KEY environment variable is required');
  }

  // Initialize LaunchDarkly client with FED instance URLs
  ldClient = ld.init(sdkKey, {
    baseUri: 'https://sdk.launchdarkly.us',
    streamUri: 'https://stream.launchdarkly.us',
    eventsUri: 'https://events.launchdarkly.us',
    logger: ld.basicLogger({
      level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
      destination: console.log
    })
  });

  // Wait for initialization
  await ldClient.waitForInitialization({ timeout: 10 });

  console.log('✓ LaunchDarkly server SDK initialized');

  return ldClient;
}

/**
 * Initialize AI Client (singleton pattern)
 */
export async function initializeAIClient(): Promise<LDAIClient> {
  if (aiClient) {
    return aiClient;
  }

  const client = await initializeLDClient();
  aiClient = initAi(client);

  console.log('✓ LaunchDarkly AI Client initialized');

  return aiClient;
}

/**
 * Get AI Config for a specific user context
 *
 * @param configKey - AI Config key (e.g., 'bedrock-chat')
 * @param userContext - User context for targeting
 * @returns AI Config with model, parameters, and prompt
 */
export async function getAIConfig(
  configKey: string,
  userContext: { key: string; [key: string]: any }
): Promise<AIConfigData | null> {
  try {
    const client = await initializeAIClient();

    // Build LaunchDarkly context
    const context: ld.LDContext = {
      kind: 'user',
      key: userContext.key,
      ...userContext
    };

    // Get AI Config
    const config = await client.config(configKey, context, {
      enabled: true,
      model: {
        name: 'anthropic.claude-3-5-sonnet-20241022-v2:0'
      },
      prompt: []
    });

    console.log(`AI Config '${configKey}' evaluated:`, {
      enabled: config.enabled,
      model: config.model?.name,
      hasPrompt: config.prompt && config.prompt.length > 0
    });

    return config;
  } catch (error) {
    console.error(`Error getting AI Config '${configKey}':`, error);
    return null;
  }
}

/**
 * Close LaunchDarkly clients gracefully
 */
export async function closeLDClients(): Promise<void> {
  if (ldClient) {
    await ldClient.flush();
    await ldClient.close();
    ldClient = null;
    aiClient = null;
    console.log('✓ LaunchDarkly clients closed');
  }
}
