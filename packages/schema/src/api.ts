import { z } from 'zod';
import { FeedSchema } from './feed.js';

export const ParseOptionsSchema = z.object({
  limit: z.number().min(1).max(100).optional().default(10),
  includeContent: z.boolean().optional().default(false),
});

export const ParseRequestSchema = z.object({
  url: z.string().url(),
  options: ParseOptionsSchema.optional(),
});

export const ParseResponseSchema = z.object({
  success: z.literal(true),
  data: FeedSchema,
});

export const TransformFormatSchema = z.enum([
  'slack',
  'discord',
  'telegram',
  'email',
  'json',
  'jsonld',
  'mcp',
]);

export const TransformOptionsSchema = z.object({
  limit: z.number().min(1).max(50).optional().default(5),
  template: z.enum(['compact', 'full']).optional().default('full'),
});

export const TransformRequestSchema = z.object({
  feed: FeedSchema.optional(),
  feedUrl: z.string().url().optional(),
  format: TransformFormatSchema,
  options: TransformOptionsSchema.optional(),
}).refine(
  (data) => data.feed || data.feedUrl,
  { message: 'Either feed or feedUrl must be provided' }
);

export const SubscribeFiltersSchema = z.object({
  categories: z.array(z.string()).optional(),
  titleContains: z.string().optional(),
  authorName: z.string().optional(),
});

export const SubscribeRequestSchema = z.object({
  feedUrl: z.string().url(),
  webhookUrl: z.string().url(),
  format: TransformFormatSchema,
  options: z.object({
    pollInterval: z.number().min(60).max(86400).optional().default(300),
    filters: SubscribeFiltersSchema.optional(),
  }).optional(),
});

export const SubscribeResponseSchema = z.object({
  success: z.literal(true),
  subscriptionId: z.string(),
  status: z.enum(['active', 'paused', 'error']),
});

export const ErrorResponseSchema = z.object({
  success: z.literal(false),
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
});

export type ParseOptions = z.infer<typeof ParseOptionsSchema>;
export type ParseRequest = z.infer<typeof ParseRequestSchema>;
export type ParseResponse = z.infer<typeof ParseResponseSchema>;
export type TransformFormat = z.infer<typeof TransformFormatSchema>;
export type TransformOptions = z.infer<typeof TransformOptionsSchema>;
export type TransformRequest = z.infer<typeof TransformRequestSchema>;
export type SubscribeFilters = z.infer<typeof SubscribeFiltersSchema>;
export type SubscribeRequest = z.infer<typeof SubscribeRequestSchema>;
export type SubscribeResponse = z.infer<typeof SubscribeResponseSchema>;
export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;
