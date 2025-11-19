/**
 * AI Config Simulation Utilities
 *
 * **Purpose:**
 * Simulates AI model accuracy across different AI Config variations to demonstrate
 * LaunchDarkly's experimentation and auto-rollback capabilities with AI Configs.
 *
 * **The AI Config Story:**
 * This simulation demonstrates how to test different AI model configurations:
 *
 * 1. **Variant 1 - Claude 3.5 (90 accuracy)**
 *    A high-performing model with good metrics.
 *
 * 2. **Variant 2 - Nova Pro (50 accuracy)**
 *    A model that performs poorly, causing a regression.
 *
 * 3. **Variant 3 - GPT 5 (90 accuracy)**
 *    Another high-performing model to test against.
 *
 * **Demo Flow:**
 * - Run traffic simulator on Variant 1 (Claude) → see ~90 accuracy.
 * - Deploy Variant 2 (Nova Pro) to users → see ~50 accuracy (regression!).
 * - Auto-rollback or manual rollback to Variant 1 → ~90 accuracy restored.
 * - Deploy Variant 3 (GPT 5) → see ~90 accuracy (improvement validated).
 *
 * **Use Case:**
 * Demonstrates LaunchDarkly AI Config experimentation:
 * - Test different models, prompts, and parameters.
 * - Measure accuracy in production with real traffic.
 * - Auto-rollback if accuracy drops below a threshold.
 * - Gradually roll out a winning variant with confidence.
 */

export interface AIConfigSimulation {
  variant: string;
  modelName?: string;
  accuracy?: number; // Can be specified in AI Config metadata
}

/**
 * Calculates accuracy score for an AI Config variant.
 *
 * Simulates different AI model performance levels:
 * - Claude 3.5 (variant 1): 90 accuracy (good)
 * - Nova Pro (variant 2): 50 accuracy (bad)
 * - GPT 5 (variant 3): 90 accuracy (good)
 *
 * @param config - AI Config metadata.
 * @returns Accuracy score (0-100).
 */
export function getAIAccuracyScore(config: AIConfigSimulation): number {
  // If accuracy is explicitly set in AI Config, use it
  if (config.accuracy !== undefined) {
    return config.accuracy;
  }

  const modelOrVariant = (config.modelName || config.variant).toLowerCase();

  // Claude or GPT models: High accuracy (90)
  if (modelOrVariant.includes('claude') || modelOrVariant.includes('gpt') || modelOrVariant.includes('variant-1') || modelOrVariant.includes('variant-3')) {
    return 90;
  }

  // Nova Pro: Low accuracy (50) - simulates a problematic model
  if (modelOrVariant.includes('nova') || modelOrVariant.includes('variant-2')) {
    return 50;
  }

  // Default: 70 accuracy
  return 70;
}

/**
 * Generates a simulated accuracy score with realistic variance.
 *
 * Takes the base accuracy and adds random variance to simulate
 * real-world measurement noise (±5 points).
 *
 * @param config - AI Config metadata.
 * @returns Accuracy score with variance (0-100).
 */
export function generateAIAccuracy(config: AIConfigSimulation): number {
  const baseAccuracy = getAIAccuracyScore(config);

  // Add random variance of ±5 points to simulate real measurement
  const variance = (Math.random() - 0.5) * 10; // -5 to +5
  const accuracy = Math.round(baseAccuracy + variance);

  // Clamp to 0-100 range
  return Math.max(0, Math.min(100, accuracy));
}

/**
 * Get a human-readable description of the AI Config variant.
 */
export function getAIVariantDescription(variant: string, modelName?: string): string {
  const modelOrVariant = (modelName || variant).toLowerCase();

  if (modelOrVariant.includes('claude') || modelOrVariant.includes('variant-1')) {
    return 'Variant 1 - Claude 3.5';
  }

  if (modelOrVariant.includes('nova') || modelOrVariant.includes('variant-2')) {
    return 'Variant 2 - Nova Pro';
  }

  if (modelOrVariant.includes('deepseek') || modelOrVariant.includes('variant-3')) {
    return 'Variant 3 - DeepSeek r1';
  }

  return variant;
}
