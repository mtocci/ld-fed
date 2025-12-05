/**
 * LaunchDarkly Server-Side SDK Singleton
 *
 * This module ensures that a single instance of the LaunchDarkly client is created
 * and reused throughout the application, which is crucial for stability in
 * Next.js development environments with Hot Module Reloading (HMR).
 */

import { init, LDClient, LDContext, basicLogger } from '@launchdarkly/node-server-sdk';
import { initAi, LDAIClient } from '@launchdarkly/server-sdk-ai';

// Type definition for the singleton object
interface LDClients {
  ldClient: LDClient;
  aiClient: LDAIClient;
  isInitialized: boolean;
}

// Use a global variable to hold the client singleton.
// This is the key to preserving the client instance across HMR reloads.
declare const global: {
  __ldClients?: LDClients;
};

/**
 * Initializes and returns the LaunchDarkly clients (standard and AI).
 * It creates a single instance and caches it in a global variable.
 *
 * @returns A promise that resolves to the initialized clients.
 */
async function getClients(): Promise<LDClients> {
  // If the singleton is already initialized, return it.
  if (global.__ldClients && global.__ldClients.isInitialized) {
    return global.__ldClients;
  }

  const sdkKey = process.env.LAUNCHDARKLY_SDK_KEY;
  if (!sdkKey) {
    throw new Error('LAUNCHDARKLY_SDK_KEY environment variable is required');
  }

  console.log('Initializing new LaunchDarkly server-side clients...');

  // 1. Initialize the standard LaunchDarkly client
  const ldClient = init(sdkKey, {
    baseUri: 'https://sdk.launchdarkly.us',
    streamUri: 'https://stream.launchdarkly.us',
    eventsUri: 'https://events.launchdarkly.us',
    logger: basicLogger({
      level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
    }),
  });

  try {
    // 2. Wait for the client to be ready
    await ldClient.waitForInitialization({ timeout: 10 });
    console.log('✓ LaunchDarkly server SDK initialized');

    // 3. Initialize the AI client using the standard client
    const aiClient = initAi(ldClient);
    console.log('✓ LaunchDarkly AI Client initialized');

    // 4. Store the initialized clients in the global singleton
    global.__ldClients = {
      ldClient,
      aiClient,
      isInitialized: true,
    };

    return global.__ldClients;
  } catch (err) {
    console.error('LaunchDarkly client initialization failed:', err);
    // Ensure we don't cache a failed initialization attempt
    if (global.__ldClients) {
      global.__ldClients.isInitialized = false;
    }
    throw err;
  }
}

// Export a promise that resolves to the clients.
// This allows different parts of the app to await the same initialization.
export const ldClientsPromise = getClients();

// Infer the type of the config object from the SDK's return type.
export type AIConfig = Awaited<ReturnType<LDAIClient['config']>>;

/**
 * Get AI Config for a specific context.
 *
 * @param configKey - AI Config key (e.g., 'bedrock-chat')
 * @param context - The LaunchDarkly context for evaluation.
 * @returns AI Config with model and parameters.
 */
export async function getAIConfig(
  configKey: string,
  context: LDContext,
): Promise<AIConfig> {
  try {
    const { aiClient } = await ldClientsPromise;

    // The SDK expects the model in the default config to be an object.
    const defaultConfig = {
      enabled: true,
      model: {
        name: 'anthropic.claude-3-5-sonnet-20241022-v2:0',
      },
    };

    const config = await aiClient.config(configKey, context, defaultConfig);
    return config;
  } catch (err) {
    console.error(`Error getting AI config for key "${configKey}":`, err);
    throw err;
  }
}
