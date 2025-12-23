import sanitizeHtml from 'sanitize-html';
import { convert } from 'html-to-text';

export function normalizeDate(dateStr: unknown): string | undefined {
  if (!dateStr) return undefined;

  try {
    const str = String(dateStr).trim();
    const date = new Date(str);

    if (isNaN(date.getTime())) {
      // Try common RSS date formats
      const parsed = parseRssDate(str);
      if (parsed) return parsed.toISOString();
      return undefined;
    }

    return date.toISOString();
  } catch {
    return undefined;
  }
}

function parseRssDate(dateStr: string): Date | null {
  // RFC 822 format: "Sat, 07 Sep 2024 09:00:00 GMT"
  const rfc822Match = dateStr.match(
    /(\d{1,2})\s+(\w{3})\s+(\d{4})\s+(\d{2}):(\d{2}):(\d{2})\s*(\w+)?/
  );

  if (rfc822Match) {
    const months: Record<string, number> = {
      Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5,
      Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11,
    };

    const [, day, month, year, hours, minutes, seconds] = rfc822Match;
    const monthNum = months[month];

    if (monthNum !== undefined) {
      return new Date(Date.UTC(
        parseInt(year),
        monthNum,
        parseInt(day),
        parseInt(hours),
        parseInt(minutes),
        parseInt(seconds)
      ));
    }
  }

  // ISO 8601 without timezone
  const isoMatch = dateStr.match(/(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})/);
  if (isoMatch) {
    return new Date(dateStr);
  }

  return null;
}

export function normalizeHtml(html: string): string {
  // Remove HTML tags but decode entities
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(parseInt(code, 10)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCharCode(parseInt(code, 16)))
    .trim();
}

export function sanitizeContent(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: [
      'p', 'br', 'b', 'i', 'strong', 'em', 'a', 'ul', 'ol', 'li',
      'blockquote', 'code', 'pre', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'img', 'figure', 'figcaption',
    ],
    allowedAttributes: {
      a: ['href', 'title', 'target'],
      img: ['src', 'alt', 'title', 'width', 'height'],
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs: {
          ...attribs,
          target: '_blank',
          rel: 'noopener noreferrer',
        },
      }),
    },
  });
}

export function extractTextContent(html: string): string {
  if (!html) return '';

  try {
    return convert(html, {
      wordwrap: false,
      selectors: [
        { selector: 'a', options: { ignoreHref: true } },
        { selector: 'img', format: 'skip' },
      ],
    }).trim();
  } catch {
    // Fallback: simple regex-based extraction
    return html
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
}

export function estimateReadingTime(text: string): number {
  if (!text) return 0;

  // Average reading speed: 200-250 words per minute
  const wordsPerMinute = 225;
  const words = text.split(/\s+/).filter(Boolean).length;
  const minutes = Math.ceil(words / wordsPerMinute);

  return Math.max(1, minutes);
}

export function generateId(input: string): string {
  // Simple hash function for generating IDs
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    const char = input.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return `ff_${Math.abs(hash).toString(36)}`;
}

export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;

  const truncated = text.slice(0, maxLength - 3);
  // Try to break at a word boundary
  const lastSpace = truncated.lastIndexOf(' ');

  if (lastSpace > maxLength * 0.7) {
    return truncated.slice(0, lastSpace) + '...';
  }

  return truncated + '...';
}
