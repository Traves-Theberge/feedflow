import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { TransformRequestSchema, type Feed, type TransformFormat } from '@feedflow/schema';
import { parseFeed } from '../lib/parser.js';
import { toSlack } from '../transformers/slack.js';
import { toDiscord } from '../transformers/discord.js';
import { toTelegram } from '../transformers/telegram.js';
import { toJsonLd } from '../transformers/jsonld.js';
import { toEmail } from '../transformers/email.js';

export const transformRoute = new Hono();

transformRoute.post(
  '/transform',
  zValidator('json', TransformRequestSchema),
  async (c) => {
    const { feed: providedFeed, feedUrl, format, options } = c.req.valid('json');
    const opts = {
      limit: options?.limit ?? 5,
      template: options?.template ?? 'full',
    };

    try {
      let feed: Feed;

      if (providedFeed) {
        feed = providedFeed;
      } else if (feedUrl) {
        feed = await parseFeed(feedUrl);
      } else {
        return c.json(
          {
            success: false,
            error: {
              code: 'MISSING_FEED',
              message: 'Either feed or feedUrl must be provided',
            },
          },
          400
        );
      }

      // Apply limit
      if (opts.limit < feed.items.length) {
        feed = { ...feed, items: feed.items.slice(0, opts.limit) };
      }

      const transformed = transformFeed(feed, format, opts);

      return c.json({
        success: true,
        format,
        data: transformed,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to transform feed';

      return c.json(
        {
          success: false,
          error: {
            code: 'TRANSFORM_ERROR',
            message,
          },
        },
        400
      );
    }
  }
);

function transformFeed(
  feed: Feed,
  format: TransformFormat,
  options: { limit: number; template: 'compact' | 'full' }
): unknown {
  switch (format) {
    case 'slack':
      return toSlack(feed, options);
    case 'discord':
      return toDiscord(feed, options);
    case 'telegram':
      return toTelegram(feed, options);
    case 'jsonld':
      return toJsonLd(feed);
    case 'json':
      return feed;
    case 'email':
      return toEmail(feed, { limit: options.limit, template: options.template === 'compact' ? 'digest' : 'digest' });
    case 'mcp':
      return {
        items: feed.items.map((i) => ({
          title: i.title,
          link: i.link,
          summary: i.summary,
          author: i.author?.name,
          published: i.published,
          categories: i.categories,
        })),
      };
    default:
      throw new Error(`Unsupported format: ${format}`);
  }
}
