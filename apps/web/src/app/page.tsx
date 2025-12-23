'use client';

import { useState } from 'react';
import { Rss, Loader2, ExternalLink, Copy, Check, Zap, Clock, User } from 'lucide-react';
import { toast } from 'sonner';
import { parseFeed, transformFeed, type Feed } from '@/lib/api';
import { formatRelativeDate, truncate, copyToClipboard } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';

type OutputFormat = 'json' | 'slack' | 'discord' | 'telegram' | 'email' | 'jsonld';

const EXAMPLE_FEEDS = [
  { name: 'Hacker News', url: 'https://hnrss.org/frontpage' },
  { name: 'xkcd', url: 'https://xkcd.com/atom.xml' },
  { name: 'TechCrunch', url: 'https://techcrunch.com/feed/' },
  { name: 'Lobsters', url: 'https://lobste.rs/rss' },
];

const FORMAT_INFO: Record<OutputFormat, { label: string; description: string }> = {
  json: { label: 'JSON', description: 'Universal feed schema' },
  slack: { label: 'Slack', description: 'Block Kit format' },
  discord: { label: 'Discord', description: 'Rich embeds' },
  telegram: { label: 'Telegram', description: 'HTML format' },
  email: { label: 'Email', description: 'MJML template' },
  jsonld: { label: 'JSON-LD', description: 'Structured data' },
};

function FeedItemSkeleton() {
  return (
    <div className="p-4 space-y-3">
      <Skeleton className="h-5 w-3/4" />
      <Skeleton className="h-4 w-full" />
      <div className="flex gap-2">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-3 w-16" />
      </div>
    </div>
  );
}

export default function HomePage() {
  const [url, setUrl] = useState('');
  const [feed, setFeed] = useState<Feed | null>(null);
  const [output, setOutput] = useState<unknown>(null);
  const [format, setFormat] = useState<OutputFormat>('json');
  const [loading, setLoading] = useState(false);
  const [transforming, setTransforming] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const handleParse = async () => {
    if (!url) {
      toast.error('Please enter a feed URL');
      return;
    }

    setLoading(true);
    setError('');
    setFeed(null);
    setOutput(null);

    try {
      const result = await parseFeed(url, { limit: 10 });
      setFeed(result);
      setOutput(result);
      setFormat('json');
      toast.success(`Parsed ${result.items.length} items from ${result.meta.title}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to parse feed';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleTransform = async (newFormat: OutputFormat) => {
    if (!url || !feed) return;

    setFormat(newFormat);

    if (newFormat === 'json') {
      setOutput(feed);
      return;
    }

    setTransforming(true);

    try {
      const result = await transformFeed(url, newFormat, { limit: 5 });
      setOutput(result);
      toast.success(`Transformed to ${FORMAT_INFO[newFormat].label} format`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to transform';
      toast.error(message);
    } finally {
      setTransforming(false);
    }
  };

  const handleCopy = async () => {
    if (!output) return;

    try {
      await copyToClipboard(JSON.stringify(output, null, 2));
      setCopied(true);
      toast.success('Copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Failed to copy to clipboard');
    }
  };

  return (
    <div className="container max-w-screen-xl py-8 space-y-8">
      {/* Hero Section */}
      <div className="text-center space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium">
          <Zap className="h-3.5 w-3.5" />
          Parse, Transform, Deliver
        </div>
        <h1 className="text-4xl font-bold tracking-tight">RSS Feed Parser</h1>
        <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
          Paste any RSS or Atom feed URL to parse and transform into platform-native formats
          for Slack, Discord, Telegram, Email, and more.
        </p>
      </div>

      {/* Input Section */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Rss className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleParse()}
                placeholder="https://example.com/feed.xml"
                className="pl-10 h-12 text-base"
              />
            </div>
            <Button
              onClick={handleParse}
              disabled={loading || !url}
              size="lg"
              className="h-12 px-8"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Parsing...
                </>
              ) : (
                'Parse Feed'
              )}
            </Button>
          </div>

          {/* Example Feeds */}
          <div className="flex items-center gap-2 mt-4 flex-wrap">
            <span className="text-sm text-muted-foreground">Try:</span>
            {EXAMPLE_FEEDS.map((example) => (
              <Button
                key={example.name}
                variant="secondary"
                size="sm"
                onClick={() => setUrl(example.url)}
                className="rounded-full"
              >
                {example.name}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Error Alert */}
      {error && (
        <Alert variant="destructive">
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Loading State */}
      {loading && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-64" />
            </CardHeader>
            <CardContent className="space-y-0 divide-y">
              <FeedItemSkeleton />
              <FeedItemSkeleton />
              <FeedItemSkeleton />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-32" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-[400px] w-full" />
            </CardContent>
          </Card>
        </div>
      )}

      {/* Results */}
      {feed && !loading && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Feed Preview */}
          <Card className="flex flex-col">
            <CardHeader className="flex-shrink-0">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  {feed.meta.favicon && (
                    <img
                      src={feed.meta.favicon}
                      alt=""
                      className="h-8 w-8 rounded"
                      onError={(e) => (e.currentTarget.style.display = 'none')}
                    />
                  )}
                  <div>
                    <CardTitle className="text-lg">{feed.meta.title}</CardTitle>
                    {feed.meta.description && (
                      <CardDescription className="mt-1">
                        {truncate(feed.meta.description, 80)}
                      </CardDescription>
                    )}
                  </div>
                </div>
                <Badge variant="secondary">{feed.items.length} items</Badge>
              </div>
            </CardHeader>
            <Separator />
            <ScrollArea className="flex-1 max-h-[500px]">
              <div className="divide-y">
                {feed.items.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 hover:bg-muted/50 transition-colors"
                  >
                    <a
                      href={item.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium hover:text-primary flex items-start gap-2 group"
                    >
                      <span className="flex-1">{item.title}</span>
                      <ExternalLink className="h-4 w-4 flex-shrink-0 mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </a>
                    {item.summary && (
                      <p className="text-sm text-muted-foreground mt-1.5 line-clamp-2">
                        {truncate(item.summary, 150)}
                      </p>
                    )}
                    <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                      {item.author?.name && (
                        <span className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          {item.author.name}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatRelativeDate(item.published)}
                      </span>
                      {item.readingTime && (
                        <span>{item.readingTime} min read</span>
                      )}
                    </div>
                    {item.categories.length > 0 && (
                      <div className="flex gap-1.5 mt-2 flex-wrap">
                        {item.categories.slice(0, 3).map((cat) => (
                          <Badge key={cat} variant="outline" className="text-xs">
                            {cat}
                          </Badge>
                        ))}
                        {item.categories.length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{item.categories.length - 3}
                          </Badge>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </ScrollArea>
          </Card>

          {/* Output Panel */}
          <Card className="flex flex-col">
            <CardHeader className="flex-shrink-0 pb-0">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">Output</CardTitle>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={handleCopy}
                      disabled={!output}
                    >
                      {copied ? (
                        <Check className="h-4 w-4 text-green-500" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Copy to clipboard</TooltipContent>
                </Tooltip>
              </div>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col pt-4">
              <Tabs
                value={format}
                onValueChange={(v) => handleTransform(v as OutputFormat)}
                className="flex flex-col flex-1"
              >
                <TabsList className="grid grid-cols-6 w-full">
                  {(Object.keys(FORMAT_INFO) as OutputFormat[]).map((f) => (
                    <Tooltip key={f}>
                      <TooltipTrigger asChild>
                        <TabsTrigger value={f} disabled={transforming}>
                          {FORMAT_INFO[f].label}
                        </TabsTrigger>
                      </TooltipTrigger>
                      <TooltipContent>{FORMAT_INFO[f].description}</TooltipContent>
                    </Tooltip>
                  ))}
                </TabsList>
                <div className="flex-1 mt-4 relative">
                  {transforming && (
                    <div className="absolute inset-0 bg-background/80 flex items-center justify-center z-10 rounded-md">
                      <Loader2 className="h-6 w-6 animate-spin text-primary" />
                    </div>
                  )}
                  <ScrollArea className="h-[440px] rounded-md border bg-muted/30">
                    <pre className="p-4 text-sm font-mono">
                      <code className="text-foreground">
                        {JSON.stringify(output, null, 2)}
                      </code>
                    </pre>
                  </ScrollArea>
                </div>
              </Tabs>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Empty State */}
      {!feed && !loading && !error && (
        <Card className="border-dashed">
          <CardContent className="py-16 text-center">
            <Rss className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-medium mb-2">No feed loaded</h3>
            <p className="text-muted-foreground max-w-md mx-auto">
              Enter an RSS or Atom feed URL above, or click one of the example feeds to get started.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
