import type { Feed, TransformFormat } from '@feedflow/schema';

export interface Subscription {
  id: string;
  feedUrl: string;
  webhookUrl: string;
  format: TransformFormat;
  status: 'active' | 'paused' | 'error';
  options: {
    pollInterval: number;
    filters?: {
      categories?: string[];
      titleContains?: string;
      authorName?: string;
    };
  };
  lastTriggeredAt?: string;
  lastItemId?: string;
  errorCount: number;
  createdAt: string;
}

// In-memory store (replace with Turso in production)
const subscriptions = new Map<string, Subscription>();
const seenItems = new Map<string, Set<string>>();

export function generateSubscriptionId(): string {
  return `sub_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createSubscription(
  feedUrl: string,
  webhookUrl: string,
  format: TransformFormat,
  options?: Partial<Subscription['options']>
): Subscription {
  const id = generateSubscriptionId();
  const subscription: Subscription = {
    id,
    feedUrl,
    webhookUrl,
    format,
    status: 'active',
    options: {
      pollInterval: options?.pollInterval ?? 300,
      filters: options?.filters,
    },
    errorCount: 0,
    createdAt: new Date().toISOString(),
  };

  subscriptions.set(id, subscription);
  seenItems.set(id, new Set());

  return subscription;
}

export function getSubscription(id: string): Subscription | undefined {
  return subscriptions.get(id);
}

export function getAllSubscriptions(): Subscription[] {
  return Array.from(subscriptions.values());
}

export function updateSubscription(id: string, updates: Partial<Subscription>): Subscription | undefined {
  const sub = subscriptions.get(id);
  if (!sub) return undefined;

  const updated = { ...sub, ...updates };
  subscriptions.set(id, updated);
  return updated;
}

export function deleteSubscription(id: string): boolean {
  seenItems.delete(id);
  return subscriptions.delete(id);
}

export function filterNewItems(subscriptionId: string, feed: Feed): Feed['items'] {
  const seen = seenItems.get(subscriptionId) || new Set();
  const subscription = subscriptions.get(subscriptionId);

  let newItems = feed.items.filter((item) => !seen.has(item.id));

  // Apply filters
  if (subscription?.options.filters) {
    const { categories, titleContains, authorName } = subscription.options.filters;

    if (categories && categories.length > 0) {
      newItems = newItems.filter((item) =>
        item.categories.some((cat) => categories.includes(cat))
      );
    }

    if (titleContains) {
      const query = titleContains.toLowerCase();
      newItems = newItems.filter((item) =>
        item.title.toLowerCase().includes(query)
      );
    }

    if (authorName) {
      const query = authorName.toLowerCase();
      newItems = newItems.filter((item) =>
        item.author?.name.toLowerCase().includes(query)
      );
    }
  }

  return newItems;
}

export function markItemsSeen(subscriptionId: string, itemIds: string[]): void {
  const seen = seenItems.get(subscriptionId);
  if (seen) {
    for (const id of itemIds) {
      seen.add(id);
    }
    // Keep only last 1000 items to prevent memory bloat
    if (seen.size > 1000) {
      const arr = Array.from(seen);
      seenItems.set(subscriptionId, new Set(arr.slice(-1000)));
    }
  }
}

export async function deliverWebhook(
  subscription: Subscription,
  payload: unknown
): Promise<{ success: boolean; status?: number; error?: string }> {
  try {
    const response = await fetch(subscription.webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'FeedFlow/0.1.0',
        'X-FeedFlow-Subscription': subscription.id,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      return {
        success: false,
        status: response.status,
        error: `HTTP ${response.status}: ${response.statusText}`,
      };
    }

    return { success: true, status: response.status };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}
