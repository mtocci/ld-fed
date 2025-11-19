/**
 * API Version Simulation Utilities
 *
 * **Purpose:**
 * Simulates a realistic API rollout scenario to demonstrate LaunchDarkly's
 * guarded release capabilities including progressive rollout, regression
 * detection, and instant rollback.
 *
 * **The Rollout Story:**
 * This simulation tells a relatable story that every engineering team faces:
 *
 * 1. **v1 - Stable Production (95% success)**
 *    Starting point: Production API running smoothly with good reliability
 *
 * 2. **v2 - Problematic Release (40% success)**
 *    Deploy new version with bug → immediate degradation in success rate
 *    Traffic simulator detects the regression through metrics
 *
 * 3. **Rollback to v1 (95% success)**
 *    Instant rollback via LaunchDarkly flag → stability restored
 *    No code deploy needed, just flip the targeting back
 *
 * 4. **v3 - Fixed & Improved (98% success)**
 *    Bug fixed + performance improvements → deploy with confidence
 *    Gradual rollout to verify fix, end up better than original
 *
 * **Demo Flow:**
 * - Run traffic simulator on v1 → see 95% success
 * - Change flag to route users to v2 → see 40% success (regression!)
 * - Change flag back to v1 → see 95% success (rollback successful)
 * - Change flag to v3 → see 98% success (improvement validated)
 */

export interface APIVersionConfig {
  v: number;
  enabled?: boolean;
  description?: string;
}

/**
 * Determines if the API version feature is enabled based on the flag configuration
 */
export function isAPIVersionEnabled(config: APIVersionConfig): boolean {
  return config.enabled !== undefined ? config.enabled : config.v > 0;
}

/**
 * Calculates the success rate for API version based on configuration
 *
 * This simulates a realistic API rollout scenario demonstrating:
 *
 * **Rollout Story:**
 * 1. v1 (95% success) - Stable production API running smoothly
 * 2. v2 (40% success) - New release with critical bug causing failures
 * 3. Rollback to v1 (95% success) - Quick rollback to restore stability
 * 4. v3 (98% success) - Bug fixed plus performance improvements
 *
 * **Use Case:**
 * Demonstrates LaunchDarkly's guarded rollout capabilities:
 * - Deploy v2 to small % of users → detect regression via metrics
 * - Instant rollback to v1 to protect users
 * - Deploy v3 with fix → gradual rollout with confidence
 * - End result: Better than where we started
 *
 * @param config - The API version configuration from LaunchDarkly
 * @returns Success rate as a decimal between 0 and 1
 */
export function getAPISuccessRate(config: APIVersionConfig): number {
  const isEnabled = isAPIVersionEnabled(config);

  if (!isEnabled) {
    // Disabled = baseline success rate (95%)
    return 0.95;
  }

  switch (config.v) {
    case 1:
      // v1 = Stable production API (95% success)
      // Current production version running smoothly
      return 0.95;
    case 2:
      // v2 = Problematic release (40% success)
      // New version with critical bug - demonstrates need for rollback
      return 0.40;
    case 3:
      // v3 = Fixed and improved (98% success)
      // Bug fixed + performance improvements - better than original
      return 0.98;
    default:
      // Fallback for unknown versions (70% success)
      return 0.70;
  }
}

/**
 * Generates a success/failure outcome based on the configured success rate
 *
 * Uses statistical simulation (Math.random()) to generate realistic
 * success/failure distributions matching the configured API version's
 * success rate.
 *
 * @param config - The API version configuration from LaunchDarkly
 * @returns "SUCCESS" or "FAIL" based on random generation against success rate
 */
export function generateAPIOutcome(config: APIVersionConfig): "SUCCESS" | "FAIL" {
  const successRate = getAPISuccessRate(config);
  return Math.random() < successRate ? "SUCCESS" : "FAIL";
}

/**
 * Get human-readable description of API version
 *
 * Maps version numbers to their rollout story narrative:
 * - v0: Disabled/Baseline
 * - v1: Stable production version
 * - v2: Problematic release (needs rollback)
 * - v3: Fixed and improved version
 */
export function getAPIVersionDescription(version: number): string {
  switch (version) {
    case 0:
      return "Baseline (Disabled)";
    case 1:
      return "API v1 - Stable Production";
    case 2:
      return "API v2 - Problematic Release";
    case 3:
      return "API v3 - Fixed & Improved";
    default:
      return `API v${version}`;
  }
}
