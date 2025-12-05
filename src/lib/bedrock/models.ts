/**
 * Bedrock Model Utilities
 *
 * This module provides functions to handle the provider-specific logic for
 * interacting with different models available in AWS Bedrock. It includes
 * functions to detect the provider, build the correct request payload, and
 * parse the response into a standardized format.
 */

export type BedrockProvider = 'anthropic' | 'meta' | 'cohere' | 'amazon' | 'mistral' | 'deepseek' | 'unknown';

/**
 * Determines the model provider from a given model ID string.
 *
 * @param modelId The full model ID (e.g., "anthropic.claude-3-sonnet-20240229-v1:0").
 * @returns The detected provider name.
 */
export function getProviderFromModelId(modelId: string): BedrockProvider {
  if (modelId.includes('anthropic.')) return 'anthropic';
  if (modelId.includes('meta.')) return 'meta';
  if (modelId.includes('cohere.')) return 'cohere';
  if (modelId.includes('amazon.')) return 'amazon';
  if (modelId.includes('mistral.')) return 'mistral';
  if (modelId.includes('deepseek.')) return 'deepseek';
  return 'unknown';
}

// --- Provider-Specific Response Interfaces ---

interface AnthropicResponseBody {
  content: { text: string }[];
  usage: { input_tokens: number; output_tokens: number };
}

interface MetaResponseBody {
  generation: string;
  prompt_token_count: number;
  generation_token_count: number;
}

interface CohereResponseBody {
  generations: { text: string }[];
  // Token counts are not available in the standard response for Cohere
}

interface MistralResponseBody {
  outputs: { text: string }[];
  prompt_token_count: number;
  completion_token_count: number;
}

interface AmazonTitanResponseBody {
  results: { outputText: string }[];
  inputTextTokenCount: number;
  // Output token count is not available for Amazon Titan
}

interface AmazonNovaResponseBody {
  output: {
    message: {
      role: string;
      content: { text: string }[];
    };
  };
  usage: {
    inputTokens: number;
    outputTokens: number;
  };
  stopReason: string;
}

interface DeepSeekResponseBody {
  choices: Array<{
    text: string;
    stop_reason: string;
  }>;
}

/**
 * Common parameters for invoking any Bedrock model.
 */
export interface BedrockModelParams {
  prompt: string;
  maxTokens?: number;
  temperature?: number;
  systemPrompt?: string;
}

/**
 * Builds the provider-specific JSON payload for the InvokeModelCommand.
 *
 * @param provider The model provider.
 * @param modelId The specific model ID.
 * @param params The common model parameters.
 * @returns A JSON string representing the request body.
 */
export function buildBedrockPayload(
  provider: BedrockProvider,
  modelId: string,
  params: BedrockModelParams,
): string {
  const { prompt, maxTokens = 1024, temperature = 0.7, systemPrompt } = params;

  switch (provider) {
    case 'anthropic':
      return JSON.stringify({
        anthropic_version: 'bedrock-2023-05-31',
        max_tokens: maxTokens,
        temperature,
        system: systemPrompt,
        messages: [{ role: 'user', content: prompt }],
      });

    case 'meta':
      // Llama models use a specific prompt format for system prompts.
      const llamaPrompt = systemPrompt
        ? `<s>[INST] <<SYS>>${systemPrompt}<</SYS>>\n\n${prompt} [/INST]`
        : `<s>[INST] ${prompt} [/INST]`;
      return JSON.stringify({
        prompt: llamaPrompt,
        max_gen_len: maxTokens,
        temperature,
      });

    case 'cohere':
      return JSON.stringify({
        prompt,
        max_tokens: maxTokens,
        temperature,
      });
    
    case 'mistral':
      const mistralPrompt = `[INST] ${systemPrompt ? systemPrompt + ' ' : ''}${prompt} [/INST]`;
      return JSON.stringify({
        prompt: mistralPrompt,
        max_tokens: maxTokens,
        temperature,
      });

    case 'amazon':
      // Detect if this is a Nova model (contains 'nova' in the model ID)
      const isNovaModel = modelId.toLowerCase().includes('nova');

      if (isNovaModel) {
        // Amazon Nova models use the Converse API format
        const novaPayload: {
          messages: Array<{ role: string; content: Array<{ text: string }> }>;
          inferenceConfig: { maxTokens: number; temperature: number };
          system?: Array<{ text: string }>;
        } = {
          messages: [
            {
              role: 'user',
              content: [{ text: prompt }]
            }
          ],
          inferenceConfig: {
            maxTokens,
            temperature,
          }
        };

        // Add system prompt if provided
        if (systemPrompt) {
          novaPayload.system = [{ text: systemPrompt }];
        }

        return JSON.stringify(novaPayload);
      } else {
        // Amazon Titan models use the legacy format
        const titanPrompt = systemPrompt ? `${systemPrompt}\n\n${prompt}` : prompt;
        return JSON.stringify({
          inputText: titanPrompt,
          textGenerationConfig: {
            maxTokenCount: maxTokens,
            temperature,
          },
        });
      }

    case 'deepseek':
      // DeepSeek models use a simple text completion format
      const deepseekPrompt = systemPrompt ? `${systemPrompt}\n\n${prompt}` : prompt;
      return JSON.stringify({
        prompt: deepseekPrompt,
        max_tokens: maxTokens,
        temperature,
      });

    default:
      throw new Error(`Unsupported provider: ${provider}`);
  }
}

/**
 * Parses the response from a Bedrock model and extracts the generated text.
 *
 * @param provider The model provider.
 * @param responseBody The raw response body from the InvokeModelCommand.
 * @param modelId Optional model ID to help distinguish between model variants (e.g., Nova vs Titan).
 * @returns The extracted content string.
 */
export function parseBedrockResponse(
  provider: BedrockProvider,
  responseBody: Record<string, unknown>,
  modelId?: string,
): { content: string; usage: { inputTokens: number; outputTokens: number } } {
  switch (provider) {
    case 'anthropic': {
      const body = responseBody as unknown as AnthropicResponseBody;
      return {
        content: body.content[0].text,
        usage: {
          inputTokens: body.usage.input_tokens,
          outputTokens: body.usage.output_tokens,
        },
      };
    }

    case 'meta': {
      const body = responseBody as unknown as MetaResponseBody;
      return {
        content: body.generation,
        usage: {
          inputTokens: body.prompt_token_count,
          outputTokens: body.generation_token_count,
        },
      };
    }

    case 'cohere': {
      const body = responseBody as unknown as CohereResponseBody;
      return {
        content: body.generations[0].text,
        usage: {
          inputTokens: 0, // Not provided
          outputTokens: 0, // Not provided
        },
      };
    }

    case 'mistral': {
      const body = responseBody as unknown as MistralResponseBody;
      return {
        content: body.outputs[0].text,
        usage: {
          inputTokens: body.prompt_token_count,
          outputTokens: body.completion_token_count,
        },
      };
    }

    case 'amazon': {
      // Detect if this is a Nova model response
      const isNovaModel = modelId?.toLowerCase().includes('nova');

      if (isNovaModel) {
        // Amazon Nova response format
        const body = responseBody as unknown as AmazonNovaResponseBody;
        return {
          content: body.output.message.content[0].text,
          usage: {
            inputTokens: body.usage.inputTokens,
            outputTokens: body.usage.outputTokens,
          },
        };
      } else {
        // Amazon Titan response format
        const body = responseBody as unknown as AmazonTitanResponseBody;
        return {
          content: body.results[0].outputText,
          usage: {
            inputTokens: body.inputTextTokenCount,
            outputTokens: 0, // Not provided by Titan
          },
        };
      }
    }

    case 'deepseek': {
      const body = responseBody as unknown as DeepSeekResponseBody;
      return {
        content: body.choices[0].text,
        usage: {
          inputTokens: 0, // Not provided in response
          outputTokens: 0, // Not provided in response
        },
      };
    }

    default:
      throw new Error(`Unsupported provider for parsing: ${provider}`);
  }
}
