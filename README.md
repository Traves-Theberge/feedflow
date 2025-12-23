# FeedFlow

**Parse, Transform, Deliver** - An open-source RSS transformation service.

Transform RSS/Atom feeds into platform-native formats for Slack, Discord, Telegram, Email, and more.

## Features

- **Universal Parsing** - Supports RSS 1.0, RSS 2.0, and Atom feeds
- **Platform Transformers** - Convert to Slack Block Kit, Discord Embeds, Telegram HTML, Email MJML, JSON-LD
- **Web Dashboard** - Beautiful dark-mode UI built with shadcn/ui and Zinc theme
- **Webhook Subscriptions** - Automated feed-to-platform delivery pipelines
- **AI Integration** - MCP server for Claude Desktop integration
- **CLI Tool** - Parse and transform feeds from the command line
- **Edge-Ready** - Runs on Cloudflare Workers

## Documentation

- **[Quick Start Guide](./docs/QUICKSTART.md)** - Get running in 5 minutes
- **[Complete Guide](./docs/GUIDE.md)** - Full documentation with examples
- **[Changelog](./CHANGELOG.md)** - Version history and updates

## Quick Start

### Prerequisites

- Node.js 18+
- pnpm 8+

### Installation

```bash
# Clone the repository
git clone https://github.com/yourname/feedflow.git
cd feedflow

# Install dependencies
pnpm install

# Build schema package (required)
pnpm --filter @feedflow/schema build

# Start development servers
./start.sh
```

Or start each service individually:

```bash
pnpm dev:api   # API at http://localhost:8787
pnpm dev:web   # Dashboard at http://localhost:3000 (requires API running)
```

**Important:** The web dashboard requires the API to be running first!

## Project Structure

```
feedflow/
├── apps/
│   ├── api/          # Hono API on Cloudflare Workers
│   ├── web/          # Next.js dashboard with shadcn/ui
│   ├── mcp/          # MCP server for Claude Desktop
│   └── cli/          # Command-line tool
├── packages/
│   └── schema/       # Shared Zod schemas
└── docs/             # Documentation
```

## Web Dashboard

The dashboard provides a beautiful, dark-mode UI for:

- **Feed Parser** - Parse any RSS/Atom feed and preview items
- **Format Transformer** - Convert to Slack, Discord, Telegram, Email, JSON-LD
- **Subscription Manager** - Create and manage webhook subscriptions

### UI Stack

- [Next.js 15](https://nextjs.org) with App Router
- [shadcn/ui](https://ui.shadcn.com) components
- [Tailwind CSS](https://tailwindcss.com) with Zinc color theme
- [react-hook-form](https://react-hook-form.com) + [Zod](https://zod.dev) validation
- [Zustand](https://zustand-demo.pmnd.rs) for state management
- [Sonner](https://sonner.emilkowal.ski) for toast notifications

## API Endpoints

### Parse Feed

```bash
curl -X POST http://localhost:8787/api/parse \
  -H "Content-Type: application/json" \
  -d '{"url": "https://hnrss.org/frontpage", "options": {"limit": 5}}'
```

### Transform Feed

```bash
curl -X POST http://localhost:8787/api/transform \
  -H "Content-Type: application/json" \
  -d '{"feedUrl": "https://xkcd.com/atom.xml", "format": "slack"}'
```

Supported formats: `json`, `slack`, `discord`, `telegram`, `email`, `jsonld`

### Subscription Management

```bash
# Create subscription
curl -X POST http://localhost:8787/api/subscribe \
  -H "Content-Type: application/json" \
  -d '{
    "feedUrl": "https://hnrss.org/frontpage",
    "webhookUrl": "https://hooks.slack.com/...",
    "format": "slack"
  }'

# List subscriptions
curl http://localhost:8787/api/subscriptions

# Trigger manually
curl -X POST http://localhost:8787/api/subscriptions/:id/trigger

# Delete subscription
curl -X DELETE http://localhost:8787/api/subscriptions/:id
```

## CLI Usage

```bash
# Build CLI
pnpm --filter @feedflow/cli build

# Parse a feed
feedflow parse https://hnrss.org/frontpage -l 5

# Transform to Discord format
feedflow transform https://xkcd.com/atom.xml -f discord

# Get feed info
feedflow info https://techcrunch.com/feed/

# Create subscription
feedflow subscribe https://hnrss.org/frontpage https://hooks.slack.com/... -f slack

# List subscriptions
feedflow subscriptions

# Trigger subscription manually
feedflow trigger sub_xxx
```

## MCP Server (Claude Desktop)

Add to your Claude Desktop config (`~/.config/claude/claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "feedflow": {
      "command": "node",
      "args": ["/path/to/feedflow/apps/mcp/dist/index.js"]
    }
  }
}
```

Build the MCP server:

```bash
pnpm --filter @feedflow/mcp build
```

Available tools:
- `get_feed_items` - Fetch and parse RSS feed items
- `get_feed_info` - Get feed metadata

## Development

```bash
# Install dependencies
pnpm install

# Build all packages
pnpm build

# Run all in development
pnpm dev

# Type check
pnpm typecheck

# Run E2E tests
cd apps/web && pnpm test

# Run E2E tests with UI
cd apps/web && pnpm test:ui
```

## Deployment

### Cloudflare Workers (API)

```bash
cd apps/api
npx wrangler deploy
```

### Vercel (Web Dashboard)

```bash
cd apps/web
vercel --prod
```

## Tech Stack

- **Runtime**: Cloudflare Workers
- **Framework**: Hono
- **Dashboard**: Next.js 15, shadcn/ui, Tailwind CSS
- **Forms**: react-hook-form + Zod
- **State**: Zustand
- **Testing**: Playwright
- **CLI**: Commander.js
- **MCP**: @modelcontextprotocol/sdk
- **Monorepo**: pnpm workspaces + Turborepo

## Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests: `cd apps/web && pnpm test`
5. Submit a pull request

## License

MIT License - see [LICENSE](LICENSE) for details.
