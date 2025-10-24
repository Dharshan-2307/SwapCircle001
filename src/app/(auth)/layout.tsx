import Image from 'next/image';
import Link from 'next/link';
import { Repeat } from 'lucide-react';
import placeholderImages from '@/lib/placeholder-images.json';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const authImage = placeholderImages.placeholderImages.find(p => p.id === 'auth-bg');

  return (
    <div className="w-full h-full lg:grid lg:min-h-[calc(100vh-12rem)] lg:grid-cols-2">
      <div className="flex items-center justify-center py-12">
        <div className="mx-auto grid w-[350px] gap-6">
          <div className="grid gap-2 text-center">
            <Link href="/" className="flex items-center justify-center gap-2 text-2xl font-bold mb-4">
                <Repeat className="h-7 w-7 text-primary" />
                <span className="text-foreground">SwapCircle</span>
            </Link>
            {children}
          </div>
        </div>
      </div>
      <div className="hidden bg-secondary/20 lg:block">
        <Image
          src={authImage?.imageUrl || "https://picsum.photos/seed/auth-bg/1200/900"}
          alt={authImage?.description || "Abstract image of items"}
          width="1920"
          height="1080"
          data-ai-hint={authImage?.imageHint || "items arranged"}
          className="h-full w-full object-cover"
        />
      </div>
    </div>
  )
}
