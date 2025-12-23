# FeedFlow Quick Start

## 1. Install & Build

```bash
cd feedflow
pnpm install
pnpm --filter @feedflow/schema build
```

## 2. Start Servers

**Option A: Use the start script**
```bash
./start.sh        # Starts both API and Web
./start.sh api    # API only
./start.sh web    # Web only (requires API running)
```

**Option B: Manual**
```bash
# Terminal 1 - API (REQUIRED)
pnpm dev:api
# Running at http://localhost:8787

# Terminal 2 - Web Dashboard
pnpm dev:web
# Running at http://localhost:3000
```

## 3. Verify

```bash
# API health check
curl http://localhost:8787/health
# Should return: {"status":"ok"}

# Parse a feed
curl -X POST http://localhost:8787/api/parse \
  -H "Content-Type: application/json" \
  -d '{"url": "https://xkcd.com/atom.xml"}'
```

## 4. Use the Dashboard

1. Open http://localhost:3000
2. Paste an RSS URL: `https://hnrss.org/frontpage`
3. Click **Parse**
4. View items on left, switch output formats on right

## 5. Use the CLI

```bash
# Build CLI
pnpm --filter @feedflow/cli build

# Parse feed
node apps/cli/dist/index.js parse https://hnrss.org/frontpage -l 5

# Transform to Slack format
node apps/cli/dist/index.js transform https://xkcd.com/atom.xml -f slack
```

## Common Issues

### "Failed to fetch" in dashboard
→ API is not running. Start it with `pnpm dev:api`

### Port already in use
```bash
# Kill existing processes
pkill -f wrangler
pkill -f "next dev"
```

### CLI: Connection refused
```bash
# Make sure API is running
curl http://localhost:8787/health
```

## Quick API Examples

```bash
# Parse Hacker News
curl -X POST http://localhost:8787/api/parse \
  -H "Content-Type: application/json" \
  -d '{"url": "https://hnrss.org/frontpage", "options": {"limit": 5}}'

# Transform to Discord format
curl -X POST http://localhost:8787/api/transform \
  -H "Content-Type: application/json" \
  -d '{"feedUrl": "https://xkcd.com/atom.xml", "format": "discord"}'

# Get feed info
curl -X POST http://localhost:8787/api/parse \
  -H "Content-Type: application/json" \
  -d '{"url": "https://techcrunch.com/feed/", "options": {"limit": 1}}'
```

## Sample RSS Feeds to Try

| Feed | URL |
|------|-----|
| Hacker News | `https://hnrss.org/frontpage` |
| xkcd | `https://xkcd.com/atom.xml` |
| TechCrunch | `https://techcrunch.com/feed/` |
| The Verge | `https://www.theverge.com/rss/index.xml` |
| Ars Technica | `https://feeds.arstechnica.com/arstechnica/index` |
| Lobsters | `https://lobste.rs/rss` |

## Next Steps

- Read the full [GUIDE.md](./GUIDE.md) for detailed documentation
- Set up [MCP server](./GUIDE.md#mcp-server) for Claude integration
- Create [webhook subscriptions](./GUIDE.md#webhook-subscriptions)
