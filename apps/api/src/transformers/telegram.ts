import type { Feed } from '@feedflow/schema';
import { formatDistanceToNow } from 'date-fns';

interface TelegramMessage {
  parse_mode: 'HTML' | 'MarkdownV2';
  text: string;
  reply_markup?: {
    inline_keyboard: Array<Array<{ text: string; url: string }>>;
  };
}

interface TelegramOptions {
  limit?: number;
  template?: 'compact' | 'full';
}

export function toTelegram(feed: Feed, options?: TelegramOptions): TelegramMessage[] {
  const items = feed.items.slice(0, options?.limit ?? 5);
  const isCompact = options?.template === 'compact';

  return items.map((item) => {
    const hashtags = item.categories
      .slice(0, 3)
      .map((c) => `#${c.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_]/g, '')}`)
      .join(' ');

    let text: string;

    if (isCompact) {
      text = `
<b>${escapeHtml(feed.meta.title)}</b>

<b><a href="${item.link}">${escapeHtml(item.title)}</a></b>

${hashtags}
      `.trim();
    } else {
      text = `
<b>${escapeHtml(feed.meta.title)}</b>

<b><a href="${item.link}">${escapeHtml(item.title)}</a></b>

${escapeHtml(truncate(item.summary, 400))}

${hashtags}

<i>— ${item.author?.name ? escapeHtml(item.author.name) + ' • ' : ''}${formatRelativeDate(item.published)}</i>
      `.trim();
    }

    return {
      parse_mode: 'HTML' as const,
      text,
      reply_markup: {
        inline_keyboard: [
          [{ text: 'Read Article →', url: item.link }],
        ],
      },
    };
  });
}

export function toTelegramDigest(feed: Feed, options?: TelegramOptions): TelegramMessage {
  const items = feed.items.slice(0, options?.limit ?? 10);

  const itemList = items
    .map((item, i) => `${i + 1}. <a href="${item.link}">${escapeHtml(item.title)}</a>`)
    .join('\n');

  const text = `
<b>📰 ${escapeHtml(feed.meta.title)}</b>

${itemList}

<i>Updated ${formatRelativeDate(feed.parsedAt)}</i>
  `.trim();

  return {
    parse_mode: 'HTML',
    text,
    reply_markup: {
      inline_keyboard: [
        [{ text: 'View Feed →', url: feed.meta.link }],
      ],
    },
  };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 3) + '...';
}

function formatRelativeDate(dateStr: string): string {
  try {
    return formatDistanceToNow(new Date(dateStr), { addSuffix: true });
  } catch {
    return dateStr;
  }
}
