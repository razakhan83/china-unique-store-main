'use client';

import { submitFeedbackAction } from '@/features/feedback/feedback-actions';
import { runTask } from '@/lib/runTask';
import { useState, useEffect } from 'react';
import { Star, Check } from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Field, FieldGroup, FieldLabel, FieldTitle } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

const RATING_LABELS = {
  1: 'Needs improvement',
  2: 'Fair experience',
  3: 'Good, but could be better',
  4: 'Great experience',
  5: 'Loved everything!',
};

const CATEGORIES = [
  { id: 'experience', label: 'Experience' },
  { id: 'suggestion', label: 'Suggestion' },
  { id: 'feature-request', label: 'Feature' },
  { id: 'bug', label: 'Issue or bug' },
];

function Optional() {
  return <span className="font-normal text-muted-foreground">(optional)</span>;
}

export default function WebsiteFeedbackModal({ open, onOpenChange }) {
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [type, setType] = useState('experience');
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [suggestions, setSuggestions] = useState('');
  const [contact, setContact] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (open) {
      const originalBody = document.body.style.overflow;
      const originalHtml = document.documentElement.style.overflow;
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalBody;
        document.documentElement.style.overflow = originalHtml;
      };
    }
  }, [open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!message.trim()) {
      toast.error('Write a comment first.');
      return;
    }

    setSubmitting(true);
    await runTask(async () => {
      const data = await submitFeedbackAction({ rating, type, name, message, suggestions, contact });
      if (data.success) {
        setSubmitted(true);
        toast.success('Feedback sent. Thank you!');
        setTimeout(() => {
          setSubmitted(false);
          setName('');
          setMessage('');
          setSuggestions('');
          setContact('');
          setRating(5);
          onOpenChange(false);
        }, 1800);
      } else {
        toast.error(data.error || 'Unable to send your feedback. Try again.');
      }
    }, () => {
      toast.error('Unable to send your feedback. Check your connection and try again.');
    }, () => {
      setSubmitting(false);
    });
  };

  const currentRating = hoverRating || rating;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92dvh] flex-col gap-0 overflow-hidden rounded-2xl bg-card p-0 sm:max-w-xl">
        <DialogHeader className="gap-1 px-5 pt-5 pr-14 pb-4 sm:px-6 sm:pt-6">
          <DialogTitle className="type-title font-semibold">Website feedback</DialogTitle>
          <DialogDescription>Help us make our store faster, easier, and better for you.</DialogDescription>
        </DialogHeader>

        {submitted ? (
          <Empty className="border-0 pt-6 pb-12">
            <EmptyHeader>
              <EmptyMedia className="size-12 rounded-full bg-success/10 text-success">
                <Check className="size-6" />
              </EmptyMedia>
              <EmptyTitle className="type-title">Thank you for your feedback!</EmptyTitle>
              <EmptyDescription>
                We carefully review every suggestion to improve your shopping experience.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <form onSubmit={handleSubmit} className="flex min-h-0 flex-col">
            <FieldGroup className="min-h-0 overflow-y-auto overscroll-contain px-5 pt-1 pb-5 sm:px-6">
              <Field aria-labelledby="fb-rating-label">
                <div className="flex items-baseline justify-between gap-3">
                  <FieldTitle id="fb-rating-label">Overall experience</FieldTitle>
                  <span className="text-sm text-muted-foreground">{RATING_LABELS[currentRating]}</span>
                </div>
                <div className="-ml-2 flex">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Button
                      key={star}
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Rate ${star} out of 5`}
                      aria-pressed={rating === star}
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      className="hover:bg-transparent"
                    >
                      <Star
                        className={cn(
                          'size-7 transition-colors',
                          currentRating >= star ? 'fill-rating text-rating' : 'fill-transparent text-field-strong',
                        )}
                        strokeWidth={1.5}
                      />
                    </Button>
                  ))}
                </div>
              </Field>

              <Field aria-labelledby="fb-topic-label">
                <FieldTitle id="fb-topic-label">Topic</FieldTitle>
                <ToggleGroup
                  aria-labelledby="fb-topic-label"
                  variant="outline"
                  spacing={2}
                  value={[type]}
                  // Pressing the chosen topic again would empty the list: one always stays chosen.
                  onValueChange={([next]) => next && setType(next)}
                  className="grid w-full grid-cols-2 gap-2 sm:grid-cols-4"
                >
                  {CATEGORIES.map((cat) => (
                    <ToggleGroupItem
                      key={cat.id}
                      value={cat.id}
                      className="h-(--control-md) aria-pressed:border-primary aria-pressed:bg-primary-soft aria-pressed:text-primary"
                    >
                      {cat.label}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </Field>

              <Field>
                <FieldLabel htmlFor="fb-message">Your comments</FieldLabel>
                <Textarea
                  id="fb-message"
                  placeholder="What did you like, or what should we fix?"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="min-h-24 resize-none"
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="fb-suggestions">What to add <Optional /></FieldLabel>
                <Input
                  id="fb-suggestions"
                  placeholder="e.g. more storage boxes"
                  value={suggestions}
                  onChange={(e) => setSuggestions(e.target.value)}
                />
              </Field>

              <div className="grid gap-5 sm:grid-cols-2 sm:gap-4">
                <Field>
                  <FieldLabel htmlFor="fb-name">Your name <Optional /></FieldLabel>
                  <Input
                    id="fb-name"
                    autoComplete="name"
                    placeholder="e.g. Ayesha"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="fb-contact">WhatsApp or email <Optional /></FieldLabel>
                  <Input
                    id="fb-contact"
                    placeholder="So we can reply"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                  />
                </Field>
              </div>
            </FieldGroup>

            <div className="flex justify-end gap-2 border-t border-border px-5 py-4 sm:px-6">
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={submitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting} className="max-sm:flex-1">
                {submitting ? <Spinner data-icon="inline-start" /> : null}
                {submitting ? 'Sending…' : 'Send feedback'}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
