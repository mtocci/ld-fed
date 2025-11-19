# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

**Development:**
- `npm run dev` - Start development server with Turbopack
- `npm run build` - Build production application
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

**Setup:**
```bash
cp .env.local.example .env.local
# Then add your FED LaunchDarkly client ID to .env.local
```

## Architecture

This is a Next.js 14+ application using the App Router architecture designed for testing LaunchDarkly feature flags with the FED (federal) instance.

**Key Architecture Components:**

- **LaunchDarkly Integration**: Configured for FED instance using custom endpoints (`.us` domains) in `src/components/LaunchDarklyProvider.tsx`
- **App Router Structure**: Uses `src/app/` directory with `layout.tsx` and `page.tsx`
- **Client-Side Components**: LaunchDarkly integration requires `'use client'` directive
- **Environment Configuration**: Uses `NEXT_PUBLIC_LAUNCHDARKLY_CLIENT_ID` for client-side SDK

**LaunchDarkly Configuration:**
- The application is pre-configured for the FED LaunchDarkly instance with federal endpoints
- LaunchDarklyProvider wraps the entire application in `layout.tsx`
- Feature flags are accessed using `useFlags()` and `useLDClient()` hooks from `launchdarkly-react-client-sdk`
- Default user context is set to anonymous user

**Styling:**
- Tailwind CSS with custom configuration
- Geist font family (sans and mono variants)
- CSS variables for font families defined in layout

## Environment Variables

Required environment variables (see `.env.local.example`):
- `NEXT_PUBLIC_LAUNCHDARKLY_CLIENT_ID` - Your FED LaunchDarkly client ID