import type { Feed } from '@feedflow/schema';

interface DiscordEmbed {
  title: string;
  url: string;
  description?: string;
  color: number;
  author?: {
    name: string;
    url?: string;
    icon_url?: string;
  };
  fields?: Array<{
    name: string;
    value: string;
    inline?: boolean;
  }>;
  footer?: {
    text: string;
    icon_url?: string;
  };
  timestamp?: string;
  thumbnail?: {
    url: string;
  };
  image?: {
    url: string;
  };
}

interface DiscordWebhook {
  username?: string;
  avatar_url?: string;
  content?: string;
  embeds: DiscordEmbed[];
}

interface DiscordOptions {
  limit?: number;
  template?: 'compact' | 'full';
  color?: number;
}

const DEFAULT_COLOR = 0x5865f2; // Discord blurple

export function toDiscord(feed: Feed, options?: DiscordOptions): DiscordWebhook {
  const items = feed.items.slice(0, options?.limit ?? 5);
  const isCompact = options?.template === 'compact';
  const color = options?.color ?? DEFAULT_COLOR;

  const embeds: DiscordEmbed[] = items.map((item) => {
    const embed: DiscordEmbed = {
      title: truncate(item.title, 256),
      url: item.link,
      color,
      author: {
        name: truncate(feed.meta.title, 256),
        url: feed.meta.link,
        icon_url: feed.meta.favicon,
      },
      timestamp: item.published,
    };

    if (!isCompact) {
      embed.description = truncate(item.summary, 300);

      if (item.categories.length > 0) {
        embed.fields = [
          {
            name: 'Tags',
            value: item.categories.slice(0, 5).join(', '),
            inline: true,
          },
        ];

        if (item.readingTime) {
          embed.fields.push({
            name: 'Reading Time',
            value: `${item.readingTime} min`,
            inline: true,
          });
        }
      }

      if (item.thumbnail) {
        embed.thumbnail = { url: item.thumbnail };
      }
    }

    if (item.author?.name) {
      embed.footer = {
        text: `By ${item.author.name}`,
      };
    }

    return embed;
  });

  return {
    username: truncate(feed.meta.title, 80),
    avatar_url: feed.meta.favicon,
    embeds,
  };
}

function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 3) + '...';
}
