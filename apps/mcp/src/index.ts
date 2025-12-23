#!/usr/bin/env node
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { parseFeed, type Feed } from './parser.js';

const server = new Server(
  {
    name: 'feedflow',
    version: '0.1.0',
  },
  {
    capabilities: {
      tools: {},
      resources: {},
    },
  }
);

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'get_feed_items',
      description:
        'Fetch and parse an RSS/Atom feed, returning structured items with title, summary, author, date, and categories. Use this to get the latest articles from blogs, news sites, or any RSS source.',
      inputSchema: {
        type: 'object' as const,
        properties: {
          url: {
            type: 'string',
            description: 'The RSS or Atom feed URL to fetch',
          },
          limit: {
            type: 'number',
            description: 'Maximum number of items to return (default: 10, max: 50)',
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
            description: 'Only return items published after this ISO date (e.g., 2024-01-01)',
          },
        },
        required: ['url'],
      },
    },
    {
      name: 'get_feed_info',
      description:
        'Get metadata about an RSS/Atom feed including title, description, and available categories. Does not return individual items.',
      inputSchema: {
        type: 'object' as const,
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
}));

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'get_feed_items': {
        const { url, limit, category, search, since } = args as {
          url: string;
          limit?: number;
          category?: string;
          search?: string;
          since?: string;
        };

        const feed = await parseFeed(url);
        let items = feed.items;

        // Apply filters
        if (category) {
          const cat = category.toLowerCase();
          items = items.filter((item) =>
            item.categories.some((c) => c.toLowerCase().includes(cat))
          );
        }

        if (search) {
          const query = search.toLowerCase();
          items = items.filter(
            (item) =>
              item.title.toLowerCase().includes(query) ||
              item.summary.toLowerCase().includes(query)
          );
        }

        if (since) {
          const sinceDate = new Date(since);
          items = items.filter((item) => new Date(item.published) > sinceDate);
        }

        // Apply limit
        const maxItems = Math.min(limit || 10, 50);
        items = items.slice(0, maxItems);

        return {
          content: [
            {
              type: 'text' as const,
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

      case 'get_feed_info': {
        const { url } = args as { url: string };
        const feed = await parseFeed(url);

        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify(
                {
                  title: feed.meta.title,
                  description: feed.meta.description,
                  link: feed.meta.link,
                  feedUrl: feed.meta.feedUrl,
                  language: feed.meta.language,
                  lastBuildDate: feed.meta.lastBuildDate,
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

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    return {
      content: [
        {
          type: 'text' as const,
          text: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        },
      ],
      isError: true,
    };
  }
});

// List resources (feeds can be accessed as resources)
server.setRequestHandler(ListResourcesRequestSchema, async () => ({
  resources: [
    {
      uri: 'feed://hacker-news',
      name: 'Hacker News',
      description: 'Top stories from Hacker News',
      mimeType: 'application/json',
    },
    {
      uri: 'feed://techcrunch',
      name: 'TechCrunch',
      description: 'Latest from TechCrunch',
      mimeType: 'application/json',
    },
  ],
}));

// Read resource
server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const { uri } = request.params;

  const feedUrls: Record<string, string> = {
    'feed://hacker-news': 'https://hnrss.org/frontpage',
    'feed://techcrunch': 'https://techcrunch.com/feed/',
  };

  const feedUrl = feedUrls[uri];
  if (!feedUrl) {
    throw new Error(`Unknown resource: ${uri}`);
  }

  const feed = await parseFeed(feedUrl);

  return {
    contents: [
      {
        uri,
        mimeType: 'application/json',
        text: JSON.stringify(feed, null, 2),
      },
    ],
  };
});

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('FeedFlow MCP server running on stdio');
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
