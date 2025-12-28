
import Link from "next/link";
import { Repeat } from "lucide-react";

const Footer = () => {
  return (
    <footer className="bg-card/50 backdrop-blur-sm border-t border-white/10">
      <div className="container mx-auto py-8 px-4 md:px-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <Link href="/" className="flex items-center gap-2">
            <Repeat className="h-6 w-6 text-primary" />
            <span className="font-semibold text-foreground">SwapCircle</span>
          </Link>
          <p className="text-sm text-muted-foreground">© {new Date().getFullYear()} SwapCircle. All rights reserved.</p>
          <nav className="flex gap-4">
            <Link href="/contact" className="text-sm text-muted-foreground hover:text-foreground">Contact</Link>
            <Link href="/terms" className="text-sm text-muted-foreground hover:text-foreground">Terms of Service</Link>
            <Link href="/privacy" className="text-sm text-muted-foreground hover:text-foreground">Privacy Policy</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
