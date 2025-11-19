#!/bin/bash

# Get the directory where this script is located
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"

# Load environment variables from .env.local
if [ -f "$SCRIPT_DIR/.env.local" ]; then
    set -a  # automatically export all variables
    source "$SCRIPT_DIR/.env.local"
    set +a
fi

# Start the LaunchDarkly MCP server with the loaded environment
npx -y --package @launchdarkly/mcp-server -- mcp start --server-url https://app.launchdarkly.us --api-key "$LAUNCHDARKLY_API_KEY"
