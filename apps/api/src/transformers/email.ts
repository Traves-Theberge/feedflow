import type { Feed } from '@feedflow/schema';
import { formatDistanceToNow } from 'date-fns';

interface EmailOutput {
  subject: string;
  html: string;
  text: string;
}

interface EmailOptions {
  limit?: number;
  template?: 'digest' | 'individual';
}

export function toEmail(feed: Feed, options?: EmailOptions): EmailOutput {
  const items = feed.items.slice(0, options?.limit ?? 10);
  const template = options?.template ?? 'digest';

  if (template === 'individual' && items.length > 0) {
    return toIndividualEmail(feed, items[0]);
  }

  return toDigestEmail(feed, items);
}

function toDigestEmail(feed: Feed, items: Feed['items']): EmailOutput {
  const subject = `${feed.meta.title} - ${items.length} new items`;

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(feed.meta.title)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { border-bottom: 2px solid #007bff; padding-bottom: 15px; margin-bottom: 20px; }
    .header h1 { margin: 0; font-size: 24px; color: #007bff; }
    .header p { margin: 5px 0 0; color: #666; font-size: 14px; }
    .item { margin-bottom: 25px; padding-bottom: 20px; border-bottom: 1px solid #eee; }
    .item:last-child { border-bottom: none; }
    .item h2 { margin: 0 0 8px; font-size: 18px; }
    .item h2 a { color: #007bff; text-decoration: none; }
    .item h2 a:hover { text-decoration: underline; }
    .item .meta { font-size: 13px; color: #666; margin-bottom: 10px; }
    .item .summary { color: #444; font-size: 15px; }
    .item .categories { margin-top: 10px; }
    .item .category { display: inline-block; background: #f0f0f0; padding: 3px 8px; border-radius: 3px; font-size: 12px; margin-right: 5px; color: #555; }
    .footer { margin-top: 30px; padding-top: 15px; border-top: 1px solid #eee; font-size: 12px; color: #888; text-align: center; }
    .footer a { color: #007bff; }
  </style>
</head>
<body>
  <div class="header">
    <h1>${escapeHtml(feed.meta.title)}</h1>
    ${feed.meta.description ? `<p>${escapeHtml(truncate(feed.meta.description, 150))}</p>` : ''}
  </div>

  ${items.map((item) => `
  <div class="item">
    <h2><a href="${item.link}">${escapeHtml(item.title)}</a></h2>
    <div class="meta">
      ${item.author?.name ? `By ${escapeHtml(item.author.name)} • ` : ''}
      ${formatRelativeDate(item.published)}
      ${item.readingTime ? ` • ${item.readingTime} min read` : ''}
    </div>
    <div class="summary">${escapeHtml(truncate(item.summary, 300))}</div>
    ${item.categories.length > 0 ? `
    <div class="categories">
      ${item.categories.slice(0, 3).map((cat) => `<span class="category">${escapeHtml(cat)}</span>`).join('')}
    </div>` : ''}
  </div>
  `).join('')}

  <div class="footer">
    <p>Delivered by <a href="https://feedflow.dev">FeedFlow</a></p>
    <p><a href="${feed.meta.link}">Visit ${escapeHtml(feed.meta.title)}</a></p>
  </div>
</body>
</html>
  `.trim();

  const text = `
${feed.meta.title}
${'='.repeat(feed.meta.title.length)}

${items.map((item, i) => `
${i + 1}. ${item.title}
   ${item.link}
   ${item.author?.name ? `By ${item.author.name} • ` : ''}${formatRelativeDate(item.published)}

   ${truncate(item.summary, 200)}
`).join('\n')}

---
Delivered by FeedFlow - https://feedflow.dev
  `.trim();

  return { subject, html, text };
}

function toIndividualEmail(feed: Feed, item: Feed['items'][0]): EmailOutput {
  const subject = item.title;

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(item.title)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
    .source { font-size: 13px; color: #666; margin-bottom: 15px; }
    .source a { color: #007bff; text-decoration: none; }
    h1 { font-size: 24px; margin: 0 0 10px; }
    h1 a { color: #007bff; text-decoration: none; }
    .meta { font-size: 14px; color: #666; margin-bottom: 20px; }
    .content { font-size: 16px; color: #333; }
    .read-more { margin-top: 20px; }
    .read-more a { display: inline-block; background: #007bff; color: #fff; padding: 10px 20px; text-decoration: none; border-radius: 5px; }
    .categories { margin-top: 20px; }
    .category { display: inline-block; background: #f0f0f0; padding: 3px 8px; border-radius: 3px; font-size: 12px; margin-right: 5px; color: #555; }
    .footer { margin-top: 30px; padding-top: 15px; border-top: 1px solid #eee; font-size: 12px; color: #888; text-align: center; }
  </style>
</head>
<body>
  <div class="source">From <a href="${feed.meta.link}">${escapeHtml(feed.meta.title)}</a></div>

  <h1><a href="${item.link}">${escapeHtml(item.title)}</a></h1>

  <div class="meta">
    ${item.author?.name ? `By ${escapeHtml(item.author.name)} • ` : ''}
    ${formatRelativeDate(item.published)}
    ${item.readingTime ? ` • ${item.readingTime} min read` : ''}
  </div>

  <div class="content">
    ${item.content || `<p>${escapeHtml(item.summary)}</p>`}
  </div>

  <div class="read-more">
    <a href="${item.link}">Read Full Article →</a>
  </div>

  ${item.categories.length > 0 ? `
  <div class="categories">
    ${item.categories.map((cat) => `<span class="category">${escapeHtml(cat)}</span>`).join('')}
  </div>` : ''}

  <div class="footer">
    <p>Delivered by <a href="https://feedflow.dev">FeedFlow</a></p>
  </div>
</body>
</html>
  `.trim();

  const text = `
From: ${feed.meta.title}
${feed.meta.link}

${item.title}
${'='.repeat(Math.min(item.title.length, 60))}

${item.author?.name ? `By ${item.author.name} • ` : ''}${formatRelativeDate(item.published)}

${item.summary}

Read more: ${item.link}

---
Delivered by FeedFlow - https://feedflow.dev
  `.trim();

  return { subject, html, text };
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
