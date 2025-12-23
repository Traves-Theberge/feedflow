import type { Feed, FeedItem, FeedMeta, Author, Enclosure } from '@feedflow/schema';
import { normalizeDate, normalizeHtml, extractTextContent, estimateReadingTime, generateId } from './normalizer.js';
import { getCachedFeed, setCachedFeed } from './cache.js';

interface RawFeedData {
  type: 'rss2' | 'rss1' | 'atom';
  channel?: Record<string, unknown>;
  items: Record<string, unknown>[];
}

interface ParseOptions {
  skipCache?: boolean;
  cacheTtl?: number;
}

export async function parseFeed(url: string, options: ParseOptions = {}): Promise<Feed> {
  // Check cache first
  if (!options.skipCache) {
    const cached = getCachedFeed(url);
    if (cached) {
      return cached;
    }
  }
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'FeedFlow/0.1.0 (+https://feedflow.dev)',
      Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml',
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch feed: ${response.status} ${response.statusText}`);
  }

  const xml = await response.text();
  const rawData = parseXml(xml);
  const feed = normalizeFeed(rawData, url);

  // Cache the result
  setCachedFeed(url, feed, options.cacheTtl);

  return feed;
}

function parseXml(xml: string): RawFeedData {
  // Detect feed type and extract data
  const isAtom = xml.includes('<feed') && xml.includes('xmlns="http://www.w3.org/2005/Atom"');
  const isRss1 = xml.includes('xmlns="http://purl.org/rss/1.0/"');

  if (isAtom) {
    return parseAtom(xml);
  } else if (isRss1) {
    return parseRss1(xml);
  } else {
    return parseRss2(xml);
  }
}

function parseRss2(xml: string): RawFeedData {
  const channel = extractTag(xml, 'channel') || xml;

  return {
    type: 'rss2',
    channel: {
      title: extractTagContent(channel, 'title'),
      link: extractTagContent(channel, 'link'),
      description: extractTagContent(channel, 'description'),
      language: extractTagContent(channel, 'language'),
      lastBuildDate: extractTagContent(channel, 'lastBuildDate'),
      pubDate: extractTagContent(channel, 'pubDate'),
      generator: extractTagContent(channel, 'generator'),
      image: extractTagContent(extractTag(channel, 'image') || '', 'url'),
    },
    items: extractAllTags(channel, 'item').map((itemXml) => ({
      title: extractTagContent(itemXml, 'title'),
      link: extractTagContent(itemXml, 'link'),
      guid: extractTagContent(itemXml, 'guid'),
      description: extractTagContent(itemXml, 'description'),
      content: extractTagContent(itemXml, 'content:encoded') || extractTagContent(itemXml, 'content'),
      pubDate: extractTagContent(itemXml, 'pubDate'),
      author: extractTagContent(itemXml, 'author') || extractTagContent(itemXml, 'dc:creator'),
      categories: extractAllTagContents(itemXml, 'category'),
      enclosure: extractEnclosure(itemXml),
      thumbnail: extractMediaThumbnail(itemXml),
    })),
  };
}

function parseRss1(xml: string): RawFeedData {
  const channel = extractTag(xml, 'channel') || '';

  return {
    type: 'rss1',
    channel: {
      title: extractTagContent(channel, 'title'),
      link: extractTagContent(channel, 'link'),
      description: extractTagContent(channel, 'description'),
    },
    items: extractAllTags(xml, 'item').map((itemXml) => ({
      title: extractTagContent(itemXml, 'title'),
      link: extractTagContent(itemXml, 'link'),
      description: extractTagContent(itemXml, 'description'),
      pubDate: extractTagContent(itemXml, 'dc:date'),
      author: extractTagContent(itemXml, 'dc:creator'),
    })),
  };
}

function parseAtom(xml: string): RawFeedData {
  const feed = extractTag(xml, 'feed') || xml;

  return {
    type: 'atom',
    channel: {
      title: extractTagContent(feed, 'title'),
      link: extractAtomLink(feed, 'alternate') || extractAtomLink(feed),
      feedLink: extractAtomLink(feed, 'self'),
      subtitle: extractTagContent(feed, 'subtitle'),
      updated: extractTagContent(feed, 'updated'),
      id: extractTagContent(feed, 'id'),
      generator: extractTagContent(feed, 'generator'),
      icon: extractTagContent(feed, 'icon'),
      logo: extractTagContent(feed, 'logo'),
    },
    items: extractAllTags(feed, 'entry').map((entryXml) => ({
      title: extractTagContent(entryXml, 'title'),
      link: extractAtomLink(entryXml, 'alternate') || extractAtomLink(entryXml),
      id: extractTagContent(entryXml, 'id'),
      summary: extractTagContent(entryXml, 'summary'),
      content: extractTagContent(entryXml, 'content'),
      published: extractTagContent(entryXml, 'published'),
      updated: extractTagContent(entryXml, 'updated'),
      author: extractAtomAuthor(entryXml),
      categories: extractAtomCategories(entryXml),
    })),
  };
}

function normalizeFeed(raw: RawFeedData, feedUrl: string): Feed {
  const channel = raw.channel || {};
  const now = new Date().toISOString();

  const meta: FeedMeta = {
    id: generateId(feedUrl),
    title: String(channel.title || 'Untitled Feed'),
    description: channel.description ? String(channel.description) : undefined,
    link: normalizeLink(channel.link) || feedUrl.replace(/\/feed\/?.*$/, ''),
    feedUrl,
    language: channel.language ? String(channel.language) : undefined,
    favicon: deriveFavicon(channel.link ? String(channel.link) : feedUrl),
    image: channel.image ? String(channel.image) : (channel.logo ? String(channel.logo) : undefined),
    lastBuildDate: normalizeDate(channel.lastBuildDate || channel.updated || channel.pubDate),
    generator: channel.generator ? String(channel.generator) : undefined,
  };

  const items: FeedItem[] = raw.items.map((item) => {
    const content = String(item.content || item.description || '');
    const summary = String(item.summary || item.description || '');
    const contentText = extractTextContent(content || summary);

    return {
      id: String(item.id || item.guid || item.link || generateId(String(item.title))),
      title: normalizeHtml(String(item.title || 'Untitled')),
      link: normalizeLink(item.link) || '',
      author: normalizeAuthor(item.author),
      published: normalizeDate(item.published || item.pubDate || item.updated) || now,
      updated: normalizeDate(item.updated),
      summary: extractTextContent(summary).slice(0, 500),
      content: content || undefined,
      contentText: contentText || undefined,
      categories: Array.isArray(item.categories) ? item.categories.map(String) : [],
      enclosures: item.enclosure ? [item.enclosure as Enclosure] : [],
      thumbnail: item.thumbnail ? String(item.thumbnail) : extractImageFromContent(content),
      readingTime: estimateReadingTime(contentText || summary),
    };
  });

  return {
    meta,
    items,
    parsedAt: now,
  };
}

// Helper functions for XML parsing
function extractTag(xml: string, tagName: string): string | null {
  // Handle namespaced tags
  const patterns = [
    new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)</${tagName}>`, 'i'),
    new RegExp(`<${tagName}[^>]*/>`, 'i'),
  ];

  for (const pattern of patterns) {
    const match = xml.match(pattern);
    if (match) return match[0];
  }
  return null;
}

function extractTagContent(xml: string, tagName: string): string | null {
  // Handle CDATA
  const cdataPattern = new RegExp(
    `<${tagName}[^>]*>\\s*<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>\\s*</${tagName}>`,
    'i'
  );
  const cdataMatch = xml.match(cdataPattern);
  if (cdataMatch) return cdataMatch[1].trim();

  // Handle regular content
  const pattern = new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)</${tagName}>`, 'i');
  const match = xml.match(pattern);
  if (match) return decodeXmlEntities(match[1].trim());

  return null;
}

function extractAllTags(xml: string, tagName: string): string[] {
  const pattern = new RegExp(`<${tagName}[^>]*>[\\s\\S]*?</${tagName}>`, 'gi');
  return xml.match(pattern) || [];
}

function extractAllTagContents(xml: string, tagName: string): string[] {
  const tags = extractAllTags(xml, tagName);
  return tags.map((tag) => extractTagContent(tag, tagName) || '').filter(Boolean);
}

function extractEnclosure(xml: string): Enclosure | null {
  const match = xml.match(/<enclosure[^>]+>/i);
  if (!match) return null;

  const url = extractAttribute(match[0], 'url');
  const type = extractAttribute(match[0], 'type');
  const length = extractAttribute(match[0], 'length');

  if (!url) return null;

  return {
    url,
    type: type || 'application/octet-stream',
    length: length ? parseInt(length, 10) : undefined,
  };
}

function extractMediaThumbnail(xml: string): string | null {
  // media:thumbnail
  const mediaMatch = xml.match(/<media:thumbnail[^>]+url=["']([^"']+)["']/i);
  if (mediaMatch) return mediaMatch[1];

  // media:content with medium="image"
  const contentMatch = xml.match(/<media:content[^>]+url=["']([^"']+)["'][^>]*medium=["']image["']/i);
  if (contentMatch) return contentMatch[1];

  return null;
}

function extractAtomLink(xml: string, rel?: string): string | null {
  const pattern = rel
    ? new RegExp(`<link[^>]+rel=["']${rel}["'][^>]+href=["']([^"']+)["']`, 'i')
    : /<link[^>]+href=["']([^"']+)["']/i;

  const match = xml.match(pattern);
  if (match) return match[1];

  // Try alternate pattern (href before rel)
  if (rel) {
    const altPattern = new RegExp(`<link[^>]+href=["']([^"']+)["'][^>]+rel=["']${rel}["']`, 'i');
    const altMatch = xml.match(altPattern);
    if (altMatch) return altMatch[1];
  }

  return null;
}

function extractAtomAuthor(xml: string): Record<string, string> | null {
  const authorTag = extractTag(xml, 'author');
  if (!authorTag) return null;

  return {
    name: extractTagContent(authorTag, 'name') || '',
    email: extractTagContent(authorTag, 'email') || '',
    uri: extractTagContent(authorTag, 'uri') || '',
  };
}

function extractAtomCategories(xml: string): string[] {
  const matches = xml.match(/<category[^>]+term=["']([^"']+)["']/gi) || [];
  return matches.map((match) => {
    const termMatch = match.match(/term=["']([^"']+)["']/i);
    return termMatch ? termMatch[1] : '';
  }).filter(Boolean);
}

function extractAttribute(tag: string, attr: string): string | null {
  const pattern = new RegExp(`${attr}=["']([^"']+)["']`, 'i');
  const match = tag.match(pattern);
  return match ? match[1] : null;
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(parseInt(code, 10)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCharCode(parseInt(code, 16)));
}

function normalizeLink(link: unknown): string {
  if (!link) return '';
  const str = String(link).trim();
  // Handle Atom link objects
  if (str.startsWith('{')) return '';
  return str;
}

function normalizeAuthor(author: unknown): Author | undefined {
  if (!author) return undefined;

  if (typeof author === 'object' && author !== null) {
    const obj = author as Record<string, string>;
    if (obj.name) {
      return {
        name: obj.name,
        email: obj.email || undefined,
        url: obj.uri || obj.url || undefined,
      };
    }
  }

  if (typeof author === 'string') {
    // Parse "Name <email>" format
    const emailMatch = author.match(/^(.+?)\s*<([^>]+)>$/);
    if (emailMatch) {
      return {
        name: emailMatch[1].trim(),
        email: emailMatch[2].trim(),
      };
    }
    // Parse "email (Name)" format
    const parenMatch = author.match(/^([^\s]+)\s*\(([^)]+)\)$/);
    if (parenMatch) {
      return {
        name: parenMatch[2].trim(),
        email: parenMatch[1].trim(),
      };
    }
    return { name: author };
  }

  return undefined;
}

function deriveFavicon(link: string): string | undefined {
  try {
    const url = new URL(link);
    return `${url.origin}/favicon.ico`;
  } catch {
    return undefined;
  }
}

function extractImageFromContent(content: string): string | undefined {
  const imgMatch = content.match(/<img[^>]+src=["']([^"']+)["']/i);
  return imgMatch ? imgMatch[1] : undefined;
}
