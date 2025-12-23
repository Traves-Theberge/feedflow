import { convert } from 'html-to-text';

export interface Author {
  name: string;
  email?: string;
  url?: string;
}

export interface FeedItem {
  id: string;
  title: string;
  link: string;
  author?: Author;
  published: string;
  updated?: string;
  summary: string;
  content?: string;
  categories: string[];
  readingTime?: number;
}

export interface FeedMeta {
  id: string;
  title: string;
  description?: string;
  link: string;
  feedUrl: string;
  language?: string;
  lastBuildDate?: string;
}

export interface Feed {
  meta: FeedMeta;
  items: FeedItem[];
  parsedAt: string;
}

export async function parseFeed(url: string): Promise<Feed> {
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'FeedFlow-MCP/0.1.0',
      Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml',
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch feed: ${response.status} ${response.statusText}`);
  }

  const xml = await response.text();
  return parseXmlToFeed(xml, url);
}

function parseXmlToFeed(xml: string, feedUrl: string): Feed {
  const isAtom = xml.includes('<feed') && xml.includes('xmlns="http://www.w3.org/2005/Atom"');
  const now = new Date().toISOString();

  if (isAtom) {
    return parseAtom(xml, feedUrl, now);
  }
  return parseRss(xml, feedUrl, now);
}

function parseRss(xml: string, feedUrl: string, now: string): Feed {
  const channel = extractTag(xml, 'channel') || xml;

  const meta: FeedMeta = {
    id: generateId(feedUrl),
    title: extractText(channel, 'title') || 'Untitled Feed',
    description: extractText(channel, 'description'),
    link: extractText(channel, 'link') || feedUrl,
    feedUrl,
    language: extractText(channel, 'language'),
    lastBuildDate: normalizeDate(extractText(channel, 'lastBuildDate')),
  };

  const items: FeedItem[] = extractAllTags(channel, 'item').map((itemXml) => {
    const content = extractText(itemXml, 'content:encoded') || extractText(itemXml, 'description') || '';
    const summary = extractTextContent(content).slice(0, 500);

    return {
      id: extractText(itemXml, 'guid') || extractText(itemXml, 'link') || generateId(extractText(itemXml, 'title') || ''),
      title: cleanHtml(extractText(itemXml, 'title') || 'Untitled'),
      link: extractText(itemXml, 'link') || '',
      author: parseAuthor(extractText(itemXml, 'author') || extractText(itemXml, 'dc:creator')),
      published: normalizeDate(extractText(itemXml, 'pubDate')) || now,
      summary,
      content,
      categories: extractAllTexts(itemXml, 'category'),
      readingTime: estimateReadingTime(summary),
    };
  });

  return { meta, items, parsedAt: now };
}

function parseAtom(xml: string, feedUrl: string, now: string): Feed {
  const feed = extractTag(xml, 'feed') || xml;

  const meta: FeedMeta = {
    id: generateId(feedUrl),
    title: extractText(feed, 'title') || 'Untitled Feed',
    description: extractText(feed, 'subtitle'),
    link: extractAtomLink(feed, 'alternate') || extractAtomLink(feed) || feedUrl,
    feedUrl,
    lastBuildDate: normalizeDate(extractText(feed, 'updated')),
  };

  const items: FeedItem[] = extractAllTags(feed, 'entry').map((entryXml) => {
    const content = extractText(entryXml, 'content') || extractText(entryXml, 'summary') || '';
    const summary = extractTextContent(content).slice(0, 500);

    return {
      id: extractText(entryXml, 'id') || extractAtomLink(entryXml) || generateId(extractText(entryXml, 'title') || ''),
      title: cleanHtml(extractText(entryXml, 'title') || 'Untitled'),
      link: extractAtomLink(entryXml, 'alternate') || extractAtomLink(entryXml) || '',
      author: parseAtomAuthor(entryXml),
      published: normalizeDate(extractText(entryXml, 'published') || extractText(entryXml, 'updated')) || now,
      updated: normalizeDate(extractText(entryXml, 'updated')),
      summary,
      content,
      categories: extractAtomCategories(entryXml),
      readingTime: estimateReadingTime(summary),
    };
  });

  return { meta, items, parsedAt: now };
}

// XML helpers
function extractTag(xml: string, tagName: string): string | null {
  const match = xml.match(new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)</${tagName}>`, 'i'));
  return match ? match[0] : null;
}

function extractText(xml: string, tagName: string): string | undefined {
  // CDATA
  const cdataMatch = xml.match(new RegExp(`<${tagName}[^>]*>\\s*<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>\\s*</${tagName}>`, 'i'));
  if (cdataMatch) return cdataMatch[1].trim();

  // Regular
  const match = xml.match(new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)</${tagName}>`, 'i'));
  return match ? decodeEntities(match[1].trim()) : undefined;
}

function extractAllTags(xml: string, tagName: string): string[] {
  return xml.match(new RegExp(`<${tagName}[^>]*>[\\s\\S]*?</${tagName}>`, 'gi')) || [];
}

function extractAllTexts(xml: string, tagName: string): string[] {
  return extractAllTags(xml, tagName)
    .map((tag) => extractText(tag, tagName))
    .filter((t): t is string => !!t);
}

function extractAtomLink(xml: string, rel?: string): string | undefined {
  const pattern = rel
    ? new RegExp(`<link[^>]+rel=["']${rel}["'][^>]+href=["']([^"']+)["']`, 'i')
    : /<link[^>]+href=["']([^"']+)["']/i;
  const match = xml.match(pattern);
  return match ? match[1] : undefined;
}

function extractAtomCategories(xml: string): string[] {
  const matches = xml.match(/<category[^>]+term=["']([^"']+)["']/gi) || [];
  return matches
    .map((m) => m.match(/term=["']([^"']+)["']/i)?.[1])
    .filter((t): t is string => !!t);
}

function parseAtomAuthor(xml: string): Author | undefined {
  const authorTag = extractTag(xml, 'author');
  if (!authorTag) return undefined;
  const name = extractText(authorTag, 'name');
  if (!name) return undefined;
  return {
    name,
    email: extractText(authorTag, 'email'),
    url: extractText(authorTag, 'uri'),
  };
}

function parseAuthor(author: string | undefined): Author | undefined {
  if (!author) return undefined;
  const emailMatch = author.match(/^(.+?)\s*<([^>]+)>$/);
  if (emailMatch) return { name: emailMatch[1].trim(), email: emailMatch[2].trim() };
  return { name: author };
}

function decodeEntities(text: string): string {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, c) => String.fromCharCode(+c))
    .replace(/&#x([0-9a-f]+);/gi, (_, c) => String.fromCharCode(parseInt(c, 16)));
}

function cleanHtml(text: string): string {
  return decodeEntities(text.replace(/<[^>]*>/g, '')).trim();
}

function extractTextContent(html: string): string {
  try {
    return convert(html, { wordwrap: false, selectors: [{ selector: 'a', options: { ignoreHref: true } }] }).trim();
  } catch {
    return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }
}

function normalizeDate(dateStr: string | undefined): string | undefined {
  if (!dateStr) return undefined;
  try {
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? undefined : d.toISOString();
  } catch {
    return undefined;
  }
}

function estimateReadingTime(text: string): number {
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 225));
}

function generateId(input: string): string {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = ((hash << 5) - hash + input.charCodeAt(i)) | 0;
  }
  return `ff_${Math.abs(hash).toString(36)}`;
}
