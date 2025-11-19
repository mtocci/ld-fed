# LaunchDarkly FED + AWS Bedrock Demo

This is a [Next.js](https://nextjs.org) project demonstrating how to use LaunchDarkly's Feature Flags and AI Configuration capabilities with AWS Bedrock in a US Federal environment.

It includes a full-stack application with a React-based frontend and a Next.js API backend that authenticates with AWS via SSO to invoke Bedrock models.

## Getting Started

Follow these steps to get the application running locally.

### 1. Prerequisites

1.  **AWS Account** with Bedrock access enabled.
2.  **AWS CLI** installed and configured on your machine.
3.  **AWS SSO Profile** configured in your AWS CLI.
4.  **Node.js** and **npm** installed.
5.  **Bedrock Model Access**: Ensure you have requested and been granted access to Anthropic's Claude models in the AWS Bedrock console.

### 2. Configure Environment

Copy the example environment file to create your local configuration.

```bash
cp .env.local.example .env.local
```

Now, edit `.env.local` and fill in the required values:

- `NEXT_PUBLIC_LAUNCHDARKLY_CLIENT_ID`: Your LaunchDarkly client-side ID.
- `LAUNCHDARKLY_SDK_KEY`: Your LaunchDarkly server-side SDK key.
- `LAUNCHDARKLY_API_KEY`: Your LaunchDarkly personal API key (for the MCP server).
- `AUTH_METHOD=sso`: This should be set to `sso`.
- `AWS_REGION`: The AWS region where Bedrock is enabled (e.g., `us-east-1`).
- `AWS_PROFILE`: (Optional) The name of your AWS SSO profile if it's not the default.

### 3. Login to AWS

Authenticate your AWS CLI with your SSO profile. This allows the application to securely connect to AWS without needing static API keys.

```bash
# If using a named profile
aws sso login --profile your-profile-name

# Or if using the default profile
aws sso login
```

### 4. Install Dependencies

```bash
npm install
```

### 5. Validate Setup

Run the validation script to ensure your environment is configured correctly to connect to AWS Bedrock.

```bash
./scripts/test-bedrock-setup.sh
```

### 6. Start the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser. You should see the Bedrock Demo UI with a ✅ connection status.

## Running the Traffic Simulator

To generate simulated traffic for testing feature flags and AI Configs, use the traffic generator script.

1.  **Install `tsx`** (if you haven't already):
    ```bash
    npm install --save-dev tsx
    ```

2.  **Run the script**:
    To simulate traffic for AI Configs:
    ```bash
    npx tsx scripts/traffic-generator.ts -t ai-config -v
    ```
    To simulate traffic for the `api-version` flag:
    ```bash
    npx tsx scripts/traffic-generator.ts -t api-version -v
    ```

## How the LaunchDarkly MCP Integration Works

The Visual Studio Code editor can connect directly to LaunchDarkly to show flag information and provide other contextual features. This is handled by the Model Context Protocol (MCP). Here’s how the configuration in this project works:

1.  **`.mcp.json`**: This file at the root of the project tells the VS Code LaunchDarkly extension how to start a local MCP server. It defines a server named "LaunchDarkly" and specifies the command to run it.

    ```json
    {
      "mcpServers": {
        "LaunchDarkly": {
          "command": "./start-mcp-launchdarkly.sh",
          "args": []
        }
      }
    }
    ```

2.  **`start-mcp-launchdarkly.sh`**: This shell script is executed by the VS Code extension. Its job is to start the MCP server with the correct credentials.

    -   First, it sources the `.env.local` file. This securely loads your `LAUNCHDARKLY_API_KEY` into the script's environment without exposing it in the source code.
    -   Then, it uses `npx` to run the `@launchdarkly/mcp-server` package, passing the API key to the `mcp start` command.

    ```bash
    #!/bin/bash
    # ...
    # Load environment variables from .env.local
    source "$SCRIPT_DIR/.env.local"
    # ...
    # Start the server with the loaded API key
    npx ... mcp start --api-key "$LAUNCHDARKLY_API_KEY"
    ```

This chain allows the editor to securely and automatically start the MCP server, giving you live LaunchDarkly information right in your IDE.



## How Metrics Work in This Demo

This project uses LaunchDarkly's Experimentation and custom event tracking to measure the impact of feature flag changes and AI Config variations in real time. Metrics are generated and sent to LaunchDarkly during traffic simulations and model invocations.

### API Version Metrics

- When simulating API rollouts (using the `api-version` flag), each simulated request generates a custom event (`api-request-completed`) sent to LaunchDarkly.
- The event includes:
  - Whether the simulated request was a success or failure (based on the current API version's success rate)
  - The API version and its description
  - A numeric metric: `1` for success, `0` for failure
- LaunchDarkly aggregates these events to show real-time success rates for each version, enabling automated or manual rollback if a regression is detected.
- Example: If a rollout to v2 causes the success rate to drop below a threshold, LaunchDarkly can trigger a rollback to v1.

### AI Config Metrics

- When simulating AI model performance (using the `ai-config` simulation), each request sends an `ai-response-completed` event to LaunchDarkly.
- The event includes:
  - The AI Config variant and model name
  - The simulated accuracy score (0-100)
  - A description of the variant
  - The numeric metric is the accuracy score itself
- LaunchDarkly aggregates these accuracy metrics, allowing you to compare model variants and automatically roll back if accuracy drops below a set threshold.
- Example: If deploying a new model causes accuracy to fall, LaunchDarkly can auto-rollback to a previous, better-performing variant.

### Implemementation

For more details, see the comments in `src/app/api/simulate-traffic/route.ts`, `src/lib/api-simulation-utils.ts`, and `src/lib/ai-config-simulation-utils.ts`.

## Troubleshooting

-   **"AWS SSO session expired"**: Your AWS session has timed out. Re-run `aws sso login` and restart the development server.
-   **"Bedrock access denied"**: You have not been granted access to the required models in the AWS Console. Navigate to the Bedrock service and request access to the `anthropic.claude` models.
-   **"Connection not configured"**: Your `.env.local` file is likely missing or misconfigured. Ensure `AUTH_METHOD=sso` is set and that the file exists.
-   **Port in use**: If you get an error that the port is in use, find and stop the process running on that port, or simply restart your terminal.

