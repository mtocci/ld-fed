#!/usr/bin/env node

/**
 * Traffic Generator for AI Agent Simulation (TypeScript Version)
 *
 * Generates simulated AI Agent traffic to test LaunchDarkly AI Config targeting.
 * Useful for demonstrating feature rollout, A/B testing, and rollback scenarios.
 *
 * Usage:
 *   npx tsx scripts/traffic-generator.ts [options]
 *
 * Options:
 *   -n, --num <number>      Number of requests to generate (default: 100)
 *   -d, --delay <ms>        Delay between requests in ms (default: 100)
 *   -u, --url <url>         API endpoint URL (default: http://localhost:3000)
 *   -t, --type <type>       Simulation type: 'api-version' or 'ai-config' (default: api-version)
 *   -v, --verbose           Verbose output
 *   -h, --help              Show help
 */

import crypto from 'crypto';

// --- Types ---

interface CLIOptions {
  num: number;
  delay: number;
  url: string;
  verbose: boolean;
  type: 'api-version' | 'ai-config';
}

interface UserContext {
  userKey: string;
  email: string;
  name: string;
  simulationType: 'api-version' | 'ai-config';
  customAttributes: {
    department: string;
    role: string;
    clearance: 'high' | 'standard';
    region: 'east' | 'west' | 'central';
  };
}

interface SimulationResponse {
  outcome: 'SUCCESS' | 'FAIL';
  userKey: string;
  config: {
    version?: number;
    variant?: string;
    description?: string;
    successRate?: number;
    accuracy?: number;
  };
  timestamp: string;
}

// --- Argument Parsing ---

function parseArgs(): CLIOptions {
  const args = process.argv.slice(2);
  const options: CLIOptions = {
    num: 100,
    delay: 100,
    url: 'http://localhost:3000', // Default to port 3000
    verbose: false,
    type: 'api-version',
  };

  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case '-n':
      case '--num':
        options.num = parseInt(args[++i], 10);
        break;
      case '-d':
      case '--delay':
        options.delay = parseInt(args[++i], 10);
        break;
      case '-u':
      case '--url':
        options.url = args[++i];
        break;
      case '-v':
      case '--verbose':
        options.verbose = true;
        break;
      case '-t':
      case '--type':
        const type = args[++i];
        if (type === 'api-version' || type === 'ai-config') {
          options.type = type;
        }
        break;
      case '-h':
      case '--help':
        console.log(`
Traffic Generator for AI Agent Simulation (TypeScript)

Usage:
  npx tsx scripts/traffic-generator.ts [options]

Options:
  -n, --num <number>      Number of requests to generate (default: 100)
  -d, --delay <ms>        Delay between requests in ms (default: 100)
  -u, --url <url>         API endpoint URL (default: http://localhost:3000)
  -t, --type <type>       Simulation type: 'api-version' or 'ai-config' (default: api-version)
  -v, --verbose           Verbose output
  -h, --help              Show help
        `);
        process.exit(0);
    }
  }
  return options;
}

// --- User Generation ---

const firstNames = ['Alice', 'Bob', 'Carol', 'David', 'Eve', 'Frank', 'Grace', 'Henry', 'Ivy', 'Jack'];
const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez'];
const departments = ['engineering', 'operations', 'security', 'compliance', 'analytics', 'infrastructure'];
const roles = ['analyst', 'engineer', 'manager', 'administrator', 'specialist', 'coordinator'];
const regions = ['east', 'west', 'central'] as const;

function randomElement<T>(array: readonly T[]): T {
  return array[Math.floor(Math.random() * array.length)];
}

function generateUserContext(simulationType: CLIOptions['type']): UserContext {
  const firstName = randomElement(firstNames);
  const lastName = randomElement(lastNames);

  return {
    userKey: crypto.randomUUID(),
    email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}@example.gov`,
    name: `${firstName} ${lastName}`,
    simulationType,
    customAttributes: {
      department: randomElement(departments),
      role: randomElement(roles),
      clearance: Math.random() > 0.5 ? 'high' : 'standard',
      region: randomElement(regions),
    },
  };
}

// --- API Request ---

async function sendRequest(url: string, userContext: UserContext): Promise<SimulationResponse> {
  const apiUrl = new URL('/api/simulate-traffic', url);

  const response = await fetch(apiUrl.toString(), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(userContext),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API request failed with status ${response.status}: ${errorText}`);
  }

  return response.json() as Promise<SimulationResponse>;
}

// --- Utilities ---

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// --- Main Execution ---

async function main() {
  const options = parseArgs();

  console.log('\n🚀 Traffic Simulator (TypeScript)\n');
  console.log('Current Configuration:');
  console.log(`  Target:    ${options.url}/api/simulate-traffic`);
  console.log(`  Type:      ${options.type}`);
  console.log(`  Requests:  ${options.num}`);
  console.log(`  Delay:     ${options.delay}ms`);
  console.log(`  Verbose:   ${options.verbose ? 'Yes' : 'No'}`);
  console.log('\nStarting simulation...\n');

  const stats: {
    total: number;
    success: number;
    fail: number;
    errors: number;
    byVersion: Record<string, { total: number; success: number; fail: number; data: SimulationResponse['config'] }>;
  } = {
    total: 0,
    success: 0,
    fail: 0,
    errors: 0,
    byVersion: {},
  };

  const startTime = Date.now();

  for (let i = 0; i < options.num; i++) {
    try {
      const userContext = generateUserContext(options.type);
      const response = await sendRequest(options.url, userContext);

      stats.total++;
      response.outcome === 'SUCCESS' ? stats.success++ : stats.fail++;

      const key = response.config?.version !== undefined
        ? `v${response.config.version}`
        : response.config?.variant || 'unknown';

      if (!stats.byVersion[key]) {
        stats.byVersion[key] = { total: 0, success: 0, fail: 0, data: response.config };
      }
      stats.byVersion[key].total++;
      response.outcome === 'SUCCESS' ? stats.byVersion[key].success++ : stats.byVersion[key].fail++;

      if (options.verbose) {
        const icon = response.outcome === 'SUCCESS' ? '✓' : '✗';
        const color = response.outcome === 'SUCCESS' ? '\x1b[32m' : '\x1b[31m';
        const reset = '\x1b[0m';
        const label = response.config?.description || key;
        const metric = response.config?.accuracy !== undefined
          ? `accuracy: ${response.config.accuracy}`
          : `rate: ${(response.config?.successRate ?? 0 * 100).toFixed(0)}%`;
        console.log(
          `${color}${icon}${reset} ${userContext.userKey} | ` +
          `${label} | ${metric} | ${response.outcome}`
        );
      } else if (i % 10 === 0) {
        process.stdout.write('.');
      }

      if (i < options.num - 1) {
        await sleep(options.delay);
      }
    } catch (error) {
      stats.errors++;
      if (options.verbose) {
        const message = error instanceof Error ? error.message : String(error);
        console.error(`\x1b[31m✗\x1b[0m Error: ${message}`);
      }
    }
  }

  const duration = Date.now() - startTime;
  const requestsPerSecond = (stats.total / (duration / 1000)).toFixed(2);

  console.log('\n\n📊 Simulation Results\n');
  console.log(`Duration:        ${(duration / 1000).toFixed(2)}s`);
  console.log(`Throughput:      ${requestsPerSecond} req/s`);
  console.log(`Total Requests:  ${stats.total}`);
  console.log(`\x1b[32mSuccesses:\x1b[0m       ${stats.success} (${((stats.success / stats.total) * 100 || 0).toFixed(1)}%)`);
  console.log(`\x1b[31mFailures:\x1b[0m        ${stats.fail} (${((stats.fail / stats.total) * 100 || 0).toFixed(1)}%)`);
  console.log(`\x1b[33mErrors:\x1b[0m          ${stats.errors}`);

  console.log('\n📈 Results by Configuration:\n');
  Object.keys(stats.byVersion).sort().forEach((key) => {
    const vStats = stats.byVersion[key];
    const successRate = ((vStats.success / vStats.total) * 100 || 0).toFixed(1);
    const avgAccuracy = vStats.data?.accuracy !== undefined
      ? `avg accuracy: ${vStats.data.accuracy}`
      : `${successRate}% success rate`;
    console.log(`  ${key}:  ${vStats.total} requests | ${vStats.success} success | ${vStats.fail} fail | ${avgAccuracy}`);
  });

  console.log('\n✓ Simulation complete\n');
}

main().catch((error) => {
  console.error('\n❌ Fatal error:', error);
  process.exit(1);
});
