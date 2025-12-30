
import type { Metadata } from 'next';
import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import { FirebaseClientProvider } from '@/firebase/client-provider';
import { ThemeProvider } from '@/components/theme-provider';
import { Inter } from 'next/font/google';
import { InteractiveMenu, type InteractiveMenuItem } from '@/components/ui/modern-mobile-menu';
import Header from '@/components/layout/header';
import ConditionalFooter from '@/components/layout/conditional-footer';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: 'SwapCircle',
  description: 'Swap items with people in your community',
};

const navItems: InteractiveMenuItem[] = [
  { label: 'Home', icon: 'Home', href: '/' },
  { label: 'Browse', icon: 'Search', href: '/items' },
  { label: 'List', icon: 'PlusCircle', href: '/items/new' },
  { label: 'My Items', icon: 'Package', href: '/my-items' },
  { label: 'Inbox', icon: 'MessageSquare', href: '/inbox' },
];


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full" suppressHydrationWarning>
      <body className={`${inter.variable} font-body antialiased h-full flex flex-col bg-slate-50 dark:bg-slate-900 transition-colors duration-500 pb-24 sm:pb-28`} suppressHydrationWarning>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <FirebaseClientProvider>
            <Header />
            <main className="flex-1">
              {children}
            </main>
            <div className="fixed bottom-4 left-0 right-0 z-50 flex justify-center px-4">
              <InteractiveMenu items={navItems} />
            </div>
            <ConditionalFooter />
            <Toaster />
          </FirebaseClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
