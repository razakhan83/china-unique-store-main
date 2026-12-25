'use client';

import { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export default function CopyButton({ text, className }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success('Copied');
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      toast.error('Unable to copy');
    }
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      className={cn('text-muted-foreground', className)}
      onClick={handleCopy}
      aria-label={`Copy ${text}`}
      title="Copy to clipboard"
    >
      <span className="grid *:col-start-1 *:row-start-1 *:transition-[opacity,scale] *:duration-200">
        <Check className={cn('text-success', !copied && 'scale-75 opacity-0')} aria-hidden />
        <Copy className={cn(copied && 'scale-75 opacity-0')} aria-hidden />
      </span>
    </Button>
  );
}
