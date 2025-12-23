import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { SubscribeRequestSchema } from '@feedflow/schema';
import { parseFeed } from '../lib/parser.js';
import {
  createSubscription,
  getSubscription,
  getAllSubscriptions,
  deleteSubscription,
  updateSubscription,
  filterNewItems,
  markItemsSeen,
  deliverWebhook,
} from '../lib/subscriptions.js';
import { toSlack } from '../transformers/slack.js';
import { toDiscord } from '../transformers/discord.js';
import { toTelegram } from '../transformers/telegram.js';

export const subscribeRoute = new Hono();

// Create subscription
subscribeRoute.post(
  '/subscribe',
  zValidator('json', SubscribeRequestSchema),
  async (c) => {
    const { feedUrl, webhookUrl, format, options } = c.req.valid('json');

    try {
      // Validate feed URL by parsing it
      await parseFeed(feedUrl);

      const subscription = createSubscription(feedUrl, webhookUrl, format, {
        pollInterval: options?.pollInterval,
        filters: options?.filters,
      });

      return c.json(
        {
          success: true,
          subscriptionId: subscription.id,
          status: subscription.status,
        },
        201
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create subscription';

      return c.json(
        {
          success: false,
          error: {
            code: 'SUBSCRIPTION_ERROR',
            message,
          },
        },
        400
      );
    }
  }
);

// List subscriptions
subscribeRoute.get('/subscriptions', (c) => {
  const subscriptions = getAllSubscriptions();

  return c.json({
    success: true,
    data: subscriptions.map((sub) => ({
      id: sub.id,
      feedUrl: sub.feedUrl,
      webhookUrl: sub.webhookUrl.replace(/\/[^/]+$/, '/***'), // Mask webhook URL
      format: sub.format,
      status: sub.status,
      pollInterval: sub.options.pollInterval,
      lastTriggeredAt: sub.lastTriggeredAt,
      errorCount: sub.errorCount,
      createdAt: sub.createdAt,
    })),
  });
});

// Get subscription
subscribeRoute.get('/subscriptions/:id', (c) => {
  const id = c.req.param('id');
  const subscription = getSubscription(id);

  if (!subscription) {
    return c.json(
      {
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Subscription not found',
        },
      },
      404
    );
  }

  return c.json({
    success: true,
    data: {
      ...subscription,
      webhookUrl: subscription.webhookUrl.replace(/\/[^/]+$/, '/***'),
    },
  });
});

// Delete subscription
subscribeRoute.delete('/subscriptions/:id', (c) => {
  const id = c.req.param('id');
  const deleted = deleteSubscription(id);

  if (!deleted) {
    return c.json(
      {
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Subscription not found',
        },
      },
      404
    );
  }

  return c.json({ success: true });
});

// Pause/resume subscription
subscribeRoute.post(
  '/subscriptions/:id/status',
  zValidator('json', z.object({ status: z.enum(['active', 'paused']) })),
  (c) => {
    const id = c.req.param('id');
    const { status } = c.req.valid('json');

    const updated = updateSubscription(id, { status });

    if (!updated) {
      return c.json(
        {
          success: false,
          error: {
            code: 'NOT_FOUND',
            message: 'Subscription not found',
          },
        },
        404
      );
    }

    return c.json({
      success: true,
      data: { status: updated.status },
    });
  }
);

// Trigger subscription manually (useful for testing)
subscribeRoute.post('/subscriptions/:id/trigger', async (c) => {
  const id = c.req.param('id');
  const subscription = getSubscription(id);

  if (!subscription) {
    return c.json(
      {
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Subscription not found',
        },
      },
      404
    );
  }

  try {
    const feed = await parseFeed(subscription.feedUrl, { skipCache: true });
    const newItems = filterNewItems(id, feed);

    if (newItems.length === 0) {
      return c.json({
        success: true,
        data: {
          itemsFound: 0,
          delivered: false,
          message: 'No new items to deliver',
        },
      });
    }

    // Transform feed with new items only
    const filteredFeed = { ...feed, items: newItems };
    const payload = transformForDelivery(filteredFeed, subscription.format);

    const result = await deliverWebhook(subscription, payload);

    if (result.success) {
      markItemsSeen(id, newItems.map((i) => i.id));
      updateSubscription(id, {
        lastTriggeredAt: new Date().toISOString(),
        lastItemId: newItems[0]?.id,
        errorCount: 0,
      });
    } else {
      updateSubscription(id, {
        errorCount: subscription.errorCount + 1,
        status: subscription.errorCount >= 4 ? 'error' : subscription.status,
      });
    }

    return c.json({
      success: true,
      data: {
        itemsFound: newItems.length,
        delivered: result.success,
        status: result.status,
        error: result.error,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to trigger subscription';

    return c.json(
      {
        success: false,
        error: {
          code: 'TRIGGER_ERROR',
          message,
        },
      },
      500
    );
  }
});

function transformForDelivery(feed: Parameters<typeof toSlack>[0], format: string): unknown {
  switch (format) {
    case 'slack':
      return toSlack(feed, { limit: 10 });
    case 'discord':
      return toDiscord(feed, { limit: 10 });
    case 'telegram':
      return toTelegram(feed, { limit: 5 });
    default:
      return feed;
  }
}
