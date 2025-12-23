import type { Feed } from '@feedflow/schema';
import { formatDistanceToNow } from 'date-fns';

interface SlackBlock {
  type: string;
  text?: { type: string; text: string; emoji?: boolean };
  accessory?: { type: string; image_url: string; alt_text: string };
  elements?: Array<{ type: string; text: string }>;
  image_url?: string;
  alt_text?: string;
}

interface SlackMessage {
  blocks: SlackBlock[];
}

interface SlackOptions {
  limit?: number;
  template?: 'compact' | 'full';
}

export function toSlack(feed: Feed, options?: SlackOptions): SlackMessage {
  const items = feed.items.slice(0, options?.limit ?? 5);
  const isCompact = options?.template === 'compact';

  const blocks: SlackBlock[] = [
    {
      type: 'header',
      text: {
        type: 'plain_text',
        text: truncate(feed.meta.title, 150),
        emoji: true,
      },
    },
  ];

  if (feed.meta.description && !isCompact) {
    blocks.push({
      type: 'context',
      elements: [
        {
          type: 'mrkdwn',
          text: truncate(feed.meta.description, 200),
        },
      ],
    });
  }

  blocks.push({ type: 'divider' } as SlackBlock);

  for (const item of items) {
    const section: SlackBlock = {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: isCompact
          ? `*<${item.link}|${escapeSlack(item.title)}>*`
          : `*<${item.link}|${escapeSlack(item.title)}>*\n${escapeSlack(truncate(item.summary, 200))}`,
      },
    };

    if (item.thumbnail && !isCompact) {
      section.accessory = {
        type: 'image',
        image_url: item.thumbnail,
        alt_text: item.title,
      };
    }

    blocks.push(section);

    const contextElements: Array<{ type: string; text: string }> = [];

    if (item.author?.name) {
      contextElements.push({
        type: 'mrkdwn',
        text: `✍️ ${escapeSlack(item.author.name)}`,
      });
    }

    contextElements.push({
      type: 'mrkdwn',
      text: `📅 ${formatRelativeDate(item.published)}`,
    });

    if (item.readingTime) {
      contextElements.push({
        type: 'mrkdwn',
        text: `⏱️ ${item.readingTime} min read`,
      });
    }

    if (!isCompact) {
      for (const category of item.categories.slice(0, 3)) {
        contextElements.push({
          type: 'mrkdwn',
          text: `\`${escapeSlack(category)}\``,
        });
      }
    }

    blocks.push({
      type: 'context',
      elements: contextElements,
    });

    blocks.push({ type: 'divider' } as SlackBlock);
  }

  // Footer
  blocks.push({
    type: 'context',
    elements: [
      {
        type: 'mrkdwn',
        text: `📡 <${feed.meta.link}|${escapeSlack(feed.meta.title)}> • Powered by FeedFlow`,
      },
    ],
  });

  return { blocks };
}

function escapeSlack(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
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
