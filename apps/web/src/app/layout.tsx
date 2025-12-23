import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import Link from 'next/link';
import { Rss, Github, Menu } from 'lucide-react';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'FeedFlow - RSS Transformation Service',
  description:
    'Parse, transform, and deliver RSS feeds to Slack, Discord, Telegram, and more.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} min-h-screen bg-background antialiased`}>
        <TooltipProvider>
          <div className="relative flex min-h-screen flex-col">
            {/* Header */}
            <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
              <div className="container flex h-14 max-w-screen-2xl items-center">
                <div className="mr-4 flex">
                  <Link href="/" className="mr-6 flex items-center space-x-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
                      <Rss className="h-4 w-4 text-primary-foreground" />
                    </div>
                    <span className="font-bold">FeedFlow</span>
                  </Link>
                  <nav className="flex items-center gap-6 text-sm">
                    <Link
                      href="/"
                      className="transition-colors hover:text-foreground/80 text-foreground/60"
                    >
                      Parser
                    </Link>
                    <Link
                      href="/subscriptions"
                      className="transition-colors hover:text-foreground/80 text-foreground/60"
                    >
                      Subscriptions
                    </Link>
                  </nav>
                </div>
                <div className="flex flex-1 items-center justify-end space-x-2">
                  <nav className="flex items-center gap-2">
                    <Link
                      href="https://github.com/yourname/feedflow"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                    >
                      <Github className="h-4 w-4" />
                      <span className="sr-only">GitHub</span>
                    </Link>
                  </nav>
                </div>
              </div>
            </header>

            {/* Main content */}
            <main className="flex-1">{children}</main>

            {/* Footer */}
            <footer className="border-t py-6 md:py-0">
              <div className="container flex flex-col items-center justify-between gap-4 md:h-14 md:flex-row">
                <p className="text-center text-sm leading-loose text-muted-foreground md:text-left">
                  Built with{' '}
                  <Link
                    href="https://hono.dev"
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium underline underline-offset-4"
                  >
                    Hono
                  </Link>{' '}
                  and{' '}
                  <Link
                    href="https://nextjs.org"
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium underline underline-offset-4"
                  >
                    Next.js
                  </Link>
                  . Open source on{' '}
                  <Link
                    href="https://github.com/yourname/feedflow"
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium underline underline-offset-4"
                  >
                    GitHub
                  </Link>
                  .
                </p>
              </div>
            </footer>
          </div>
          <Toaster />
        </TooltipProvider>
      </body>
    </html>
  );
}
