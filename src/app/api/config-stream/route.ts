import { ldClientsPromise, getAIConfig, AIConfig } from '@/lib/launchdarkly/server';
import { LDContext } from '@launchdarkly/node-server-sdk';
import { NextRequest } from 'next/server';

const flagKey = process.env.LAUNCHDARKLY_AI_CONFIG_KEY || 'bedrock-chat';

/**
 * An SSE route that streams LaunchDarkly AI configuration changes to the client.
 */
export async function GET(request: NextRequest) {
  const responseStream = new TransformStream();
  const writer = responseStream.writable.getWriter();
  const encoder = new TextEncoder();

  const writeEvent = (data: AIConfig) => {
    // The `data` object from the LD SDK can contain circular references.
    // We create a plain object with just the properties we need for the client.
    const cleanData = {
      enabled: data.enabled,
      model: data.model,
    };
    writer.write(encoder.encode(`data: ${JSON.stringify(cleanData)}\n\n`));
  };

  // In a real app, you'd derive the context from the user's session or token.
  const context: LDContext = {
    key: 'anonymous-user',
    kind: 'user',
    name: 'Anonymous User',
  };

  try {
    // Wait for the LaunchDarkly client to be initialized
    const { ldClient } = await ldClientsPromise;

    // Get the initial config and send it immediately
    const initialConfig = await getAIConfig(flagKey, context);
    writeEvent(initialConfig);

    // The event key for a specific flag change is `update:<flag-key>`
    const eventKey = `update:${flagKey}`;

    // Set up a listener for flag changes
    const changeHandler = async () => {
      console.log(`SSE: Flag '${flagKey}' changed. Re-evaluating and sending update.`);
      const updatedConfig = await getAIConfig(flagKey, context);
      writeEvent(updatedConfig);
    };

    ldClient.on(eventKey, changeHandler);

    // Clean up the listener when the client closes the connection
    request.signal.addEventListener('abort', () => {
      console.log('SSE: Client disconnected. Removing flag listener.');
      ldClient.off(eventKey, changeHandler);
      writer.close();
    });
  } catch (error) {
    console.error('SSE: Error in stream route:', error);
    writer.write(
      encoder.encode(
        `event: error\ndata: ${JSON.stringify({
          message: 'Failed to initialize LaunchDarkly stream.',
        })}\n\n`,
      ),
    );
    writer.close();
  }

  return new Response(responseStream.readable, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}





