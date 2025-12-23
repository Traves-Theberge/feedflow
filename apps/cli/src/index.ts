#!/usr/bin/env node
import { Command } from 'commander';
import { ofetch } from 'ofetch';
import chalk from 'chalk';
import ora from 'ora';

const API_URL = process.env.FEEDFLOW_API_URL || 'http://localhost:8787';

const program = new Command();

program
  .name('feedflow')
  .description('RSS transformation CLI - Parse, transform, and deliver RSS feeds')
  .version('0.1.0');

// Parse command
program
  .command('parse <url>')
  .description('Parse an RSS/Atom feed and output JSON')
  .option('-l, --limit <n>', 'Limit number of items', '10')
  .option('-c, --content', 'Include full content', false)
  .option('-o, --output <format>', 'Output format (json, table)', 'json')
  .action(async (url, options) => {
    const spinner = ora('Parsing feed...').start();

    try {
      const res = await ofetch(`${API_URL}/api/parse`, {
        method: 'POST',
        body: {
          url,
          options: {
            limit: parseInt(options.limit, 10),
            includeContent: options.content,
          },
        },
      });

      spinner.succeed('Feed parsed');

      if (options.output === 'table') {
        printTable(res.data);
      } else {
        console.log(JSON.stringify(res.data, null, 2));
      }
    } catch (err) {
      spinner.fail('Failed to parse feed');
      console.error(chalk.red(getErrorMessage(err)));
      process.exit(1);
    }
  });

// Transform command
program
  .command('transform <url>')
  .description('Transform feed to platform format')
  .requiredOption('-f, --format <format>', 'Output format (slack, discord, telegram, email, jsonld)')
  .option('-l, --limit <n>', 'Limit number of items', '5')
  .option('-t, --template <type>', 'Template type (compact, full)', 'full')
  .action(async (url, options) => {
    const spinner = ora(`Transforming to ${options.format}...`).start();

    try {
      const res = await ofetch(`${API_URL}/api/transform`, {
        method: 'POST',
        body: {
          feedUrl: url,
          format: options.format,
          options: {
            limit: parseInt(options.limit, 10),
            template: options.template,
          },
        },
      });

      spinner.succeed(`Transformed to ${options.format}`);
      console.log(JSON.stringify(res.data, null, 2));
    } catch (err) {
      spinner.fail('Failed to transform');
      console.error(chalk.red(getErrorMessage(err)));
      process.exit(1);
    }
  });

// Subscribe command
program
  .command('subscribe <feedUrl> <webhookUrl>')
  .description('Create a webhook subscription')
  .requiredOption('-f, --format <format>', 'Message format (slack, discord, telegram, json)')
  .option('-i, --interval <seconds>', 'Poll interval in seconds', '300')
  .action(async (feedUrl, webhookUrl, options) => {
    const spinner = ora('Creating subscription...').start();

    try {
      const res = await ofetch(`${API_URL}/api/subscribe`, {
        method: 'POST',
        body: {
          feedUrl,
          webhookUrl,
          format: options.format,
          options: {
            pollInterval: parseInt(options.interval, 10),
          },
        },
      });

      spinner.succeed('Subscription created');
      console.log(chalk.green(`Subscription ID: ${res.subscriptionId}`));
      console.log(chalk.gray(`Status: ${res.status}`));
    } catch (err) {
      spinner.fail('Failed to create subscription');
      console.error(chalk.red(getErrorMessage(err)));
      process.exit(1);
    }
  });

// List subscriptions
program
  .command('subscriptions')
  .alias('subs')
  .description('List all subscriptions')
  .action(async () => {
    const spinner = ora('Fetching subscriptions...').start();

    try {
      const res = await ofetch(`${API_URL}/api/subscriptions`);

      spinner.succeed(`Found ${res.data.length} subscription(s)`);

      if (res.data.length === 0) {
        console.log(chalk.gray('No subscriptions found'));
        return;
      }

      for (const sub of res.data) {
        console.log('');
        console.log(chalk.bold(sub.id));
        console.log(`  Feed:    ${chalk.blue(sub.feedUrl)}`);
        console.log(`  Format:  ${sub.format}`);
        console.log(`  Status:  ${getStatusColor(sub.status)}`);
        console.log(`  Created: ${sub.createdAt}`);
      }
    } catch (err) {
      spinner.fail('Failed to fetch subscriptions');
      console.error(chalk.red(getErrorMessage(err)));
      process.exit(1);
    }
  });

// Trigger subscription
program
  .command('trigger <subscriptionId>')
  .description('Manually trigger a subscription')
  .action(async (subscriptionId) => {
    const spinner = ora('Triggering subscription...').start();

    try {
      const res = await ofetch(`${API_URL}/api/subscriptions/${subscriptionId}/trigger`, {
        method: 'POST',
      });

      if (res.data.delivered) {
        spinner.succeed(`Delivered ${res.data.itemsFound} item(s)`);
      } else if (res.data.itemsFound === 0) {
        spinner.info('No new items to deliver');
      } else {
        spinner.warn(`Found ${res.data.itemsFound} items but delivery failed: ${res.data.error}`);
      }
    } catch (err) {
      spinner.fail('Failed to trigger');
      console.error(chalk.red(getErrorMessage(err)));
      process.exit(1);
    }
  });

// Delete subscription
program
  .command('unsubscribe <subscriptionId>')
  .description('Delete a subscription')
  .action(async (subscriptionId) => {
    const spinner = ora('Deleting subscription...').start();

    try {
      await ofetch(`${API_URL}/api/subscriptions/${subscriptionId}`, {
        method: 'DELETE',
      });

      spinner.succeed('Subscription deleted');
    } catch (err) {
      spinner.fail('Failed to delete');
      console.error(chalk.red(getErrorMessage(err)));
      process.exit(1);
    }
  });

// Info command
program
  .command('info <url>')
  .description('Get feed metadata')
  .action(async (url) => {
    const spinner = ora('Fetching feed info...').start();

    try {
      const res = await ofetch(`${API_URL}/api/parse`, {
        method: 'POST',
        body: { url, options: { limit: 1 } },
      });

      spinner.succeed('Feed info retrieved');

      const meta = res.data.meta;
      console.log('');
      console.log(chalk.bold(meta.title));
      if (meta.description) {
        console.log(chalk.gray(meta.description.slice(0, 200)));
      }
      console.log('');
      console.log(`  Link:     ${chalk.blue(meta.link)}`);
      console.log(`  Feed URL: ${chalk.blue(meta.feedUrl)}`);
      if (meta.language) console.log(`  Language: ${meta.language}`);
      if (meta.generator) console.log(`  Generator: ${meta.generator}`);
      if (meta.lastBuildDate) console.log(`  Updated:  ${meta.lastBuildDate}`);
      console.log(`  Items:    ${res.data.items.length}+ items`);
    } catch (err) {
      spinner.fail('Failed to fetch info');
      console.error(chalk.red(getErrorMessage(err)));
      process.exit(1);
    }
  });

// Helpers
function printTable(feed: { meta: { title: string }; items: Array<{ title: string; link: string; published: string; author?: { name: string } }> }) {
  console.log('');
  console.log(chalk.bold(feed.meta.title));
  console.log(chalk.gray('─'.repeat(60)));

  for (const item of feed.items) {
    console.log('');
    console.log(chalk.bold(item.title));
    console.log(chalk.blue(item.link));
    console.log(chalk.gray(`${item.author?.name || 'Unknown'} • ${new Date(item.published).toLocaleDateString()}`));
  }
}

function getStatusColor(status: string): string {
  switch (status) {
    case 'active':
      return chalk.green(status);
    case 'paused':
      return chalk.yellow(status);
    case 'error':
      return chalk.red(status);
    default:
      return status;
  }
}

function getErrorMessage(err: unknown): string {
  if (err && typeof err === 'object' && 'data' in err) {
    const data = (err as { data: { error?: { message?: string } } }).data;
    if (data?.error?.message) return data.error.message;
  }
  if (err instanceof Error) return err.message;
  return 'Unknown error';
}

program.parse();
