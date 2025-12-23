'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Plus,
  Trash2,
  Play,
  Loader2,
  AlertCircle,
  CheckCircle,
  PauseCircle,
  Bell,
  Rss,
  Link2,
  Clock,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  getSubscriptions,
  createSubscription,
  deleteSubscription,
  triggerSubscription,
  type Subscription,
} from '@/lib/api';
import { formatRelativeDate, truncate } from '@/lib/utils';
import {
  createSubscriptionSchema,
  type CreateSubscriptionInput,
  subscriptionFormatInfo,
  type SubscriptionFormat,
} from '@/lib/validations';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';

function SubscriptionSkeleton() {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div className="space-y-3 flex-1">
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-5 rounded-full" />
              <Skeleton className="h-4 w-32" />
            </div>
            <Skeleton className="h-4 w-3/4" />
            <div className="flex gap-4">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-3 w-16" />
            </div>
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-9 w-9 rounded-md" />
            <Skeleton className="h-9 w-9 rounded-md" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function StatusBadge({ status }: { status: string }) {
  switch (status) {
    case 'active':
      return (
        <Badge variant="success" className="gap-1">
          <CheckCircle className="h-3 w-3" />
          Active
        </Badge>
      );
    case 'paused':
      return (
        <Badge variant="warning" className="gap-1">
          <PauseCircle className="h-3 w-3" />
          Paused
        </Badge>
      );
    case 'error':
      return (
        <Badge variant="destructive" className="gap-1">
          <AlertCircle className="h-3 w-3" />
          Error
        </Badge>
      );
    default:
      return <Badge variant="secondary">{status}</Badge>;
  }
}

export default function SubscriptionsPage() {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [triggering, setTriggering] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  // Form setup with Zod validation
  const form = useForm<CreateSubscriptionInput>({
    resolver: zodResolver(createSubscriptionSchema),
    defaultValues: {
      feedUrl: '',
      webhookUrl: '',
      format: 'slack',
    },
  });

  const { isSubmitting } = form.formState;

  useEffect(() => {
    loadSubscriptions();
  }, []);

  const loadSubscriptions = async () => {
    try {
      const data = await getSubscriptions();
      setSubscriptions(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load subscriptions';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (data: CreateSubscriptionInput) => {
    try {
      await createSubscription(data.feedUrl, data.webhookUrl, data.format);
      toast.success('Subscription created successfully');
      setDialogOpen(false);
      form.reset();
      await loadSubscriptions();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create subscription';
      toast.error(message);
    }
  };

  const handleDelete = async (id: string) => {
    setDeleting(id);

    try {
      await deleteSubscription(id);
      setSubscriptions((s) => s.filter((sub) => sub.id !== id));
      toast.success('Subscription deleted');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to delete';
      toast.error(message);
    } finally {
      setDeleting(null);
    }
  };

  const handleTrigger = async (id: string) => {
    setTriggering(id);

    try {
      const result = await triggerSubscription(id);

      if (result.delivered) {
        toast.success(`Delivered ${result.itemsFound} item(s)`);
      } else if (result.itemsFound === 0) {
        toast.info('No new items to deliver');
      } else {
        toast.error('Delivery failed');
      }

      await loadSubscriptions();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to trigger';
      toast.error(message);
    } finally {
      setTriggering(null);
    }
  };

  return (
    <div className="container max-w-screen-lg py-8 space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">Subscriptions</h1>
          <p className="text-muted-foreground">
            Manage webhook subscriptions for RSS feeds
          </p>
        </div>

        <Dialog open={dialogOpen} onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) form.reset();
        }}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              New Subscription
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Create Subscription</DialogTitle>
              <DialogDescription>
                Set up a webhook subscription to receive feed updates.
              </DialogDescription>
            </DialogHeader>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
                <FormField
                  control={form.control}
                  name="feedUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Feed URL</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Rss className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            placeholder="https://example.com/feed.xml"
                            className="pl-10"
                            {...field}
                          />
                        </div>
                      </FormControl>
                      <FormDescription>
                        The RSS or Atom feed URL to monitor
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="webhookUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Webhook URL</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            placeholder="https://hooks.slack.com/..."
                            className="pl-10"
                            {...field}
                          />
                        </div>
                      </FormControl>
                      <FormDescription>
                        Where to send feed updates
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="format"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Format</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select format" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {(Object.keys(subscriptionFormatInfo) as SubscriptionFormat[]).map((f) => (
                            <SelectItem key={f} value={f}>
                              <div className="flex items-center gap-2">
                                <span className="font-medium">{subscriptionFormatInfo[f].label}</span>
                                <span className="text-muted-foreground text-xs">
                                  ({subscriptionFormatInfo[f].description})
                                </span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        The payload format for webhook delivery
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <DialogFooter className="pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setDialogOpen(false);
                      form.reset();
                    }}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      'Create Subscription'
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Error Alert */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Loading State */}
      {loading && (
        <div className="space-y-4">
          <SubscriptionSkeleton />
          <SubscriptionSkeleton />
          <SubscriptionSkeleton />
        </div>
      )}

      {/* Empty State */}
      {!loading && subscriptions.length === 0 && (
        <Card className="border-dashed">
          <CardContent className="py-16 text-center">
            <Bell className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-medium mb-2">No subscriptions yet</h3>
            <p className="text-muted-foreground max-w-md mx-auto mb-6">
              Create a subscription to automatically deliver RSS feed updates to your
              webhook endpoint.
            </p>
            <Button onClick={() => setDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Create your first subscription
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Subscriptions List */}
      {!loading && subscriptions.length > 0 && (
        <div className="space-y-4">
          {subscriptions.map((sub) => (
            <Card key={sub.id}>
              <CardContent className="pt-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0 space-y-3">
                    {/* Header Row */}
                    <div className="flex items-center gap-3 flex-wrap">
                      <StatusBadge status={sub.status} />
                      <code className="text-xs bg-muted px-2 py-0.5 rounded font-mono">
                        {sub.id}
                      </code>
                      <Badge variant="outline">{sub.format.toUpperCase()}</Badge>
                    </div>

                    {/* Feed URL */}
                    <div className="flex items-center gap-2 text-sm">
                      <Rss className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                      <span className="text-primary truncate font-medium">
                        {truncate(sub.feedUrl, 60)}
                      </span>
                    </div>

                    {/* Meta Info */}
                    <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
                      <span className="flex items-center gap-1">
                        <RefreshCw className="h-3 w-3" />
                        Every {sub.pollInterval}s
                      </span>
                      {sub.lastTriggeredAt && (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          Last: {formatRelativeDate(sub.lastTriggeredAt)}
                        </span>
                      )}
                      {sub.errorCount > 0 && (
                        <span className="flex items-center gap-1 text-destructive">
                          <AlertCircle className="h-3 w-3" />
                          {sub.errorCount} error{sub.errorCount > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 flex-shrink-0">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleTrigger(sub.id)}
                          disabled={triggering === sub.id}
                        >
                          {triggering === sub.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Play className="h-4 w-4" />
                          )}
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Trigger now</TooltipContent>
                    </Tooltip>

                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => handleDelete(sub.id)}
                          disabled={deleting === sub.id}
                          className="text-destructive hover:text-destructive hover:bg-destructive/10"
                        >
                          {deleting === sub.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Delete subscription</TooltipContent>
                    </Tooltip>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Stats Card */}
      {!loading && subscriptions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-4 gap-4 text-center">
              <div>
                <p className="text-2xl font-bold">{subscriptions.length}</p>
                <p className="text-xs text-muted-foreground">Total</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-green-500">
                  {subscriptions.filter((s) => s.status === 'active').length}
                </p>
                <p className="text-xs text-muted-foreground">Active</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-yellow-500">
                  {subscriptions.filter((s) => s.status === 'paused').length}
                </p>
                <p className="text-xs text-muted-foreground">Paused</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-red-500">
                  {subscriptions.filter((s) => s.status === 'error').length}
                </p>
                <p className="text-xs text-muted-foreground">Errors</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
