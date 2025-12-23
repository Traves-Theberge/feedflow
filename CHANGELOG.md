# Changelog

All notable changes to FeedFlow will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.2.0] - 2024-12-22

### Added

- **Redesigned UI with shadcn/ui**
  - New Zinc color theme for consistent dark-mode experience
  - Added 15+ reusable UI components (Button, Card, Dialog, Tabs, etc.)
  - Custom scrollbar styling across all scrollable elements
  - Loading skeletons for better UX during data fetching
  - Toast notifications with Sonner for feedback

- **Enhanced Form Handling**
  - Zod validation schemas for all forms
  - react-hook-form integration for better form state management
  - Real-time validation feedback with error messages
  - Form descriptions for better accessibility

- **End-to-End Testing**
  - Playwright test suite for web dashboard
  - Tests for home page, subscriptions page, and navigation
  - Accessibility and responsive design tests
  - Keyboard navigation tests

- **New UI Components**
  - Alert - For error and warning messages
  - Badge - With success, warning, destructive variants
  - Dialog - Modal dialogs with proper accessibility
  - Form - Form context and field components
  - Label - Accessible form labels
  - ScrollArea - Custom scrollable containers
  - Select - Custom dropdown select
  - Separator - Visual dividers
  - Skeleton - Loading placeholders
  - Sonner - Toast notification system
  - Tabs - Tabbed content panels
  - Tooltip - Hover tooltips

### Changed

- Migrated from custom styles to shadcn/ui component library
- Updated home page with improved layout and empty states
- Redesigned subscriptions page with better card layout
- Improved navigation with sticky header and backdrop blur
- Enhanced button variants and sizes
- Better responsive design for mobile and tablet

### Fixed

- Scrollbar visibility and styling across browsers
- Form validation now shows inline errors
- Dialog focus trapping for accessibility
- Tab navigation on format selector

## [0.1.0] - 2024-12-22

### Added

- **Core API** (Hono + Cloudflare Workers)
  - POST /api/parse - Parse RSS/Atom feeds
  - POST /api/transform - Transform to platform formats
  - POST /api/subscribe - Create webhook subscriptions
  - GET /api/subscriptions - List subscriptions
  - POST /api/subscriptions/:id/trigger - Manual trigger
  - DELETE /api/subscriptions/:id - Delete subscription

- **Feed Parsing**
  - RSS 1.0, RSS 2.0, and Atom feed support
  - Universal feed schema with Zod validation
  - Date normalization and reading time calculation
  - HTML sanitization for content

- **Transformers**
  - Slack Block Kit format
  - Discord Rich Embeds
  - Telegram HTML format
  - Email MJML template
  - JSON-LD structured data

- **Web Dashboard** (Next.js 15)
  - Feed parser with example feeds
  - Format preview and output
  - Subscription management

- **CLI Tool** (Commander.js)
  - parse, transform, info commands
  - subscribe, subscriptions, trigger commands

- **MCP Server** (Model Context Protocol)
  - get_feed_items tool for Claude Desktop
  - get_feed_info tool for metadata

- **Infrastructure**
  - pnpm workspaces + Turborepo monorepo
  - Shared Zod schema package
  - In-memory caching for feeds
  - Rate limiting middleware

### Technical Details

- Runtime: Cloudflare Workers
- API Framework: Hono v4
- Dashboard: Next.js 15 with App Router
- Styling: Tailwind CSS
- State: Zustand
- Validation: Zod

## [Unreleased]

### Planned

- Persistent storage with Cloudflare D1/KV
- Authentication and user accounts
- Feed scheduling with Cloudflare Cron Triggers
- More transformer formats (Teams, Webhook.site)
- Rate limit customization per API key
- Feed health monitoring and alerts
