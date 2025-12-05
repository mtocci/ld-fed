# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

**Development:**
- `npm run dev` - Start development server with Next.js
- `npm run build` - Build production application
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

**Setup:**
```bash
cp .env.local.example .env.local
# Configure environment variables (see Environment Variables section)
aws sso login                    # Authenticate with AWS SSO
./scripts/test-bedrock-setup.sh  # Validate Bedrock configuration
```

**Traffic Simulation:**
```bash
# Simulate AI Config traffic
npx tsx scripts/traffic-generator.ts -t ai-config -v

# Simulate API version flag traffic
npx tsx scripts/traffic-generator.ts -t api-version -v
```

## Environment Variables

Required variables (see `.env.local.example` for full list):

**LaunchDarkly:**
- `NEXT_PUBLIC_LAUNCHDARKLY_CLIENT_ID` - Client-side SDK ID for browser
- `LAUNCHDARKLY_SDK_KEY` - Server-side SDK key for API routes
- `LAUNCHDARKLY_API_KEY` - Personal API key (for MCP server integration)
- `LAUNCHDARKLY_PROJECT_KEY` - Your project key
- `LAUNCHDARKLY_API_VERSION_FLAG` - Flag key for API version (default: `api-version`)
- `LAUNCHDARKLY_AI_CONFIG_KEY` - AI Config key (default: `bedrock-chat`)

**AWS Bedrock:**
- `AUTH_METHOD=sso` - Must be set to "sso" for AWS authentication
- `AWS_REGION` - AWS region for Bedrock (e.g., `us-east-1`)
- `AWS_PROFILE` - (Optional) Named AWS SSO profile

## Architecture

This Next.js 14+ application demonstrates LaunchDarkly feature flags and AI Configs with AWS Bedrock in a US Federal (FED) environment. It showcases two key patterns: API version rollouts and AI model experimentation with automated rollback capabilities.

### LaunchDarkly Integration

**Dual SDK Pattern:**
- **Client SDK** ([LaunchDarklyProvider.tsx](src/components/LaunchDarklyProvider.tsx)): Wraps the app with `LDProvider` configured for FED endpoints (`.launchdarkly.us` domains). Uses anonymous user context for browser-based flag evaluation.
- **Server SDK** ([lib/launchdarkly/server.ts](src/lib/launchdarkly/server.ts)): Singleton pattern with global caching to survive Next.js HMR reloads. Exports `ldClientsPromise` for both standard `LDClient` and `LDAIClient` instances.

**AI Configuration:**
The `getAIConfig()` function retrieves AI Configs from LaunchDarkly, which return model selection (e.g., Claude vs Titan) and parameters (temperature, maxTokens, system prompts). This enables dynamic model swapping without code changes.

### AWS Bedrock Integration

**SSO Authentication** ([lib/bedrock/auth.ts](src/lib/bedrock/auth.ts)):
- Uses `@aws-sdk/credential-providers` with SSO profiles
- Validates session via STS before creating Bedrock clients
- Exports `BedrockSession` containing both runtime and metadata clients
- Requires active SSO login (`aws sso login` before running)

**Multi-Provider Support** ([lib/bedrock/models.ts](src/lib/bedrock/models.ts)):
- Abstracts differences between Anthropic Claude, Amazon Titan, AI21 Labs, and Cohere models
- Automatic inference profile region correction (e.g., `anthropic.claude-*` → `us.anthropic.claude-*`)
- Provider-specific request/response formatting handled by `buildBedrockPayload()` and `parseBedrockResponse()`

**Chat API** ([app/api/bedrock/chat/route.ts](src/app/api/bedrock/chat/route.ts)):
- POST endpoint accepts user prompts and invokes models
- Fetches AI Config from LaunchDarkly to determine model/parameters
- Falls back to defaults if AI Config is disabled
- Returns standardized response with content, usage metrics, and latency

### Traffic Simulation & Experimentation

**Simulation API** ([app/api/simulate-traffic/route.ts](src/app/api/simulate-traffic/route.ts)):
- Supports two simulation types: `api-version` (feature rollouts) and `ai-config` (model experiments)
- Evaluates flags/configs for given user context, generates outcomes based on configured success rates
- Sends custom events to LaunchDarkly with numeric metrics (success=1/0 for API versions, accuracy score 0-100 for AI configs)
- Enables closed-loop feedback for experimentation and automated rollback

**Traffic Generator Script** ([scripts/traffic-generator.ts](scripts/traffic-generator.ts)):
- CLI tool for generating simulated traffic with diverse user attributes (department, role, clearance, region)
- Useful for demonstrating targeting rules, rollout percentages, and metric aggregation in LaunchDarkly dashboard

**Metrics & Rollback:**
Custom events (`api-request-completed`, `ai-response-completed`) flow to LaunchDarkly Experimentation, where guardrails can trigger automatic rollbacks if metrics fall below thresholds (e.g., success rate < 50% or accuracy < 70).

### Model Context Protocol (MCP)

**LaunchDarkly MCP Server:**
- Configured in [.mcp.json](.mcp.json) to start via `start-mcp-launchdarkly.sh`
- Shell script sources `.env.local` to load `LAUNCHDARKLY_API_KEY` securely
- Enables VS Code extension to show live flag information and contextual features

## Key Implementation Details

**Singleton Pattern for Server SDK:**
The `global.__ldClients` pattern in [lib/launchdarkly/server.ts](src/lib/launchdarkly/server.ts) is critical for Next.js HMR stability. Without it, each hot reload creates new SDK instances, causing connection issues and memory leaks.

**Federal Endpoints:**
All LaunchDarkly SDK configurations use `.us` domains (`clientsdk.launchdarkly.us`, `sdk.launchdarkly.us`, etc.) instead of standard `.com` domains to comply with FED requirements.

**API Route Architecture:**
- `/api/bedrock/chat` - Model invocation with LaunchDarkly-controlled configuration
- `/api/simulate-traffic` - Traffic generation for testing flags/configs with metrics
- `/api/config-stream` - (if present) Real-time config updates

**Provider Detection Logic:**
Model IDs are parsed by prefix (e.g., `anthropic.`, `amazon.titan-`, `ai21.`, `cohere.`) to route to appropriate payload builders. The system automatically corrects inference profile regions based on `BEDROCK_INFERENCE_REGION` or `AWS_REGION`.
