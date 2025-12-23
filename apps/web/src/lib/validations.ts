import { z } from 'zod';

// URL validation helper
const urlSchema = z.string().url('Please enter a valid URL').min(1, 'URL is required');

// Feed URL validation - accepts common RSS/Atom feed patterns
export const feedUrlSchema = urlSchema.refine(
  (url) => {
    try {
      const parsed = new URL(url);
      return ['http:', 'https:'].includes(parsed.protocol);
    } catch {
      return false;
    }
  },
  { message: 'URL must use HTTP or HTTPS protocol' }
);

// Webhook URL validation
export const webhookUrlSchema = urlSchema.refine(
  (url) => {
    try {
      const parsed = new URL(url);
      return ['http:', 'https:'].includes(parsed.protocol);
    } catch {
      return false;
    }
  },
  { message: 'Webhook URL must use HTTP or HTTPS protocol' }
);

// Output format options
export const outputFormats = ['json', 'slack', 'discord', 'telegram', 'email', 'jsonld'] as const;
export type OutputFormat = (typeof outputFormats)[number];

export const outputFormatSchema = z.enum(outputFormats, {
  errorMap: () => ({ message: 'Please select a valid output format' }),
});

// Subscription format options (subset of output formats for webhooks)
export const subscriptionFormats = ['slack', 'discord', 'telegram', 'json'] as const;
export type SubscriptionFormat = (typeof subscriptionFormats)[number];

export const subscriptionFormatSchema = z.enum(subscriptionFormats, {
  errorMap: () => ({ message: 'Please select a valid delivery format' }),
});

// Parse feed form schema
export const parseFeedSchema = z.object({
  url: feedUrlSchema,
});

export type ParseFeedInput = z.infer<typeof parseFeedSchema>;

// Transform feed form schema
export const transformFeedSchema = z.object({
  feedUrl: feedUrlSchema,
  format: outputFormatSchema,
  limit: z.number().min(1).max(100).optional().default(10),
});

export type TransformFeedInput = z.infer<typeof transformFeedSchema>;

// Create subscription form schema
export const createSubscriptionSchema = z.object({
  feedUrl: feedUrlSchema,
  webhookUrl: webhookUrlSchema,
  format: subscriptionFormatSchema,
});

export type CreateSubscriptionInput = z.infer<typeof createSubscriptionSchema>;

// Validation helper function
export function validateUrl(url: string): { valid: boolean; error?: string } {
  try {
    const parsed = new URL(url);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return { valid: false, error: 'URL must use HTTP or HTTPS protocol' };
    }
    return { valid: true };
  } catch {
    return { valid: false, error: 'Invalid URL format' };
  }
}

// Format information for UI display
export const formatInfo: Record<OutputFormat, { label: string; description: string }> = {
  json: { label: 'JSON', description: 'Universal feed schema' },
  slack: { label: 'Slack', description: 'Block Kit format' },
  discord: { label: 'Discord', description: 'Rich embeds' },
  telegram: { label: 'Telegram', description: 'HTML format' },
  email: { label: 'Email', description: 'MJML template' },
  jsonld: { label: 'JSON-LD', description: 'Structured data' },
};

export const subscriptionFormatInfo: Record<SubscriptionFormat, { label: string; description: string }> = {
  slack: { label: 'Slack', description: 'Block Kit format' },
  discord: { label: 'Discord', description: 'Rich embeds' },
  telegram: { label: 'Telegram', description: 'HTML format' },
  json: { label: 'JSON', description: 'Raw JSON payload' },
};
