import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

interface ChatHeaderProps {
  backHref: string;
  title: string;
  orderId: string;
}

/** Compact header for a chat: back, who you are talking to, which order. */
export default function ChatHeader({ backHref, title, orderId }: ChatHeaderProps) {
  return (
    <header className="flex items-center gap-2 mb-4">
      <Link
        href={backHref}
        aria-label="Back to conversations"
        className="inline-flex items-center justify-center w-10 h-10 -ms-2 shrink-0 rounded-lg text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 transition-colors"
      >
        <ArrowLeft className="w-4 h-4 icon-directional" />
      </Link>
      <div className="min-w-0">
        <h1 className="text-lg font-medium text-neutral-900 truncate">{title}</h1>
        <p className="text-xs text-neutral-500">
          Order <span className="figure">#{orderId.slice(-8)}</span>
        </p>
      </div>
    </header>
  );
}
