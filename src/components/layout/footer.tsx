
import Link from "next/link";
import { Repeat } from "lucide-react";

const Footer = () => {
  return (
    <footer className="bg-popover border-t border-border">
      <div className="container mx-auto py-8 px-4 md:px-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <Link href="/" className="flex items-center gap-2">
            <Repeat className="h-6 w-6 text-primary" />
            <span className="font-semibold text-primary-foreground">SwapCircle</span>
          </Link>
          <p className="text-sm text-muted-foreground">© {new Date().getFullYear()} SwapCircle. All rights reserved.</p>
          <nav className="flex gap-4">
            <Link href="/contact" className="text-sm text-muted-foreground hover:text-primary-foreground">Contact</Link>
            <Link href="/terms" className="text-sm text-muted-foreground hover:text-primary-foreground">Terms of Service</Link>
            <Link href="/privacy" className="text-sm text-muted-foreground hover:text-primary-foreground">Privacy Policy</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
