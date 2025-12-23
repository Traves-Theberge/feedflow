import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { ParseRequestSchema, type ParseOptions } from '@feedflow/schema';
import { parseFeed } from '../lib/parser.js';

export const parseRoute = new Hono();

parseRoute.post(
  '/parse',
  zValidator('json', ParseRequestSchema),
  async (c) => {
    const { url, options } = c.req.valid('json');
    const opts: ParseOptions = {
      limit: options?.limit ?? 10,
      includeContent: options?.includeContent ?? false,
    };

    try {
      const feed = await parseFeed(url);

      // Apply options
      let items = feed.items;

      if (opts.limit && opts.limit < items.length) {
        items = items.slice(0, opts.limit);
      }

      if (!opts.includeContent) {
        items = items.map((item) => ({
          ...item,
          content: undefined,
          contentText: undefined,
        }));
      }

      return c.json({
        success: true,
        data: {
          ...feed,
          items,
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to parse feed';

      return c.json(
        {
          success: false,
          error: {
            code: 'PARSE_ERROR',
            message,
          },
        },
        400
      );
    }
  }
);

// GET endpoint for quick parsing
parseRoute.get('/parse', async (c) => {
  const url = c.req.query('url');
  const limit = parseInt(c.req.query('limit') || '10', 10);

  if (!url) {
    return c.json(
      {
        success: false,
        error: {
          code: 'MISSING_URL',
          message: 'URL query parameter is required',
        },
      },
      400
    );
  }

  try {
    const feed = await parseFeed(url);
    const items = feed.items.slice(0, limit).map((item) => ({
      ...item,
      content: undefined,
      contentText: undefined,
    }));

    return c.json({
      success: true,
      data: {
        ...feed,
        items,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to parse feed';

    return c.json(
      {
        success: false,
        error: {
          code: 'PARSE_ERROR',
          message,
        },
      },
      400
    );
  }
});
