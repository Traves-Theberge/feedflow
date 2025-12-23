# FeedFlow Complete Guide

## Table of Contents

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Quick Start](#quick-start)
4. [API Reference](#api-reference)
5. [Web Dashboard](#web-dashboard)
6. [CLI Usage](#cli-usage)
7. [MCP Server (Claude Integration)](#mcp-server)
8. [Webhook Subscriptions](#webhook-subscriptions)
9. [Output Formats](#output-formats)
10. [Deployment](#deployment)

---

## Overview

FeedFlow transforms RSS/Atom feeds into platform-native formats. It solves the problem of RSS being stuck in 2005 by providing:

- **Universal parsing** of RSS 1.0, RSS 2.0, and Atom feeds
- **Platform transformers** for Slack, Discord, Telegram, Email
- **Structured data** output as JSON-LD for SEO/schema.org
- **AI integration** via MCP server for Claude Desktop
- **Webhook delivery** for automated feed-to-platform pipelines

### How It Works

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  RSS/Atom   │────▶│   Parser    │────▶│ Normalizer  │────▶│ Transformer │
│    Feed     │     │             │     │             │     │             │
└─────────────┘     └─────────────┘     └─────────────┘     └─────────────┘
                                                                   │
                    ┌──────────────────────────────────────────────┘
                    │
                    ▼
    ┌───────────────────────────────────────────────────────────────┐
    │                        OUTPUT FORMATS                          │
    │                                                                │
    │  ┌─────────┐  ┌─────────┐  ┌──────────┐  ┌───────┐  ┌───────┐ │
    │  │  Slack  │  │ Discord │  │ Telegram │  │ Email │  │JSON-LD│ │
    │  │Block Kit│  │ Embeds  │  │   HTML   │  │  HTML │  │       │ │
    │  └─────────┘  └─────────┘  └──────────┘  └───────┘  └───────┘ │
    └───────────────────────────────────────────────────────────────┘
```

---

## Architecture

### Components

| Component | Technology | Purpose |
|-----------|------------|---------|
| **API** | Hono + Cloudflare Workers | Core REST API |
| **Web** | Next.js 15 | Dashboard UI |
| **CLI** | Commander.js | Command-line tool |
| **MCP** | @modelcontextprotocol/sdk | Claude Desktop integration |
| **Schema** | Zod | Shared type definitions |

### Data Flow

1. **Input**: User provides RSS/Atom feed URL
2. **Fetch**: API fetches the raw XML
3. **Parse**: XML parsed into raw feed data (RSS 1.0, 2.0, or Atom)
4. **Normalize**: Raw data normalized to universal schema
5. **Cache**: Parsed feed cached for 5 minutes
6. **Transform**: Universal schema transformed to target format
7. **Output**: Formatted data returned to client

### Universal Feed Schema

Every feed is normalized to this structure:

```typescript
interface Feed {
  meta: {
    id: string;           // Unique feed identifier
    title: string;        // Feed title
    description?: string; // Feed description
    link: string;         // Website URL
    feedUrl: string;      // Feed URL
    language?: string;    // e.g., "en-US"
    favicon?: string;     // Favicon URL
    image?: string;       // Feed image/logo
    lastBuildDate?: string; // ISO date
    generator?: string;   // Feed generator
  };
  items: Array<{
    id: string;           // Unique item ID
    title: string;        // Article title
    link: string;         // Article URL
    author?: {
      name: string;
      email?: string;
      url?: string;
    };
    published: string;    // ISO date
    updated?: string;     // ISO date
    summary: string;      // Plain text summary (max 500 chars)
    content?: string;     // Full HTML content
    contentText?: string; // Plain text content
    categories: string[]; // Tags/categories
    enclosures: Array<{   // Media attachments
      url: string;
      type: string;
      length?: number;
    }>;
    thumbnail?: string;   // Image URL
    readingTime?: number; // Estimated minutes
  }>;
  parsedAt: string;       // ISO date when parsed
}
```

---

## Quick Start

### Prerequisites

- Node.js 20+
- pnpm 9+

### Installation

```bash
# Clone the repository
git clone https://github.com/yourname/feedflow
cd feedflow

# Install dependencies
pnpm install

# Build the schema package (required)
pnpm --filter @feedflow/schema build
```

### Running Locally

```bash
# Terminal 1: Start the API (required for all features)
pnpm dev:api
# API running at http://localhost:8787

# Terminal 2: Start the Web Dashboard (optional)
pnpm dev:web
# Dashboard at http://localhost:3000
```

### Verify Installation

```bash
# Test API health
curl http://localhost:8787/

# Parse a feed
curl -X POST http://localhost:8787/api/parse \
  -H "Content-Type: application/json" \
  -d '{"url": "https://hnrss.org/frontpage", "options": {"limit": 3}}'
```

---

## API Reference

Base URL: `http://localhost:8787` (local) or your deployed URL

### Authentication

Currently no authentication required. Rate limited to 100 requests/minute per IP.

### Endpoints

#### POST /api/parse

Parse an RSS/Atom feed into the universal schema.

**Request:**
```json
{
  "url": "https://example.com/feed.xml",
  "options": {
    "limit": 10,           // Max items (default: 10, max: 100)
    "includeContent": false // Include full HTML content (default: false)
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "meta": { ... },
    "items": [ ... ],
    "parsedAt": "2024-01-15T10:30:00.000Z"
  }
}
```

**Example:**
```bash
curl -X POST http://localhost:8787/api/parse \
  -H "Content-Type: application/json" \
  -d '{"url": "https://xkcd.com/atom.xml"}'
```

---

#### POST /api/transform

Transform a feed to a platform-specific format.

**Request:**
```json
{
  "feedUrl": "https://example.com/feed.xml",  // OR provide "feed": { ... }
  "format": "slack",  // slack, discord, telegram, email, jsonld, json, mcp
  "options": {
    "limit": 5,           // Max items (default: 5)
    "template": "full"    // full or compact (default: full)
  }
}
```

**Response varies by format.** Example for Slack:
```json
{
  "success": true,
  "format": "slack",
  "data": {
    "blocks": [
      { "type": "header", "text": { "type": "plain_text", "text": "Feed Title" } },
      { "type": "section", "text": { "type": "mrkdwn", "text": "*<url|Title>*\nSummary..." } }
    ]
  }
}
```

**Examples:**
```bash
# Slack Block Kit
curl -X POST http://localhost:8787/api/transform \
  -H "Content-Type: application/json" \
  -d '{"feedUrl": "https://hnrss.org/frontpage", "format": "slack", "options": {"limit": 3}}'

# Discord Embeds
curl -X POST http://localhost:8787/api/transform \
  -H "Content-Type: application/json" \
  -d '{"feedUrl": "https://xkcd.com/atom.xml", "format": "discord"}'

# Email HTML
curl -X POST http://localhost:8787/api/transform \
  -H "Content-Type: application/json" \
  -d '{"feedUrl": "https://techcrunch.com/feed/", "format": "email"}'
```

---

#### POST /api/subscribe

Create a webhook subscription to automatically deliver new feed items.

**Request:**
```json
{
  "feedUrl": "https://example.com/feed.xml",
  "webhookUrl": "https://hooks.slack.com/services/...",
  "format": "slack",
  "options": {
    "pollInterval": 300,  // Seconds between checks (default: 300, min: 60)
    "filters": {
      "categories": ["tech", "ai"],  // Only items with these categories
      "titleContains": "startup",    // Only items matching this
      "authorName": "John"           // Only items by this author
    }
  }
}
```

**Response:**
```json
{
  "success": true,
  "subscriptionId": "sub_abc123xyz",
  "status": "active"
}
```

---

#### GET /api/subscriptions

List all subscriptions.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "sub_abc123",
      "feedUrl": "https://example.com/feed.xml",
      "webhookUrl": "https://hooks.slack.com/***",  // Masked
      "format": "slack",
      "status": "active",
      "pollInterval": 300,
      "lastTriggeredAt": "2024-01-15T10:00:00.000Z",
      "errorCount": 0,
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

---

#### GET /api/subscriptions/:id

Get a specific subscription.

---

#### DELETE /api/subscriptions/:id

Delete a subscription.

---

#### POST /api/subscriptions/:id/trigger

Manually trigger a subscription to check for new items and deliver them.

**Response:**
```json
{
  "success": true,
  "data": {
    "itemsFound": 3,
    "delivered": true,
    "status": 200
  }
}
```

---

#### GET /api/mcp

Get the MCP server manifest (tools available for AI).

---

#### POST /api/mcp

Execute an MCP tool.

**Request:**
```json
{
  "tool": "get_feed_items",
  "arguments": {
    "url": "https://hnrss.org/frontpage",
    "limit": 5,
    "search": "AI"
  }
}
```

---

## Web Dashboard

### Starting the Dashboard

```bash
# Make sure the API is running first
pnpm dev:api

# Then start the web dashboard
pnpm dev:web

# Open http://localhost:3000
```

### Features

#### Feed Parser (Home Page)

1. **Paste any RSS/Atom URL** in the input field
2. **Click Parse** or press Enter
3. **View the parsed feed** on the left side:
   - Feed title and description
   - List of items with titles, summaries, authors, dates
   - Categories/tags
4. **Switch output formats** using the tabs on the right:
   - `json` - Raw universal schema
   - `slack` - Slack Block Kit format
   - `discord` - Discord Embed format
   - `telegram` - Telegram HTML format
   - `email` - Email HTML/text format
   - `jsonld` - Schema.org JSON-LD
5. **Copy the output** using the copy button

#### Quick Examples

Click any of the example feeds to quickly try:
- Hacker News
- xkcd
- TechCrunch

#### Subscriptions Page (/subscriptions)

1. **Click "New Subscription"** to create a webhook
2. **Fill in the form:**
   - Feed URL (the RSS feed to monitor)
   - Webhook URL (where to send new items)
   - Format (Slack, Discord, Telegram, or JSON)
3. **Manage existing subscriptions:**
   - View status (active/paused/error)
   - Trigger manually (play button)
   - Delete (trash button)

---

## CLI Usage

### Installation

```bash
# Build the CLI
pnpm --filter @feedflow/cli build

# Option 1: Run directly
node apps/cli/dist/index.js <command>

# Option 2: Link globally
cd apps/cli && npm link
feedflow <command>
```

### Commands

#### feedflow parse <url>

Parse an RSS feed and display results.

```bash
# Basic parse
feedflow parse https://hnrss.org/frontpage

# Limit to 5 items
feedflow parse https://hnrss.org/frontpage -l 5

# Display as table instead of JSON
feedflow parse https://hnrss.org/frontpage -o table

# Include full content
feedflow parse https://hnrss.org/frontpage -c
```

Options:
- `-l, --limit <n>` - Limit items (default: 10)
- `-c, --content` - Include full content
- `-o, --output <format>` - Output as `json` or `table`

---

#### feedflow transform <url>

Transform a feed to a platform format.

```bash
# Transform to Slack
feedflow transform https://xkcd.com/atom.xml -f slack

# Transform to Discord with 3 items
feedflow transform https://hnrss.org/frontpage -f discord -l 3

# Compact template
feedflow transform https://techcrunch.com/feed/ -f telegram -t compact
```

Options:
- `-f, --format <format>` - Required: slack, discord, telegram, email, jsonld
- `-l, --limit <n>` - Limit items (default: 5)
- `-t, --template <type>` - Template: full or compact

---

#### feedflow info <url>

Get feed metadata without items.

```bash
feedflow info https://xkcd.com/atom.xml
```

Output:
```
xkcd.com

  Link:     https://xkcd.com/
  Feed URL: https://xkcd.com/atom.xml
  Updated:  2024-01-15T00:00:00.000Z
  Items:    4+ items
```

---

#### feedflow subscribe <feedUrl> <webhookUrl>

Create a webhook subscription.

```bash
# Subscribe to Hacker News, deliver to Slack
feedflow subscribe https://hnrss.org/frontpage https://hooks.slack.com/... -f slack

# Poll every 10 minutes
feedflow subscribe https://xkcd.com/atom.xml https://discord.com/api/webhooks/... -f discord -i 600
```

Options:
- `-f, --format <format>` - Required: slack, discord, telegram, json
- `-i, --interval <seconds>` - Poll interval (default: 300)

---

#### feedflow subscriptions

List all subscriptions (alias: `subs`).

```bash
feedflow subscriptions
feedflow subs
```

---

#### feedflow trigger <subscriptionId>

Manually trigger a subscription.

```bash
feedflow trigger sub_abc123xyz
```

---

#### feedflow unsubscribe <subscriptionId>

Delete a subscription.

```bash
feedflow unsubscribe sub_abc123xyz
```

---

## MCP Server

The MCP (Model Context Protocol) server allows Claude Desktop and other AI assistants to read RSS feeds.

### Setup for Claude Desktop

1. **Build the MCP server:**
   ```bash
   pnpm --filter @feedflow/mcp build
   ```

2. **Find your config file:**
   - macOS: `~/.config/claude/claude_desktop_config.json`
   - Windows: `%APPDATA%\claude\claude_desktop_config.json`
   - Linux: `~/.config/claude/claude_desktop_config.json`

3. **Add FeedFlow to the config:**
   ```json
   {
     "mcpServers": {
       "feedflow": {
         "command": "node",
         "args": ["/full/path/to/feedflow/apps/mcp/dist/index.js"]
       }
     }
   }
   ```

4. **Restart Claude Desktop**

### Available Tools

#### get_feed_items

Fetch and parse RSS feed items.

**Parameters:**
- `url` (required): RSS feed URL
- `limit`: Max items (default: 10, max: 50)
- `category`: Filter by category
- `search`: Search in title/summary
- `since`: Only items after this ISO date

**Example prompt to Claude:**
> "Get the latest 5 items from Hacker News"
> "What's new on TechCrunch about AI?"
> "Show me xkcd comics from this week"

#### get_feed_info

Get metadata about a feed.

**Parameters:**
- `url` (required): RSS feed URL

**Example prompt:**
> "What is the TechCrunch RSS feed about?"

### Available Resources

The MCP server also exposes feeds as resources:
- `feed://hacker-news` - Hacker News frontpage
- `feed://techcrunch` - TechCrunch latest

---

## Webhook Subscriptions

### How Subscriptions Work

1. **Create subscription** with feed URL, webhook URL, and format
2. **FeedFlow polls** the feed at the specified interval
3. **New items detected** by comparing item IDs
4. **Items transformed** to the target format
5. **Webhook delivered** via POST request

### Deduplication

FeedFlow tracks seen items by their ID to avoid duplicate deliveries. The last 1000 item IDs are retained per subscription.

### Filters

Apply filters to only deliver matching items:

```json
{
  "filters": {
    "categories": ["AI", "Machine Learning"],
    "titleContains": "startup",
    "authorName": "John Doe"
  }
}
```

### Error Handling

- Failed deliveries increment `errorCount`
- After 5 consecutive failures, status changes to `error`
- Manual trigger resets error count on success

### Webhook Payload

The webhook receives a POST request with:
- `Content-Type: application/json`
- `User-Agent: FeedFlow/0.1.0`
- `X-FeedFlow-Subscription: sub_xxx`

Body is the transformed feed in the specified format.

---

## Output Formats

### Slack Block Kit

Rich message blocks for Slack.

```json
{
  "blocks": [
    { "type": "header", "text": { "type": "plain_text", "text": "Feed Title" } },
    { "type": "section", "text": { "type": "mrkdwn", "text": "*<url|Title>*\nSummary" } },
    { "type": "context", "elements": [{ "type": "mrkdwn", "text": "Author • 2h ago" }] },
    { "type": "divider" }
  ]
}
```

### Discord Embeds

Rich embeds for Discord webhooks.

```json
{
  "username": "Feed Title",
  "avatar_url": "https://example.com/favicon.ico",
  "embeds": [{
    "title": "Article Title",
    "url": "https://...",
    "description": "Summary...",
    "color": 5793266,
    "author": { "name": "Feed", "url": "..." },
    "timestamp": "2024-01-15T10:00:00.000Z"
  }]
}
```

### Telegram HTML

HTML-formatted messages for Telegram Bot API.

```json
{
  "parse_mode": "HTML",
  "text": "<b>Feed Title</b>\n\n<b><a href=\"url\">Title</a></b>\n\nSummary\n\n#tag1 #tag2",
  "reply_markup": {
    "inline_keyboard": [[{ "text": "Read Article →", "url": "..." }]]
  }
}
```

### Email HTML

Complete HTML email with styling.

```json
{
  "subject": "Feed Title - 5 new items",
  "html": "<!DOCTYPE html>...",
  "text": "Plain text version..."
}
```

### JSON-LD (Schema.org)

Structured data for SEO.

```json
{
  "@context": "https://schema.org",
  "@type": "DataFeed",
  "name": "Feed Title",
  "dataFeedElement": [{
    "@type": "DataFeedItem",
    "item": {
      "@type": "Article",
      "headline": "...",
      "datePublished": "..."
    }
  }]
}
```

---

## Deployment

### Cloudflare Workers (API)

```bash
# Login to Cloudflare
npx wrangler login

# Deploy
pnpm --filter @feedflow/api deploy
```

### Vercel (Web Dashboard)

```bash
cd apps/web
npx vercel
```

### Environment Variables

**API (.dev.vars for local, Cloudflare secrets for production):**
```
# Future: Database connections
TURSO_DATABASE_URL=
TURSO_AUTH_TOKEN=
UPSTASH_REDIS_URL=
UPSTASH_REDIS_TOKEN=
```

**Web (.env.local):**
```
NEXT_PUBLIC_API_URL=https://your-api.workers.dev
```

---

## Troubleshooting

### API not responding

```bash
# Check if running
curl http://localhost:8787/health

# Restart
pkill -f wrangler
pnpm dev:api
```

### Web dashboard blank

```bash
# Check if API is running (required for web)
curl http://localhost:8787/

# Restart web
pnpm dev:web
```

### CLI connection refused

```bash
# Set API URL
export FEEDFLOW_API_URL=http://localhost:8787

# Or use production
export FEEDFLOW_API_URL=https://your-api.workers.dev
```

### Feed parsing fails

- Verify the URL is a valid RSS/Atom feed
- Check if the feed requires authentication
- Some feeds block automated requests (User-Agent filtering)

---

## Examples

### End-to-End: Slack Integration

1. **Create a Slack incoming webhook:**
   - Go to https://api.slack.com/apps
   - Create app → Incoming Webhooks → Add New Webhook
   - Copy the webhook URL

2. **Create subscription:**
   ```bash
   feedflow subscribe https://hnrss.org/frontpage \
     https://hooks.slack.com/services/T.../B.../xxx \
     -f slack -i 600
   ```

3. **Test it:**
   ```bash
   feedflow trigger sub_xxx
   ```

4. **Check Slack** for the formatted message

### End-to-End: Discord Bot

1. **Create Discord webhook:**
   - Server Settings → Integrations → Webhooks → New Webhook
   - Copy webhook URL

2. **Create subscription:**
   ```bash
   feedflow subscribe https://xkcd.com/atom.xml \
     https://discord.com/api/webhooks/xxx/yyy \
     -f discord
   ```

### End-to-End: Claude Integration

1. Configure MCP server (see above)
2. Ask Claude: "What are the top stories on Hacker News right now?"
3. Claude uses `get_feed_items` tool to fetch and summarize
