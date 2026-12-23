'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { z } from 'zod';

import { requireApiAdmin } from '@/features/user/user-guards';
import mongooseConnect from '@/lib/mongooseConnect';
import { checkRateLimit } from '@/lib/rateLimit';
import NewsletterSubscriber from '@/models/NewsletterSubscriber';

const emailSchema = z.string().trim().toLowerCase().max(254).email();

/** Public: anyone can subscribe, so it limits itself per visitor. */
export async function subscribeToNewsletterAction(rawEmail) {
  try {
    const requestHeaders = await headers();
    const ip =
      requestHeaders.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      requestHeaders.get('x-real-ip') ||
      'anonymous';
    if (!checkRateLimit(`newsletter_${ip}`, { limit: 10, windowMs: 60000 }).allowed) {
      return { success: false, error: 'Too many requests. Please slow down and try again shortly.' };
    }

    const parsed = emailSchema.safeParse(rawEmail);
    if (!parsed.success) return { success: false, error: 'Please enter a valid email address.' };

    await mongooseConnect();
    try {
      await NewsletterSubscriber.updateOne({ email: parsed.data }, { $setOnInsert: { email: parsed.data } }, { upsert: true });
    } catch (error) {
      if (error.code !== 11000) throw error; // Already saved by a request sent at the same moment.
    }

    // The same answer for a known address, so nobody can test who is on the list.
    return { success: true };
  } catch (error) {
    console.error('Newsletter subscribe error:', error);
    return { success: false, error: 'We could not save your email. Please try again.' };
  }
}

export async function removeNewsletterSubscriberAction(id) {
  try {
    const { error } = await requireApiAdmin({ permission: 'viewCustomers' });
    if (error) return await error.json();

    await mongooseConnect();
    await NewsletterSubscriber.findByIdAndDelete(String(id));
    revalidatePath('/admin/newsletter');
    return { success: true };
  } catch (error) {
    console.error('Newsletter remove error:', error);
    return { success: false, error: 'Could not remove this subscriber.' };
  }
}
