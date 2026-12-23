'use client';

import { startTransition, useState } from 'react';
import { Download, Loader2, Mail, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import AdminEmptyState from '@/components/admin/AdminEmptyState';
import { Button } from '@/components/ui/button';
import { removeNewsletterSubscriberAction } from '@/features/newsletter/newsletter-actions';
import { runTask } from '@/lib/runTask';

const VISIBLE_ROWS = 100;
const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'Asia/Karachi' });
const formatDate = (value) => (value ? dateFormat.format(new Date(value)) : '-');

/** Spreadsheets run a cell that starts with one of these characters as a formula. */
const toCell = (value) => `"${(/^[=+\-@]/.test(value) ? `'${value}` : value).replace(/"/g, '""')}"`;

function downloadCsv(subscribers) {
  const rows = [['Email', 'Subscribed'], ...subscribers.map(({ email, createdAt }) => [email, formatDate(createdAt)])];
  const url = URL.createObjectURL(new Blob([rows.map((row) => row.map(toCell).join(',')).join('\n')], { type: 'text/csv' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'newsletter-subscribers.csv';
  link.click();
  URL.revokeObjectURL(url);
}

export default function NewsletterSubscribersClient({ initialSubscribers, total }) {
  const [removingId, setRemovingId] = useState(null);

  function handleRemove({ _id, email }) {
    if (!confirm(`Remove ${email} from the newsletter list?`)) return;

    setRemovingId(_id);
    startTransition(async () => {
      await runTask(async () => {
        const result = await removeNewsletterSubscriberAction(_id);
        if (!result.success) throw new Error(result.error);
        toast.success('Subscriber removed.');
      }, (error) => {
        toast.error(error.message || 'Could not remove this subscriber.');
      }, () => {
        // Shown together with the new list, so the row never becomes clickable again first.
        startTransition(() => setRemovingId(null));
      });
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-foreground md:text-xl">Newsletter Subscribers</h2>
          <p className="mt-1 text-sm text-muted-foreground">{total} {total === 1 ? 'email' : 'emails'} from the form on the home page.</p>
        </div>
        <Button variant="outline" size="sm" disabled={total === 0} onClick={() => downloadCsv(initialSubscribers)}>
          <Download data-icon="inline-start" />
          Download CSV
        </Button>
      </div>

      {total === 0 ? (
        <AdminEmptyState icon={Mail} title="No subscribers yet" description="Emails entered in the home page newsletter form appear here." />
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border bg-card">
          {initialSubscribers.slice(0, VISIBLE_ROWS).map((subscriber) => (
            <li key={subscriber._id} className="flex items-center justify-between gap-3 px-4 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">{subscriber.email}</p>
                <p className="text-xs text-muted-foreground">{formatDate(subscriber.createdAt)}</p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Remove ${subscriber.email}`}
                disabled={removingId === subscriber._id}
                onClick={() => handleRemove(subscriber)}
              >
                {removingId === subscriber._id ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
              </Button>
            </li>
          ))}
        </ul>
      )}
      {total > VISIBLE_ROWS ? (
        <p className="text-xs text-muted-foreground">Showing the newest {VISIBLE_ROWS}. Download the CSV for the full list.</p>
      ) : null}
    </div>
  );
}
