const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8787';

export interface FeedMeta {
  id: string;
  title: string;
  description?: string;
  link: string;
  feedUrl: string;
  language?: string;
  favicon?: string;
  lastBuildDate?: string;
}

export interface FeedItem {
  id: string;
  title: string;
  link: string;
  author?: { name: string; email?: string };
  published: string;
  summary: string;
  categories: string[];
  readingTime?: number;
}

export interface Feed {
  meta: FeedMeta;
  items: FeedItem[];
  parsedAt: string;
}

export interface Subscription {
  id: string;
  feedUrl: string;
  webhookUrl: string;
  format: string;
  status: 'active' | 'paused' | 'error';
  pollInterval: number;
  lastTriggeredAt?: string;
  errorCount: number;
  createdAt: string;
}

export async function parseFeed(url: string, options?: { limit?: number }): Promise<Feed> {
  const res = await fetch(`${API_URL}/api/parse`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url, options }),
  });

  const data = await res.json();
  if (!data.success) throw new Error(data.error?.message || 'Failed to parse feed');
  return data.data;
}

export async function transformFeed(
  feedUrl: string,
  format: string,
  options?: { limit?: number; template?: string }
): Promise<unknown> {
  const res = await fetch(`${API_URL}/api/transform`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ feedUrl, format, options }),
  });

  const data = await res.json();
  if (!data.success) throw new Error(data.error?.message || 'Failed to transform');
  return data.data;
}

export async function getSubscriptions(): Promise<Subscription[]> {
  const res = await fetch(`${API_URL}/api/subscriptions`);
  const data = await res.json();
  if (!data.success) throw new Error(data.error?.message || 'Failed to fetch subscriptions');
  return data.data;
}

export async function createSubscription(
  feedUrl: string,
  webhookUrl: string,
  format: string
): Promise<{ subscriptionId: string; status: string }> {
  const res = await fetch(`${API_URL}/api/subscribe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ feedUrl, webhookUrl, format }),
  });

  const data = await res.json();
  if (!data.success) throw new Error(data.error?.message || 'Failed to create subscription');
  return data;
}

export async function deleteSubscription(id: string): Promise<void> {
  const res = await fetch(`${API_URL}/api/subscriptions/${id}`, {
    method: 'DELETE',
  });

  const data = await res.json();
  if (!data.success) throw new Error(data.error?.message || 'Failed to delete subscription');
}

export async function triggerSubscription(id: string): Promise<{ itemsFound: number; delivered: boolean }> {
  const res = await fetch(`${API_URL}/api/subscriptions/${id}/trigger`, {
    method: 'POST',
  });

  const data = await res.json();
  if (!data.success) throw new Error(data.error?.message || 'Failed to trigger subscription');
  return data.data;
}
