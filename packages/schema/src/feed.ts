import { z } from 'zod';

export const AuthorSchema = z.object({
  name: z.string(),
  email: z.string().email().optional(),
  url: z.string().url().optional(),
});

export const EnclosureSchema = z.object({
  url: z.string().url(),
  type: z.string(),
  length: z.number().optional(),
});

export const FeedItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  link: z.string().url(),
  author: AuthorSchema.optional(),
  published: z.string().datetime(),
  updated: z.string().datetime().optional(),
  summary: z.string(),
  content: z.string().optional(),
  contentText: z.string().optional(),
  categories: z.array(z.string()).default([]),
  enclosures: z.array(EnclosureSchema).default([]),
  thumbnail: z.string().url().optional(),
  readingTime: z.number().optional(),
});

export const FeedMetaSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().optional(),
  link: z.string().url(),
  feedUrl: z.string().url(),
  language: z.string().optional(),
  favicon: z.string().url().optional(),
  image: z.string().url().optional(),
  lastBuildDate: z.string().datetime().optional(),
  generator: z.string().optional(),
});

export const FeedSchema = z.object({
  meta: FeedMetaSchema,
  items: z.array(FeedItemSchema),
  parsedAt: z.string().datetime(),
});

export type Feed = z.infer<typeof FeedSchema>;
export type FeedItem = z.infer<typeof FeedItemSchema>;
export type FeedMeta = z.infer<typeof FeedMetaSchema>;
export type Author = z.infer<typeof AuthorSchema>;
export type Enclosure = z.infer<typeof EnclosureSchema>;
