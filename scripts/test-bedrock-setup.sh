#!/bin/bash

# Bedrock Setup Validation Script
# This script helps validate your AWS Bedrock configuration

set -e

echo "🔍 Validating AWS Bedrock Setup..."
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Load environment variables
if [ -f .env.local ]; then
    echo "✓ Found .env.local"
    export $(cat .env.local | grep -v '^#' | xargs)
else
    echo -e "${RED}✗ .env.local not found${NC}"
    echo "  Run: cp .env.local.example .env.local"
    exit 1
fi

echo ""
echo "📋 Configuration:"
echo "  AUTH_METHOD: ${AUTH_METHOD:-not set}"
echo "  AWS_REGION: ${AWS_REGION:-not set}"
echo "  AWS_PROFILE: ${AWS_PROFILE:-default}"
echo ""

# Check AUTH_METHOD
if [ "$AUTH_METHOD" != "sso" ]; then
    echo -e "${YELLOW}⚠️  AUTH_METHOD is not set to 'sso'${NC}"
    echo "  Update .env.local: AUTH_METHOD=sso"
    exit 1
fi

echo -e "${GREEN}✓ AUTH_METHOD is set to 'sso'${NC}"

# Check AWS_REGION
if [ -z "$AWS_REGION" ]; then
    echo -e "${YELLOW}⚠️  AWS_REGION is not set${NC}"
    echo "  Update .env.local: AWS_REGION=us-east-1"
    exit 1
fi

echo -e "${GREEN}✓ AWS_REGION is set to '$AWS_REGION'${NC}"

# Test AWS SSO session
echo ""
echo "🔐 Testing AWS SSO session..."

if [ -n "$AWS_PROFILE" ]; then
    PROFILE_ARG="--profile $AWS_PROFILE"
else
    PROFILE_ARG=""
fi

if aws sts get-caller-identity $PROFILE_ARG &> /dev/null; then
    IDENTITY=$(aws sts get-caller-identity $PROFILE_ARG)
    ACCOUNT=$(echo $IDENTITY | grep -o '"Account": "[^"]*"' | cut -d'"' -f4)
    ARN=$(echo $IDENTITY | grep -o '"Arn": "[^"]*"' | cut -d'"' -f4)
    USER=$(echo $ARN | rev | cut -d'/' -f1 | rev)

    echo -e "${GREEN}✓ AWS SSO session is valid${NC}"
    echo "  Account: $ACCOUNT"
    echo "  User: $USER"
else
    echo -e "${RED}✗ AWS SSO session is not valid${NC}"
    if [ -n "$AWS_PROFILE" ]; then
        echo "  Run: aws sso login --profile $AWS_PROFILE"
    else
        echo "  Run: aws sso login"
    fi
    exit 1
fi

# Test Bedrock access
echo ""
echo "🤖 Testing Bedrock access..."

if aws bedrock list-foundation-models --region $AWS_REGION $PROFILE_ARG &> /dev/null; then
    MODELS=$(aws bedrock list-foundation-models --region $AWS_REGION $PROFILE_ARG 2>&1)
    CLAUDE_COUNT=$(echo "$MODELS" | grep -c "anthropic.claude" || true)
    TITAN_COUNT=$(echo "$MODELS" | grep -c "amazon.titan-embed" || true)

    echo -e "${GREEN}✓ Bedrock access is configured${NC}"
    echo "  Claude models available: $CLAUDE_COUNT"
    echo "  Titan embedding models: $TITAN_COUNT"

    if [ "$CLAUDE_COUNT" -eq 0 ]; then
        echo -e "${YELLOW}  ⚠️  No Claude models found. Request access in AWS Console.${NC}"
    fi
else
    echo -e "${RED}✗ Bedrock access failed${NC}"
    echo "  Request Bedrock access in AWS Console:"
    echo "  https://console.aws.amazon.com/bedrock"
    exit 1
fi

# Test inference profiles
echo ""
echo "🌍 Testing inference profiles..."

if aws bedrock list-inference-profiles --region $AWS_REGION $PROFILE_ARG &> /dev/null; then
    PROFILES=$(aws bedrock list-inference-profiles --region $AWS_REGION $PROFILE_ARG 2>&1)
    PROFILE_COUNT=$(echo "$PROFILES" | grep -c "inferenceProfileArn" || true)

    echo -e "${GREEN}✓ Inference profiles available: $PROFILE_COUNT${NC}"

    # Show sample profiles
    echo ""
    echo "Sample inference profile IDs:"
    echo "$PROFILES" | grep -o '"inferenceProfileId": "[^"]*"' | cut -d'"' -f4 | grep anthropic | head -3 | while read id; do
        echo "  - $id"
    done
else
    echo -e "${YELLOW}⚠️  Could not list inference profiles${NC}"
fi

# Check Node.js dependencies
echo ""
echo "📦 Checking Node.js dependencies..."

if [ -f "node_modules/@aws-sdk/client-bedrock-runtime/package.json" ]; then
    echo -e "${GREEN}✓ AWS SDK packages are installed${NC}"
else
    echo -e "${RED}✗ AWS SDK packages not found${NC}"
    echo "  Run: npm install"
    exit 1
fi

echo ""
echo -e "${GREEN}════════════════════════════════════════${NC}"
echo -e "${GREEN}✓ All checks passed!${NC}"
echo -e "${GREEN}════════════════════════════════════════${NC}"
echo ""
echo "Next steps:"
echo "  1. Start the dev server: npm run dev"
echo "  2. Visit http://localhost:3000"
echo "  3. Test the Bedrock chat interface"
echo ""
echo "If you encounter issues, check BEDROCK_SETUP.md"
