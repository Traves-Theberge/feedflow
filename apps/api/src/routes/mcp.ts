import { Hono } from 'hono';
import { parseFeed } from '../lib/parser.js';
import type { Feed } from '@feedflow/schema';

export const mcpRoute = new Hono();

// MCP Server Manifest
const MCP_MANIFEST = {
  name: 'feedflow',
  version: '0.1.0',
  description: 'RSS feed parsing and transformation service',
  tools: [
    {
      name: 'get_feed_items',
      description:
        'Fetch and parse an RSS/Atom feed, returning structured items. Use this to get the latest articles, posts, or updates from any RSS feed.',
      inputSchema: {
        type: 'object',
        properties: {
          url: {
            type: 'string',
            description: 'The RSS or Atom feed URL to fetch',
          },
          limit: {
            type: 'number',
            description: 'Maximum number of items to return (default: 10, max: 50)',
            default: 10,
          },
          category: {
            type: 'string',
            description: 'Filter items by category/tag',
          },
          search: {
            type: 'string',
            description: 'Search query to filter items by title or summary',
          },
          since: {
            type: 'string',
            description: 'Only return items published after this ISO date',
          },
        },
        required: ['url'],
      },
    },
    {
      name: 'get_feed_info',
      description:
        'Get metadata about an RSS/Atom feed without fetching all items. Useful for checking feed title, description, and last update time.',
      inputSchema: {
        type: 'object',
        properties: {
          url: {
            type: 'string',
            description: 'The RSS or Atom feed URL',
          },
        },
        required: ['url'],
      },
    },
  ],
};

// GET /api/mcp - Return MCP manifest
mcpRoute.get('/mcp', (c) => {
  return c.json(MCP_MANIFEST);
});

// POST /api/mcp - Handle MCP tool calls
mcpRoute.post('/mcp', async (c) => {
  const body = await c.req.json();
  const { tool, arguments: args } = body;

  try {
    switch (tool) {
      case 'get_feed_items':
        return c.json(await handleGetFeedItems(args));

      case 'get_feed_info':
        return c.json(await handleGetFeedInfo(args));

      default:
        return c.json(
          {
            error: {
              code: 'UNKNOWN_TOOL',
              message: `Unknown tool: ${tool}`,
            },
          },
          400
        );
    }
  } catch (error) {
    return c.json(
      {
        error: {
          code: 'TOOL_ERROR',
          message: error instanceof Error ? error.message : 'Tool execution failed',
        },
      },
      500
    );
  }
});

interface GetFeedItemsArgs {
  url: string;
  limit?: number;
  category?: string;
  search?: string;
  since?: string;
}

async function handleGetFeedItems(args: GetFeedItemsArgs) {
  const feed = await parseFeed(args.url);
  let items = feed.items;

  // Apply filters
  if (args.category) {
    const cat = args.category.toLowerCase();
    items = items.filter((item) =>
      item.categories.some((c) => c.toLowerCase().includes(cat))
    );
  }

  if (args.search) {
    const query = args.search.toLowerCase();
    items = items.filter(
      (item) =>
        item.title.toLowerCase().includes(query) ||
        item.summary.toLowerCase().includes(query)
    );
  }

  if (args.since) {
    const sinceDate = new Date(args.since);
    items = items.filter((item) => new Date(item.published) > sinceDate);
  }

  // Apply limit
  const limit = Math.min(args.limit || 10, 50);
  items = items.slice(0, limit);

  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify(
          {
            feed: {
              title: feed.meta.title,
              description: feed.meta.description,
              link: feed.meta.link,
            },
            itemCount: items.length,
            items: items.map((item) => ({
              title: item.title,
              link: item.link,
              summary: item.summary,
              author: item.author?.name,
              published: item.published,
              categories: item.categories,
              readingTime: item.readingTime,
            })),
          },
          null,
          2
        ),
      },
    ],
  };
}

interface GetFeedInfoArgs {
  url: string;
}

async function handleGetFeedInfo(args: GetFeedInfoArgs) {
  const feed = await parseFeed(args.url);

  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify(
          {
            title: feed.meta.title,
            description: feed.meta.description,
            link: feed.meta.link,
            feedUrl: feed.meta.feedUrl,
            language: feed.meta.language,
            lastBuildDate: feed.meta.lastBuildDate,
            generator: feed.meta.generator,
            itemCount: feed.items.length,
            categories: [...new Set(feed.items.flatMap((i) => i.categories))].slice(0, 20),
            latestItem: feed.items[0]
              ? {
                  title: feed.items[0].title,
                  published: feed.items[0].published,
                }
              : null,
          },
          null,
          2
        ),
      },
    ],
  };
}
