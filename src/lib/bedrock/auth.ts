/**
 * AWS Bedrock Authentication Module
 *
 * Implements SSO-based authentication for AWS Bedrock, similar to the
 * devrel-agents-tutorial Python implementation but adapted for Next.js.
 *
 * Key features:
 * - AWS SSO authentication via credential providers
 * - Session validation with STS
 * - Bedrock Runtime client initialization
 * - Environment-based configuration
 */

import { fromSSO } from '@aws-sdk/credential-providers';
import { STSClient, GetCallerIdentityCommand } from '@aws-sdk/client-sts';
import { BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';
import { BedrockClient, ListFoundationModelsCommand } from '@aws-sdk/client-bedrock';

export interface BedrockSession {
  bedrockClient: BedrockRuntimeClient;
  bedrockMetaClient: BedrockClient;
  region: string;
  identity: {
    userId: string;
    account: string;
    arn: string;
  };
}

/**
 * Initialize AWS Bedrock session using SSO authentication.
 *
 * This function replicates the Python _initialize_bedrock_session() logic
 * from config_manager.py but uses the AWS SDK for JavaScript.
 *
 * @returns BedrockSession or null if AUTH_METHOD is not 'sso'
 * @throws Error if SSO session is invalid or Bedrock access fails
 */
export async function initializeBedrockSession(): Promise<BedrockSession | null> {
  const authMethod = process.env.AUTH_METHOD?.toLowerCase() || 'api-key';

  if (authMethod !== 'sso') {
    console.log('AUTH_METHOD not set to "sso", Bedrock unavailable');
    return null;
  }

  try {
    const awsRegion = process.env.AWS_REGION || 'us-east-1';
    const awsProfile = process.env.AWS_PROFILE;

    // Create credentials provider for SSO
    // This is equivalent to boto3.Session(profile_name=profile) in Python
    const credentials = awsProfile
      ? fromSSO({ profile: awsProfile })
      : fromSSO();

    // Test SSO session with STS (equivalent to sts.get_caller_identity() in Python)
    const stsClient = new STSClient({
      region: awsRegion,
      credentials
    });

    const identityResponse = await stsClient.send(new GetCallerIdentityCommand({}));

    const userName = identityResponse.Arn?.split('/').pop() || 'unknown';
    const account = identityResponse.Account || 'unknown';

    console.log(`AWS: Connected via SSO as ${userName} (Account: ${account})`);

    // Create Bedrock Runtime client for model invocation
    const bedrockClient = new BedrockRuntimeClient({
      region: awsRegion,
      credentials
    });

    // Create Bedrock client for metadata operations (listing models, etc.)
    const bedrockMetaClient = new BedrockClient({
      region: awsRegion,
      credentials
    });

    return {
      bedrockClient,
      bedrockMetaClient,
      region: awsRegion,
      identity: {
        userId: userName,
        account: account,
        arn: identityResponse.Arn || ''
      }
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`AWS SSO session not available: ${errorMessage}`);

    if (process.env.AWS_PROFILE) {
      console.error(`Run: aws sso login --profile ${process.env.AWS_PROFILE}`);
    } else {
      console.error('Run: aws sso login');
    }

    throw error;
  }
}

/**
 * Validate Bedrock access and list available models.
 *
 * Replicates the validate_bedrock_access() logic from config_manager.py
 *
 * @param session - BedrockSession from initializeBedrockSession()
 * @returns Validation results with available models
 */
export async function validateBedrockAccess(session: BedrockSession) {
  try {
    // List available foundation models
    const response = await session.bedrockMetaClient.send(
      new ListFoundationModelsCommand({})
    );

    const availableModels = response.modelSummaries?.map(model => model.modelId) || [];

    // Check for Claude models
    const claudeModels = availableModels.filter(id => id?.includes('anthropic.claude'));
    if (claudeModels.length > 0) {
      console.log(`BEDROCK VALIDATION: ✓ Found ${claudeModels.length} Claude models available`);
      console.log(`BEDROCK VALIDATION: Sample models: ${claudeModels.slice(0, 3).join(', ')}`);
    } else {
      console.warn('BEDROCK VALIDATION: ⚠️ No Claude models found. Request access in AWS console.');
    }

    // Check for Titan embeddings
    const titanModels = availableModels.filter(id => id?.includes('amazon.titan-embed'));
    if (titanModels.length > 0) {
      console.log(`BEDROCK VALIDATION: ✓ Found ${titanModels.length} Titan embedding models`);
    } else {
      console.warn('BEDROCK VALIDATION: ⚠️ No Titan embedding models found. Request access in AWS console.');
    }

    console.log(`BEDROCK VALIDATION: ✓ Successfully validated access to ${availableModels.length} total models`);

    return {
      success: true,
      totalModels: availableModels.length,
      claudeModels,
      titanModels,
      availableModels
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`BEDROCK VALIDATION: ✗ Failed to validate Bedrock access: ${errorMessage}`);

    if (errorMessage.includes('AccessDenied')) {
      console.error('BEDROCK VALIDATION: Request Bedrock model access in AWS Console');
    }

    return {
      success: false,
      error: errorMessage
    };
  }
}

/**
 * Ensure model ID is in inference profile format.
 *
 * Bedrock requires inference profile IDs (with region prefix) for on-demand throughput.
 * This function auto-corrects direct model IDs to inference profiles.
 *
 * Examples:
 * - anthropic.claude-3-7-sonnet-20250219-v1:0 → us.anthropic.claude-3-7-sonnet-20250219-v1:0
 * - us.anthropic.claude-3-5-sonnet-20241022-v2:0 → us.anthropic.claude-3-5-sonnet-20241022-v2:0 (unchanged)
 *
 * @param modelId - Model ID from LaunchDarkly or user input
 * @returns Inference profile ID with region prefix
 */
export function ensureBedrockInferenceProfile(modelId: string): string {
  // If already has region prefix, return as-is
  if (/^[a-z]{2}\./.test(modelId)) {
    return modelId;
  }

  // Determine region prefix
  const inferenceRegion = process.env.BEDROCK_INFERENCE_REGION ||
                         (process.env.AWS_REGION?.split('-')[0]) ||
                         'us';

  // Add region prefix
  const correctedId = `${inferenceRegion}.${modelId}`;

  if (modelId !== correctedId) {
    console.log(`BEDROCK: Auto-corrected model ID: ${modelId} → ${correctedId}`);
  }

  return correctedId;
}
