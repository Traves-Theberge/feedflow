import type { Feed } from '@feedflow/schema';

interface JsonLdDataFeed {
  '@context': string;
  '@type': string;
  name: string;
  description?: string;
  url: string;
  publisher: {
    '@type': string;
    name: string;
    url: string;
    logo?: {
      '@type': string;
      url: string;
    };
  };
  dataFeedElement: Array<{
    '@type': string;
    dateCreated: string;
    item: {
      '@type': string;
      '@id': string;
      headline: string;
      url: string;
      author?: {
        '@type': string;
        name: string;
        email?: string;
        url?: string;
      };
      datePublished: string;
      dateModified?: string;
      description: string;
      articleBody?: string;
      keywords?: string;
      image?: string;
      thumbnailUrl?: string;
    };
  }>;
}

export function toJsonLd(feed: Feed): JsonLdDataFeed {
  return {
    '@context': 'https://schema.org',
    '@type': 'DataFeed',
    name: feed.meta.title,
    description: feed.meta.description,
    url: feed.meta.feedUrl,
    publisher: {
      '@type': 'Organization',
      name: feed.meta.title,
      url: feed.meta.link,
      logo: feed.meta.image
        ? {
            '@type': 'ImageObject',
            url: feed.meta.image,
          }
        : undefined,
    },
    dataFeedElement: feed.items.map((item) => ({
      '@type': 'DataFeedItem',
      dateCreated: item.published,
      item: {
        '@type': 'Article',
        '@id': item.id,
        headline: item.title,
        url: item.link,
        author: item.author
          ? {
              '@type': 'Person',
              name: item.author.name,
              email: item.author.email,
              url: item.author.url,
            }
          : undefined,
        datePublished: item.published,
        dateModified: item.updated,
        description: item.summary,
        articleBody: item.contentText,
        keywords: item.categories.length > 0 ? item.categories.join(', ') : undefined,
        image: item.thumbnail,
        thumbnailUrl: item.thumbnail,
      },
    })),
  };
}
