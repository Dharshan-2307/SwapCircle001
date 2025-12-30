
import type { Metadata } from 'next';
import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import Header from '@/components/layout/header';
import Footer from '@/components/layout/footer';
import { FirebaseClientProvider } from '@/firebase/client-provider';
import { DottedSurface } from '@/components/ui/dotted-surface';
import BackButton from '@/components/layout/back-button';
import { ThemeProvider } from '@/components/theme-provider';
import { Inter } from 'next/font/google';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: 'SwapCircle',
  description: 'Swap items with people in your community',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full" suppressHydrationWarning>
      <body className={`${inter.variable} font-body antialiased h-full flex flex-col bg-slate-50 dark:bg-slate-900 transition-colors duration-500`} suppressHydrationWarning>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <FirebaseClientProvider>
            <DottedSurface />
            <div className="relative z-10 flex flex-col h-full">
              <Header />
              <div className="container mx-auto px-4 md:px-6 pt-4">
                <BackButton />
              </div>
              <main className="flex-1">
                {children}
              </main>
              <Footer />
            </div>
            <Toaster />
          </FirebaseClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
